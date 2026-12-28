"""SMILES -> domain check -> MMFF94 geometry -> CHELPG charges (GPU) -> ESP surface (GPU)."""
from __future__ import annotations

import os
import time
from dataclasses import dataclass, field, replace
from typing import Callable, List, Optional, Sequence

import numpy as np
import torch
from rdkit import Chem

from . import domain as dm
from . import esp as E
from . import geometry as G
from . import model as M

ASSET_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
EA_TO_DEBYE = 4.80320427


def _sync(device: torch.device) -> None:
    if device.type == "cuda":
        torch.cuda.synchronize(device)


def device_label(device: torch.device) -> str:
    if device.type == "cuda":
        try:
            return f"GPU: {torch.cuda.get_device_name(device)}"
        except Exception:
            return "GPU (CUDA)"
    return "CPU"


@dataclass
class Prediction:
    report: dm.DomainReport
    geometry: Optional[G.Geometry] = None
    display_idx: int = 0
    charges: Optional[np.ndarray] = None          # displayed conformer (N,)
    charges_all: Optional[np.ndarray] = None      # (n_conf, N)
    dipole_vec_D: Optional[np.ndarray] = None
    dipole_D: Optional[float] = None
    surface: dict = field(default_factory=dict)   # DrugESP point surface: points, values, owner, vmin/vmax
    mesh_verts: Optional[np.ndarray] = None
    mesh_faces: Optional[np.ndarray] = None
    mesh_values: Optional[np.ndarray] = None
    surface_stats: dict = field(default_factory=dict)
    timings: dict = field(default_factory=dict)
    device: str = ""
    notes: List[str] = field(default_factory=list)
    radii_name: str = "cosmo"

    @property
    def ok(self) -> bool:
        return self.charges is not None

    @property
    def species(self):
        return self.geometry.species if self.geometry else []

    @property
    def coords(self):
        return self.geometry.coords[self.display_idx] if self.geometry else None

    def bonds(self):
        return [(b.GetBeginAtomIdx(), b.GetEndAtomIdx()) for b in self.geometry.mol.GetBonds()]


