"""Electrostatic potential (ESP) from atomic point charges by Coulomb summation.

Follows the DrugESP-149k repository (QMHPC_workflow/compute_surfce_extrema.py and
ESP_case_study/esp_compare.py):
  * surface = union of atomic spheres, 200 golden-spiral points per atom,
    a point is kept if it is at least 0.99 * r_k from every atom k;
  * V(r) = sum_j q_j / |r - R_j|  in atomic units (distances in bohr, BOHR = 0.529177 A),
    reported in kcal/mol (AU_TO_KCAL = 627.509).
Everything runs in torch, so it uses the GPU when one is available.

In addition, `surface_mesh` builds a triangulated version of the same sphere-union
surface (marching cubes on the signed distance min_k(|r - R_k| - r_k)) for display.
"""
from __future__ import annotations

import math
from typing import Dict, Optional, Sequence

import numpy as np
import torch

BOHR = 0.529177            # Angstrom per bohr, as in the DrugESP scripts
AU_TO_KCAL = 627.509       # Hartree -> kcal/mol, as in the DrugESP scripts
N_POINTS_PER_ATOM = 200
BURIAL_SCALE = 0.99

# Radii used in the DrugESP repository scripts (labelled "COSMO radii").
COSMO_RADII = {"H": 1.30, "C": 2.00, "N": 1.83, "O": 1.72, "F": 1.72, "S": 2.16, "Cl": 2.05}
# Bondi (1964) van der Waals radii.
BONDI_RADII = {"H": 1.20, "C": 1.70, "N": 1.55, "O": 1.52, "F": 1.47, "S": 1.80, "Cl": 1.75}
RADII_SETS = {"cosmo": COSMO_RADII, "bondi": BONDI_RADII}
DEFAULT_RADIUS = 1.70


def _radii(species: Sequence[str], radii: Dict[str, float]) -> np.ndarray:
    return np.array([radii.get(s, DEFAULT_RADIUS) for s in species], dtype=np.float64)


def golden_spiral(n: int = N_POINTS_PER_ATOM) -> np.ndarray:
    """Unit-sphere points exactly as generated in the DrugESP scripts (y runs 1 -> -1)."""
    phi = np.pi * (3.0 - np.sqrt(5.0))
    k = np.arange(n, dtype=np.float64)
    y = 1.0 - (k / (n - 1)) * 2.0
    rad = np.sqrt(np.maximum(1.0 - y * y, 0.0))
    theta = phi * k
    return np.stack([np.cos(theta) * rad, y, np.sin(theta) * rad], axis=1)


def vdw_surface_points(coords, species, radii: Dict[str, float] = COSMO_RADII,
                       n_per_atom: int = N_POINTS_PER_ATOM, burial_scale: float = BURIAL_SCALE,
                       device: Optional[torch.device] = None):
    """Exposed sphere-union surface points (DrugESP protocol).

    Returns (points (M,3) float64 numpy, owner atom index (M,) int numpy).
    """
    device = device or torch.device("cpu")
    X = torch.as_tensor(np.asarray(coords, dtype=np.float64), device=device)
    r = torch.as_tensor(_radii(species, radii), device=device)
    u = torch.as_tensor(golden_spiral(n_per_atom), device=device)
    pts = X[:, None, :] + r[:, None, None] * u[None, :, :]            # (N, n, 3)
    pts = pts.reshape(-1, 3)
    owner = torch.arange(len(X), device=device).repeat_interleave(n_per_atom)
    d = torch.cdist(pts, X)                                            # (N*n, N)
    keep = (d >= r[None, :] * burial_scale).all(dim=1)
    return pts[keep].cpu().numpy(), owner[keep].cpu().numpy()


def coulomb_esp(points, coords, charges, device: Optional[torch.device] = None,
                chunk: int = 200_000, dtype=torch.float64) -> np.ndarray:
    """V at `points` (Angstrom) from point charges, in kcal/mol (DrugESP convention)."""
    device = device or torch.device("cpu")
    P = torch.as_tensor(np.asarray(points), dtype=dtype, device=device) / BOHR
    X = torch.as_tensor(np.asarray(coords), dtype=dtype, device=device) / BOHR
    q = torch.as_tensor(np.asarray(charges), dtype=dtype, device=device)
    out = torch.empty(len(P), dtype=dtype, device=device)
    for s in range(0, len(P), chunk):
        d = torch.cdist(P[s:s + chunk], X).clamp_min(1e-6)
        out[s:s + chunk] = (q[None, :] / d).sum(dim=1)
    return (out * AU_TO_KCAL).cpu().numpy()


