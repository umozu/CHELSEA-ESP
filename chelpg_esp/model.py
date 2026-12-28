"""SchNet CHELPG charge model from DrugESP-149k, re-implemented in plain PyTorch.

Source model: github.com/staradutt/DrugESP-149k, SchNetHPC/train_schnet.py
(T. Pattnaik, MIT licence). The original uses torch_geometric.nn.SchNet with a
per-atom regression head and a per-molecule mean shift that makes the charges
sum to the molecular charge (zero for the neutral training set).

This module has no torch_geometric / torch_cluster / torch_scatter dependency.
Layer names match the original state_dict, so the published checkpoint
(schnet_chelpg_best.pt) loads with strict=True.

Neighbour list: the original builds edges with radius_graph(cutoff=5 A,
max_num_neighbors=32) on the GPU. The CUDA kernels of torch_cluster and
pyg-lib scan the atoms of a molecule in index order, skip the centre atom and
keep the first 32 atoms with d^2 < r^2. About 1 % of atoms in DrugESP have more
than 32 neighbours inside 5 A, so the selection rule changes predictions.
`radius_graph_cuda_order` reproduces that rule exactly on CPU and GPU.
"""
from __future__ import annotations

import math
from typing import Optional, Sequence

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

ELEM_TO_Z = {"H": 1, "C": 6, "N": 7, "O": 8, "F": 9, "S": 16, "Cl": 17}
Z_TO_ELEM = {v: k for k, v in ELEM_TO_Z.items()}

CUTOFF = 5.0
MAX_NUM_NEIGHBORS = 32


class ShiftedSoftplus(nn.Module):
    def __init__(self) -> None:
        super().__init__()
        self.shift = math.log(2.0)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return F.softplus(x) - self.shift


class GaussianSmearing(nn.Module):
    def __init__(self, start: float = 0.0, stop: float = 5.0, num_gaussians: int = 50) -> None:
        super().__init__()
        offset = torch.linspace(start, stop, num_gaussians)
        self.coeff = -0.5 / (offset[1] - offset[0]).item() ** 2
        self.register_buffer("offset", offset)

    def forward(self, dist: torch.Tensor) -> torch.Tensor:
        dist = dist.view(-1, 1) - self.offset.view(1, -1)
        return torch.exp(self.coeff * torch.pow(dist, 2))


class CFConv(nn.Module):
    """Continuous-filter convolution; messages flow source (neighbour) -> target (centre)."""

    def __init__(self, in_channels: int, out_channels: int, num_filters: int,
                 mlp: nn.Sequential, cutoff: float) -> None:
        super().__init__()
        self.lin1 = nn.Linear(in_channels, num_filters, bias=False)
        self.lin2 = nn.Linear(num_filters, out_channels)
        self.nn = mlp
        self.cutoff = cutoff

    def forward(self, x, edge_index, edge_weight, edge_attr):
        c = 0.5 * (torch.cos(edge_weight * math.pi / self.cutoff) + 1.0)
        w = self.nn(edge_attr) * c.view(-1, 1)
        x = self.lin1(x)
        src, dst = edge_index[0], edge_index[1]
        out = torch.zeros_like(x).index_add_(0, dst, x[src] * w)
        return self.lin2(out)


class InteractionBlock(nn.Module):
    def __init__(self, hidden_channels: int, num_gaussians: int, num_filters: int, cutoff: float) -> None:
        super().__init__()
        self.mlp = nn.Sequential(
            nn.Linear(num_gaussians, num_filters),
            ShiftedSoftplus(),
            nn.Linear(num_filters, num_filters),
        )
        self.conv = CFConv(hidden_channels, hidden_channels, num_filters, self.mlp, cutoff)
        self.act = ShiftedSoftplus()
        self.lin = nn.Linear(hidden_channels, hidden_channels)

    def forward(self, x, edge_index, edge_weight, edge_attr):
        x = self.conv(x, edge_index, edge_weight, edge_attr)
        x = self.act(x)
        return self.lin(x)


