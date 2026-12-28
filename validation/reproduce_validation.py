"""Recompute CHELSEA's main reference comparisons using the DrugESP v2.0 release.

    python validation/reproduce_validation.py --data data/          # downloads ~1 GB from Zenodo once

Steps
1. Download Drug_ESP_149k.json, the MOSES mapping, the FDA set and the 500-molecule QM ESP archive.
2. Rebuild the SchNet split exactly as SchNetHPC/test_train_split.py (MOSES train/test; 10 % of train,
   np.random.seed(42), as validation).
3. Charges for the held-out test split on the dataset geometries -> MAE / RMSE / R / per element.
4. Stored vmin_kcal / vmax_kcal reproduced from the DFT charges with COSMO and with Bondi radii.
5. Surface ESP from predicted vs DFT CHELPG charges (2,000 test molecules).
6. ESP from DFT CHELPG and predicted charges vs the ORCA QM ESP (nearest grid point, as esp_compare.py).
7. FDA set through the domain checker; MAE per domain level.
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import os
import sys
import time
import zipfile

import numpy as np
import requests

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from chelpg_esp import domain as dm  # noqa: E402
from chelpg_esp import esp as E  # noqa: E402
from chelpg_esp import model as M  # noqa: E402

ZENODO = "https://zenodo.org/api/records/21709579/files/{}/content"
# File checksums from Zenodo record 21709579. These detect a partial or mismatched download.
FILES = {
    "Drug_ESP_149k.json": "e20854462dcdc83d76b488acad7c31ed",
    "DrugESP_149k_moses_mapping.json": "76704e06274fa7dfce452a367b1d9c55",
    "Drug_ESP_FDA.json": "19a368364b05f3dbbb7ba3328adac4b7",
    "validation_500_candidates.json": "023642147696ea0157894e7a24acfa6c",
    "vpot_archive_500.zip": "4451c09ca565be2632c76555059894c4",
}


def verify_file(path: str, expected: str) -> None:
    with open(path, "rb") as f:
        digest = hashlib.file_digest(f, lambda: hashlib.md5(usedforsecurity=False)).hexdigest()
    if digest != expected:
        raise ValueError(f"Checksum mismatch for {path}. Use a fresh --data directory or check the Zenodo release.")


def fetch(data_dir: str) -> None:
    os.makedirs(data_dir, exist_ok=True)
    for name, checksum in FILES.items():
        dest = os.path.join(data_dir, name)
        if os.path.exists(dest):
            verify_file(dest, checksum)
            continue
        print("downloading", name, flush=True)
        with requests.get(ZENODO.format(name), stream=True, timeout=120) as r:
            r.raise_for_status()
            with open(dest + ".part", "wb") as f:
                for chunk in r.iter_content(1 << 22):
                    f.write(chunk)
        verify_file(dest + ".part", checksum)
        os.replace(dest + ".part", dest)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="data")
    ap.add_argument("--n-esp", type=int, default=2000)
    args = ap.parse_args()
    fetch(args.data)
    with open(os.path.join(args.data, "Drug_ESP_149k.json")) as fh:
        D = json.load(fh)
    with open(os.path.join(args.data, "DrugESP_149k_moses_mapping.json")) as fh:
        split_lookup = {m["mol_id"]: m["moses_split"] for m in json.load(fh)}
    train = sorted([e for e in D if split_lookup.get(e["mol_id"]) == "train"], key=lambda x: x["mol_id"])
    test = [e for e in D if split_lookup.get(e["mol_id"]) == "test"]
    np.random.seed(42)
    val_idx = set(np.random.choice(len(train), int(len(train) * 0.1), replace=False))
    val = [m for i, m in enumerate(train) if i in val_idx]
    train = [m for i, m in enumerate(train) if i not in val_idx]
    print(f"split: train {len(train)}, val {len(val)}, test {len(test)}")
    with open(os.path.join(HERE, "assets", "validation_summary.json"), encoding="utf-8") as fh:
        summary = json.load(fh)
    split_sizes = {"train": len(train), "val": len(val), "test": len(test)}
    if any(count != summary["split"][name] for name, count in split_sizes.items()):
        raise ValueError("DrugESP split differs from the bundled reference.")
    with gzip.open(os.path.join(HERE, "assets", "train_smiles.txt.gz"), "rt", encoding="utf-8") as fh:
        if fh.read().splitlines() != [row["smiles"] for row in train]:
            raise ValueError("The ordered training SMILES differ from the bundled reference.")
    print("All training SMILES match the bundled reference in order.")

    dev = M.pick_device()
    model = M.load_model(os.path.join(HERE, "assets", "schnet_chelpg_best.pt"), dev)
    t0 = time.time()
    preds = M.predict_charges(model, [m["species"] for m in test], [m["coords"] for m in test])
    dt = time.time() - t0
    qp = np.concatenate(preds)
    qt = np.concatenate([m["chelpg_charges"] for m in test])
    sp = np.concatenate([m["species"] for m in test])
    err = np.abs(qp - qt)
    print(f"test charges on {dev}: {dt:.1f} s | MAE {err.mean():.4f} e | RMSE {np.sqrt(((qp - qt) ** 2).mean()):.4f} e | "
          f"R {np.corrcoef(qp, qt)[0, 1]:.4f}")
    print("per element MAE:", {el: round(float(err[sp == el].mean()), 4) for el in M.ELEM_TO_Z})

    rng = np.random.default_rng(1)
    worst = {"cosmo": 0.0, "bondi": 0.0}
    for i in rng.choice(len(D), 300, replace=False):
        m = D[int(i)]
        for name, radii in (("cosmo", E.COSMO_RADII), ("bondi", E.BONDI_RADII)):
            ext = E.esp_extrema(m["coords"], m["species"], m["chelpg_charges"], radii=radii, device=dev)
            worst[name] = max(worst[name], abs(ext["vmin_kcal"] - m["vmin_kcal"]), abs(ext["vmax_kcal"] - m["vmax_kcal"]))
    print(f"stored Vmin/Vmax reproduced (max |diff|, 300 molecules): COSMO radii {worst['cosmo']:.2e}, "
          f"Bondi radii {worst['bondi']:.2f} kcal/mol")

    rng = np.random.default_rng(11)
    maes, dvmin, dvmax = [], [], []
    for i in rng.choice(len(test), min(args.n_esp, len(test)), replace=False):
        m, q = test[int(i)], preds[int(i)]
        pts, _ = E.vdw_surface_points(m["coords"], m["species"], device=dev)
        Vd = E.coulomb_esp(pts, m["coords"], m["chelpg_charges"], device=dev)
        Vp = E.coulomb_esp(pts, m["coords"], q, device=dev)
        maes.append(np.abs(Vp - Vd).mean()); dvmin.append(Vp.min() - Vd.min()); dvmax.append(Vp.max() - Vd.max())
    print(f"surface ESP predicted vs DFT charges ({len(maes)} test molecules): MAE {np.mean(maes):.2f} kcal/mol, "
          f"Vmin MAE {np.mean(np.abs(dvmin)):.2f}, Vmax MAE {np.mean(np.abs(dvmax)):.2f} kcal/mol")

    from scipy.spatial import cKDTree
    byid = {e["mol_id"]: e for e in D}
    with open(os.path.join(args.data, "validation_500_candidates.json")) as fh:
        V500 = json.load(fh)
    zf = zipfile.ZipFile(os.path.join(args.data, "vpot_archive_500.zip"))
    recs = [byid[v["orig_mol_id"]] for v in V500]
    subset_ids = {m["mol_id"] for m in recs}
    counts = {name: sum(m["mol_id"] in subset_ids for m in part)
              for name, part in (("train", train), ("val", val), ("test", test))}
    if counts != summary["esp_vs_orca_qm_500"]["molecule_counts"]:
        raise ValueError("The ORCA grid sample differs from the bundled split counts.")
    print("ORCA sample by split:", counts)
    pv = M.predict_charges(model, [m["species"] for m in recs], [m["coords"] for m in recs])
    PQ, PC, PS = [], [], []
    for v, m, q in zip(V500, recs, pv):
        lines = zf.read(f"mol_{v['orig_mol_id']}.vpot").decode().splitlines()
        na = int(lines[0].split()[0])
        grid = np.loadtxt(lines[na + 1:])
        pts, _ = E.vdw_surface_points(m["coords"], m["species"], device=dev)
        _, nn = cKDTree(grid[:, 1:4] * E.BOHR).query(pts)
        PQ.append(grid[nn, 0] * E.AU_TO_KCAL)
        PC.append(E.coulomb_esp(pts, m["coords"], m["chelpg_charges"], device=dev))
        PS.append(E.coulomb_esp(pts, m["coords"], q, device=dev))
    held_out = [i for i, m in enumerate(recs) if split_lookup[m["mol_id"]] == "test"]
    q_test, s_test = (np.concatenate([values[i] for i in held_out]) for values in (PQ, PS))
    print(f"ORCA held-out subset ({len(held_out)} molecules, {len(q_test)} points): "
          f"predicted R2 {np.corrcoef(s_test, q_test)[0, 1] ** 2:.4f} MAE {np.abs(s_test - q_test).mean():.3f} kcal/mol")
    PQ, PC, PS = map(np.concatenate, (PQ, PC, PS))
    zf.close()
    print(f"vs ORCA QM ESP ({len(PQ)} surface points, 500 molecules across splits): DFT CHELPG R2 {np.corrcoef(PC, PQ)[0, 1] ** 2:.4f} "
          f"MAE {np.abs(PC - PQ).mean():.3f}; predicted R2 {np.corrcoef(PS, PQ)[0, 1] ** 2:.4f} MAE {np.abs(PS - PQ).mean():.3f} kcal/mol")

    checker = dm.DomainChecker(os.path.join(HERE, "assets"))
    with open(os.path.join(args.data, "Drug_ESP_FDA.json")) as fh:
        FDA = json.load(fh)
    by_level = {}
    ok = [(e, checker.check(e["smiles"])) for e in FDA]
    keep = [(e, r) for e, r in ok if r.ok]
    pf = M.predict_charges(model, [e["species"] for e, _ in keep], [e["coords"] for e, _ in keep])
    for (e, r), q in zip(keep, pf):
        by_level.setdefault(r.level, []).append(float(np.abs(q - np.asarray(e["chelpg_charges"])).mean()))
    n_rej = sum(1 for _, r in ok if not r.ok)
    print(f"FDA: {len(FDA)} drugs, {n_rej} rejected; MAE by level:",
          {k: (len(v), round(float(np.mean(v)), 4)) for k, v in sorted(by_level.items())})


if __name__ == "__main__":
    main()
