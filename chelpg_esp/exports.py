"""File exports: SDF / PQR / XYZ / CSV with charges, ESP surface points, PLY mesh, JSON summary."""
from __future__ import annotations

import json
import os
from typing import Dict, Optional, Sequence

import numpy as np
from rdkit import Chem

from . import NAME, __version__
from .esp import COSMO_RADII
from .viz import _interp_color


def write_sdf(path: str, mol_h: Chem.Mol, conf_id: int, charges: Sequence[float], props: Dict[str, str]) -> str:
    m = Chem.Mol(mol_h)
    conf = Chem.Conformer(m.GetConformer(int(conf_id)))
    m.RemoveAllConformers()
    m.AddConformer(conf, assignId=True)
    for a, q in zip(m.GetAtoms(), charges):
        a.SetDoubleProp("CHELPG_charge", float(q))
    Chem.CreateAtomDoublePropertyList(m, "CHELPG_charge")
    m.SetProp("PartialCharges_CHELPG_e", " ".join(f"{q:.5f}" for q in charges))
    for k, v in props.items():
        m.SetProp(k, str(v))
    w = Chem.SDWriter(path)
    w.SetProps(list(m.GetPropNames()))
    w.write(m)
    w.close()
    return path


def write_pqr(path: str, species, coords, charges, radii=COSMO_RADII, resname: str = "LIG",
              radii_label: str = "COSMO") -> str:
    lines = [f"REMARK   {NAME} {__version__} | DrugESP-149k SchNet CHELPG charges",
             f"REMARK   radius column = {radii_label} radii used for the ESP surface (Angstrom)"]
    counts: Dict[str, int] = {}
    for i, (s, (x, y, z), q) in enumerate(zip(species, coords, charges), start=1):
        counts[s] = counts.get(s, 0) + 1
        name = f"{s}{counts[s]}"[:4]
        lines.append(f"ATOM  {i:5d} {name:<4s} {resname:>3s} A   1    {x:8.3f}{y:8.3f}{z:8.3f} {q:7.4f} {radii.get(s, 1.7):6.3f}")
    lines.append("END")
    with open(path, "w", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    return path


def write_xyz(path: str, species, coords, charges, comment: str) -> str:
    with open(path, "w", newline="\n") as f:
        f.write(f"{len(species)}\n{comment}  {NAME} {__version__}  columns: element x y z q_CHELPG(e)\n")
        for s, (x, y, z), q in zip(species, coords, charges):
            f.write(f"{s:<2s} {x:12.6f} {y:12.6f} {z:12.6f} {q:10.5f}\n")
    return path


def write_atom_csv(path: str, rows: Sequence[dict]) -> str:
    import csv
    keys = list(rows[0].keys())
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader()
        w.writerows(rows)
    return path


def write_surface_csv(path: str, points: np.ndarray, values: np.ndarray, owner: np.ndarray) -> str:
    arr = np.column_stack([points, values, owner])
    np.savetxt(path, arr, delimiter=",", fmt=["%.4f", "%.4f", "%.4f", "%.4f", "%d"],
               header="x_A,y_A,z_A,ESP_kcal_mol,nearest_atom_index", comments="")
    return path


def write_ply(path: str, verts: np.ndarray, faces: np.ndarray, values: np.ndarray, limit: float) -> str:
    cols = [_interp_color(0.5 + 0.5 * float(np.clip(v / limit, -1, 1))) for v in values]
    rgb = [tuple(int(c) for c in s.strip("rgb()").split(",")) for s in cols]
    with open(path, "w", newline="\n") as f:
        f.write(f"ply\nformat ascii 1.0\ncomment {NAME} {__version__} ESP (kcal/mol) from predicted CHELPG charges, Coulomb summation\n")
        f.write(f"element vertex {len(verts)}\nproperty float x\nproperty float y\nproperty float z\n")
        f.write("property uchar red\nproperty uchar green\nproperty uchar blue\nproperty float esp\n")
        f.write(f"element face {len(faces)}\nproperty list uchar int vertex_indices\nend_header\n")
        for (x, y, z), (r, g, b), v in zip(verts, rgb, values):
            f.write(f"{x:.4f} {y:.4f} {z:.4f} {r} {g} {b} {v:.3f}\n")
        for a, b, c in faces:
            f.write(f"3 {a} {b} {c}\n")
    return path


def write_json(path: str, summary: dict) -> str:
    def conv(o):
        if isinstance(o, (np.floating,)):
            return float(o)
        if isinstance(o, (np.integer,)):
            return int(o)
        if isinstance(o, np.ndarray):
            return o.tolist()
        raise TypeError(type(o))
    with open(path, "w", newline="\n") as f:
        json.dump(summary, f, indent=1, default=conv)
    return path