class SchNetBackbone(nn.Module):
    """Parameter layout of torch_geometric.nn.SchNet (readout lin1/lin2 kept for loading only)."""

    def __init__(self, hidden_channels=256, num_filters=256, num_interactions=6,
                 num_gaussians=50, cutoff=CUTOFF) -> None:
        super().__init__()
        self.cutoff = cutoff
        self.embedding = nn.Embedding(100, hidden_channels, padding_idx=0)
        self.distance_expansion = GaussianSmearing(0.0, cutoff, num_gaussians)
        self.interactions = nn.ModuleList(
            [InteractionBlock(hidden_channels, num_gaussians, num_filters, cutoff)
             for _ in range(num_interactions)])
        # Unused by the charge model; present in the checkpoint.
        self.lin1 = nn.Linear(hidden_channels, hidden_channels // 2)
        self.lin2 = nn.Linear(hidden_channels // 2, 1)


def radius_graph_cuda_order(pos: torch.Tensor, ptr: Sequence[int], cutoff: float = CUTOFF,
                            max_num_neighbors: int = MAX_NUM_NEIGHBORS) -> torch.Tensor:
    """Edges [source; target] with the CUDA radius-kernel selection rule.

    pos: (N, 3) float32 coordinates of all molecules concatenated.
    ptr: molecule boundaries, len B+1 (ptr[b]..ptr[b+1] are the atoms of molecule b).
    For each centre i the sources are the first `max_num_neighbors` atoms j != i of
    the same molecule, in index order, with |r_j - r_i|^2 < cutoff^2.
    """
    device = pos.device
    ptr_t = torch.as_tensor(list(ptr), dtype=torch.long)
    counts = ptr_t[1:] - ptr_t[:-1]
    n_max = int(counts.max())
    ar = torch.arange(n_max)
    valid = ar.view(1, -1) < counts.view(-1, 1)                    # (B, n_max)
    gidx = ptr_t[:-1].view(-1, 1) + ar.view(1, -1)                 # global atom index
    gidx = torch.where(valid, gidx, torch.zeros_like(gidx))
    valid = valid.to(device)
    gidx = gidx.to(device)
    P = pos[gidx]                                                    # (B, n_max, 3)
    diff = P.unsqueeze(1) - P.unsqueeze(2)                           # [b, i, j] = r_j - r_i
    d2 = (diff * diff).sum(-1)
    r2 = torch.tensor(cutoff * cutoff, dtype=pos.dtype, device=device)
    eye = torch.eye(n_max, dtype=torch.bool, device=device).unsqueeze(0)
    mask = (d2 < r2) & valid.unsqueeze(1) & valid.unsqueeze(2) & ~eye
    keep = mask & (torch.cumsum(mask.to(torch.int32), dim=2) <= max_num_neighbors)
    b, i, j = keep.nonzero(as_tuple=True)
    return torch.stack([gidx[b, j], gidx[b, i]], dim=0)


class SchNetCharge(nn.Module):
    """SchNet + atomwise head; charges shifted so that each molecule sums to its total charge."""

    def __init__(self, hidden_channels: int = 256, num_interactions: int = 6) -> None:
        super().__init__()
        self.schnet = SchNetBackbone(hidden_channels=hidden_channels, num_filters=hidden_channels,
                                     num_interactions=num_interactions, num_gaussians=50, cutoff=CUTOFF)
        self.charge_head = nn.Sequential(
            nn.Linear(hidden_channels, 64), nn.SiLU(),
            nn.Linear(64, 32), nn.SiLU(),
            nn.Linear(32, 1),
        )

    def forward(self, z: torch.Tensor, pos: torch.Tensor, ptr: Sequence[int],
                total_charge: Optional[torch.Tensor] = None,
                edge_index: Optional[torch.Tensor] = None) -> torch.Tensor:
        if edge_index is None:
            edge_index = radius_graph_cuda_order(pos, ptr)
        src, dst = edge_index[0], edge_index[1]
        edge_weight = (pos[src] - pos[dst]).norm(dim=-1)
        edge_attr = self.schnet.distance_expansion(edge_weight)
        h = self.schnet.embedding(z)
        for block in self.schnet.interactions:
            h = h + block(h, edge_index, edge_weight, edge_attr)
        q = self.charge_head(h).squeeze(-1)
        ptr_t = torch.as_tensor(list(ptr), dtype=torch.long, device=pos.device)
        counts = ptr_t[1:] - ptr_t[:-1]
        batch = torch.repeat_interleave(torch.arange(len(counts), device=pos.device), counts)
        mol_sum = torch.zeros(len(counts), dtype=q.dtype, device=q.device).index_add_(0, batch, q)
        target = torch.zeros_like(mol_sum) if total_charge is None else total_charge.to(q.device, q.dtype)
        return q - ((mol_sum - target) / counts.to(q.dtype))[batch]


def pick_device(prefer: str = "auto") -> torch.device:
    if prefer == "cpu":
        return torch.device("cpu")
    if torch.cuda.is_available():
        return torch.device("cuda")
    if prefer == "cuda":
        raise RuntimeError("CUDA requested but torch.cuda.is_available() is False")
    return torch.device("cpu")


def load_model(checkpoint_path: str, device: Optional[torch.device] = None) -> SchNetCharge:
    device = device or pick_device()
    ckpt = torch.load(checkpoint_path, map_location="cpu", weights_only=True)
    state = ckpt["model"] if isinstance(ckpt, dict) and "model" in ckpt else ckpt
    model = SchNetCharge()
    model.load_state_dict(state, strict=True)
    model.eval().to(device)
    model.checkpoint_meta = {k: ckpt[k] for k in ("epoch", "val_mae") if isinstance(ckpt, dict) and k in ckpt}
    return model


@torch.no_grad()
def predict_charges(model: SchNetCharge, species_list: Sequence[Sequence[str]], coords_list: Sequence,
                    device: Optional[torch.device] = None, max_atoms_per_batch: int = 20000) -> list:
    """Predict CHELPG charges (e) for many molecules.

    species_list: element symbols per molecule; coords_list: (N, 3) coordinates in Angstrom.
    Molecules are packed into batches of at most `max_atoms_per_batch` atoms.
    Returns a list of float64 numpy arrays, one per molecule.
    """
    device = device or next(model.parameters()).device
    out = [None] * len(species_list)
    start = 0
    n_tot = len(species_list)
    while start < n_tot:
        n_atoms, stop = 0, start
        while stop < n_tot and (stop == start or n_atoms + len(species_list[stop]) <= max_atoms_per_batch):
            n_atoms += len(species_list[stop])
            stop += 1
        idx = range(start, stop)
        z = torch.tensor([ELEM_TO_Z[s] for k in idx for s in species_list[k]], dtype=torch.long, device=device)
        pos = torch.from_numpy(np.concatenate([np.asarray(coords_list[k], dtype=np.float32) for k in idx])).to(device)
        ptr = [0]
        for k in idx:
            ptr.append(ptr[-1] + len(species_list[k]))
        q = model(z, pos, ptr).double().cpu().numpy()
        for n, k in enumerate(idx):
            out[k] = q[ptr[n]:ptr[n + 1]]
        start = stop
    return out