def esp_extrema(coords, species, charges, radii: Dict[str, float] = COSMO_RADII,
                device: Optional[torch.device] = None) -> dict:
    """Vmin / Vmax (kcal/mol) on the DrugESP point surface, with their locations."""
    pts, owner = vdw_surface_points(coords, species, radii=radii, device=device)
    if len(pts) == 0:
        return {}
    V = coulomb_esp(pts, coords, charges, device=device)
    i_min, i_max = int(np.argmin(V)), int(np.argmax(V))
    return {
        "vmin_kcal": float(V[i_min]), "vmax_kcal": float(V[i_max]),
        "vmin_xyz": pts[i_min].tolist(), "vmax_xyz": pts[i_max].tolist(),
        "vmin_atom": int(owner[i_min]), "vmax_atom": int(owner[i_max]),
        "n_points": int(len(pts)), "points": pts, "values": V, "owner": owner,
    }


def surface_mesh(coords, species, radii: Dict[str, float] = COSMO_RADII, spacing: float = 0.25,
                 device: Optional[torch.device] = None, chunk: int = 400_000):
    """Triangulated sphere-union surface by marching cubes on the signed distance field.

    Returns (verts (V,3), faces (F,3), vertex normals (V,3)) as numpy arrays.
    """
    from skimage.measure import marching_cubes

    device = device or torch.device("cpu")
    X = np.asarray(coords, dtype=np.float64)
    r = _radii(species, radii)
    pad = r.max() + 2.0 * spacing + 0.1
    lo = X.min(0) - pad
    hi = X.max(0) + pad
    shape = np.ceil((hi - lo) / spacing).astype(int) + 1
    gx, gy, gz = (torch.arange(int(n), device=device, dtype=torch.float32) * spacing + float(l)
                  for n, l in zip(shape, lo))
    G = torch.stack(torch.meshgrid(gx, gy, gz, indexing="ij"), dim=-1).reshape(-1, 3)
    Xt = torch.as_tensor(X, dtype=torch.float32, device=device)
    rt = torch.as_tensor(r, dtype=torch.float32, device=device)
    sdf = torch.empty(len(G), dtype=torch.float32, device=device)
    for s in range(0, len(G), chunk):
        sdf[s:s + chunk] = (torch.cdist(G[s:s + chunk], Xt) - rt[None, :]).min(dim=1).values
    vol = sdf.reshape(*[int(n) for n in shape]).cpu().numpy()
    verts, faces, normals, _ = marching_cubes(vol, level=0.0, spacing=(spacing,) * 3)
    verts = verts + lo[None, :]
    return verts.astype(np.float64), faces.astype(np.int64), normals.astype(np.float64)


def triangle_areas(verts: np.ndarray, faces: np.ndarray) -> np.ndarray:
    a = verts[faces[:, 1]] - verts[faces[:, 0]]
    b = verts[faces[:, 2]] - verts[faces[:, 0]]
    return 0.5 * np.linalg.norm(np.cross(a, b), axis=1)


def surface_statistics(verts: np.ndarray, faces: np.ndarray, v_vert: np.ndarray) -> dict:
    """Area-weighted ESP statistics on a triangulated surface (Murray-Politzer style)."""
    area = triangle_areas(verts, faces)
    vf = v_vert[faces].mean(axis=1)
    A = area.sum()
    pos, neg = vf > 0, vf < 0
    mean = float((vf * area).sum() / A)
    vp = float((vf[pos] * area[pos]).sum() / area[pos].sum()) if pos.any() else 0.0
    vn = float((vf[neg] * area[neg]).sum() / area[neg].sum()) if neg.any() else 0.0
    s2p = float((((vf[pos] - vp) ** 2) * area[pos]).sum() / area[pos].sum()) if pos.any() else 0.0
    s2n = float((((vf[neg] - vn) ** 2) * area[neg]).sum() / area[neg].sum()) if neg.any() else 0.0
    s2t = s2p + s2n
    nu = s2p * s2n / s2t ** 2 if s2t > 0 else 0.0
    pi_dev = float((np.abs(vf - mean) * area).sum() / A)
    return {
        "area_A2": float(A), "area_pos_A2": float(area[pos].sum()), "area_neg_A2": float(area[neg].sum()),
        "V_mean": mean, "V_pos_mean": vp, "V_neg_mean": vn,
        "sigma2_pos": s2p, "sigma2_neg": s2n, "sigma2_tot": s2t, "nu_balance": nu, "Pi_avg_dev": pi_dev,
    }