class Predictor:
    def __init__(self, asset_dir: str = ASSET_DIR, device: str = "auto") -> None:
        self.asset_dir = asset_dir
        self.prefer = device
        # CPU master copy; device copies are made per call (ZeroGPU attaches CUDA only inside
        # the decorated call, so CUDA tensors must not be cached across calls there).
        self.model_cpu = M.load_model(os.path.join(asset_dir, "schnet_chelpg_best.pt"), torch.device("cpu"))
        self._cache = {}
        self.zero_gpu = bool(os.environ.get("SPACES_ZERO_GPU"))
        self.checker = dm.DomainChecker(asset_dir)
        self.stats = self.checker.stats

    @property
    def device(self) -> torch.device:
        return M.pick_device(self.prefer)

    @property
    def model(self) -> M.SchNetCharge:
        return self.model_on(self.device)

    def model_on(self, device: torch.device) -> M.SchNetCharge:
        if device.type == "cpu":
            return self.model_cpu
        if self.zero_gpu:
            import copy
            return copy.deepcopy(self.model_cpu).to(device)
        key = str(device)
        if key not in self._cache:
            import copy
            self._cache[key] = copy.deepcopy(self.model_cpu).to(device)
        return self._cache[key]

    # ------------------------------------------------------------------ GPU part
    def gpu_stage(self, species: Sequence[str], coords_list: Sequence[np.ndarray], display_idx: int = 0,
                  mesh_spacing: Optional[float] = 0.25, radii_name: str = "cosmo") -> dict:
        """All tensor work (wrap this with spaces.GPU on Hugging Face ZeroGPU)."""
        device = self.device
        model = self.model_on(device)
        t0 = time.perf_counter()
        q_all = M.predict_charges(model, [list(species)] * len(coords_list), list(coords_list), device=device)
        _sync(device)
        charges_s = time.perf_counter() - t0
        out = self.gpu_surface_stage(species, coords_list[display_idx], q_all[display_idx], mesh_spacing, radii_name)
        out["q_all"] = np.stack(q_all)
        out["timings"]["charges_s"] = charges_s
        return out

    def gpu_surface_stage(self, species, coords, charges, mesh_spacing=0.25, radii_name="cosmo") -> dict:
        """Use existing charges and coordinates for point and mesh ESP, including on ZeroGPU."""
        device = self.device
        t1 = time.perf_counter()
        X = np.asarray(coords, dtype=np.float64)
        radii = E.RADII_SETS[radii_name]
        ext = E.esp_extrema(X, species, charges, radii=radii, device=device)
        _sync(device)
        t2 = time.perf_counter()
        out = {"surface": ext, "device": device_label(device)}
        if mesh_spacing:
            verts, faces, _ = E.surface_mesh(X, species, radii=radii, spacing=float(mesh_spacing), device=device)
            v = E.coulomb_esp(verts, X, charges, device=device)
            out.update(mesh_verts=verts, mesh_faces=faces, mesh_values=v,
                       surface_stats=E.surface_statistics(verts, faces, v))
        _sync(device)
        t3 = time.perf_counter()
        out["timings"] = {"point_surface_esp_s": t2 - t1, "mesh_esp_s": t3 - t2}
        return out

    # ------------------------------------------------------------------ full run
    def run(self, smiles: str, n_conformers: int = 1, mesh_spacing: Optional[float] = 0.25,
            radii_name: str = "cosmo", gpu_fn: Optional[Callable] = None) -> Prediction:
        t0 = time.perf_counter()
        rep = self.checker.check(smiles)
        t1 = time.perf_counter()
        pred = Prediction(report=rep, radii_name=radii_name)
        pred.timings["domain_check_s"] = t1 - t0
        if not rep.ok:
            return pred
        geom = G.embed(rep.canonical_smiles, n_conformers=int(n_conformers))
        t2 = time.perf_counter()
        pred.timings["embed_mmff_s"] = t2 - t1
        if rep.atom_env_counts is not None and len(rep.atom_env_counts) != len(geom.species):
            raise RuntimeError("atom order mismatch between domain check and geometry")
        pred.geometry = geom
        pred.notes += geom.notes
        pred.display_idx = int(np.argmin(geom.mmff_energies))
        fn = gpu_fn or self.gpu_stage
        out = fn(geom.species, geom.coords, pred.display_idx, mesh_spacing, radii_name)
        pred.charges_all = out["q_all"]
        pred.charges = out["q_all"][pred.display_idx]
        return self._finish_prediction(pred, out, t0)

    def from_batch_row(self, row: dict, mesh_spacing: Optional[float] = 0.25,
                       radii_name: str = "cosmo", gpu_fn: Optional[Callable] = None) -> Prediction:
        """Visualize one run_batch result without repeating embedding or charge inference."""
        t0 = time.perf_counter()
        rep = row["report"]
        if "charges" not in row:
            if rep.ok:  # The domain check passed but embedding failed.
                rep = replace(rep, level="rejected", errors=[row["messages"]])
            return Prediction(report=rep, radii_name=radii_name)
        geom, charges = row["geometry"], row["charges"]
        pred = Prediction(report=rep, geometry=geom, charges=charges, charges_all=charges[None, :],
                          radii_name=radii_name, notes=list(geom.notes),
                          timings={"domain_check_s": 0.0, "embed_mmff_s": 0.0, "charges_s": 0.0})
        fn = gpu_fn or self.gpu_surface_stage
        out = fn(geom.species, pred.coords, charges, mesh_spacing, radii_name)
        return self._finish_prediction(pred, out, t0)

    @staticmethod
    def _finish_prediction(pred: Prediction, out: dict, t0: float) -> Prediction:
        pred.surface = out["surface"]
        pred.mesh_verts, pred.mesh_faces = out.get("mesh_verts"), out.get("mesh_faces")
        pred.mesh_values, pred.surface_stats = out.get("mesh_values"), out.get("surface_stats", {})
        pred.device = out["device"]
        pred.timings.update(out["timings"])
        pred.dipole_vec_D = (pred.charges[:, None] * pred.coords).sum(0) * EA_TO_DEBYE
        pred.dipole_D = float(np.linalg.norm(pred.dipole_vec_D))
        pred.timings["total_s"] = time.perf_counter() - t0
        return pred

    # ------------------------------------------------------------------ helpers
    def expected_atom_error(self, env_counts_r2: np.ndarray) -> np.ndarray:
        """Typical |error| (e) on held-out test atoms with the same radius-2 environment frequency."""
        tab = self.stats["calibration"]["by_atom_r2_env_count"]
        out = np.empty(len(env_counts_r2))
        for k, c in enumerate(env_counts_r2):
            for row in tab:
                hi = row["count_hi_inclusive"]
                if c > row["count_lo_exclusive"] and (hi is None or c <= hi):
                    out[k] = row["atom_mae"]
                    break
        return out

    def expected_molecule_error(self, max_sim: float) -> Optional[dict]:
        for row in self.stats["calibration"]["by_max_tanimoto"]:
            if row["lo"] <= max_sim < row["hi"] or (row["hi"] >= 1.0 and max_sim >= row["lo"]):
                return row
        return None

    def run_batch(self, smiles_list: Sequence[str], gpu_batch_fn: Optional[Callable] = None,
                  radii_name: str = "cosmo") -> List[dict]:
        """Domain check + 1 conformer + charges + Vmin/Vmax for many molecules (one GPU call)."""
        rows, ok_idx, geoms = [], [], []
        for k, smi in enumerate(smiles_list):
            rep = self.checker.check(smi)
            row = {"input": smi, "canonical_smiles": rep.canonical_smiles or "", "domain": rep.level,
                   "max_tanimoto": None if rep.max_similarity is None else round(rep.max_similarity, 3),
                   "messages": " | ".join(rep.errors + rep.warnings), "report": rep}
            if rep.ok:
                try:
                    g = G.embed(rep.canonical_smiles, n_conformers=1)
                    geoms.append(g); ok_idx.append(k)
                except Exception as exc:  # embedding failure
                    row["domain"] = "rejected"
                    row["messages"] = f"3D embedding failed: {exc}"
            rows.append(row)
        if geoms:
            fn = gpu_batch_fn or self.gpu_batch_stage
            res = fn([g.species for g in geoms], [g.coords[0] for g in geoms], radii_name)
            for k, g, (q, ext) in zip(ok_idx, geoms, res):
                X = g.coords[0]
                mu = (q[:, None] * X).sum(0) * EA_TO_DEBYE
                rows[k].update({"geometry": g, "charges": q, "dipole_D": round(float(np.linalg.norm(mu)), 3),
                                "vmin_kcal": round(ext["vmin_kcal"], 2), "vmax_kcal": round(ext["vmax_kcal"], 2)})
        return rows

    def gpu_batch_stage(self, species_list, coords_list, radii_name: str = "cosmo"):
        device = self.device
        model = self.model_on(device)
        qs = M.predict_charges(model, species_list, coords_list, device=device)
        radii = E.RADII_SETS[radii_name]
        out = []
        for sp, X, q in zip(species_list, coords_list, qs):
            ext = E.esp_extrema(X, sp, q, radii=radii, device=device)
            out.append((q, {"vmin_kcal": ext["vmin_kcal"], "vmax_kcal": ext["vmax_kcal"]}))
        return out
