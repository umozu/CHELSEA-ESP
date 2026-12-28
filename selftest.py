"""Self-test: run before using the app on a new machine (Colab, Hugging Face, local).

    python selftest.py            # exit code 0 = all checks passed

Checks
1. RDKit gives the same fingerprints / atom environments as when the training reference was built.
2. Charges for 3 held-out DrugESP test molecules (dataset geometries) reproduce the validated CPU
   predictions (tolerance 1e-4 e) on the default device (GPU if available).
3. Vmin / Vmax from those charges reproduce the stored values (tolerance 1e-2 kcal/mol).
4. If CUDA is available: GPU and CPU charges agree (tolerance 1e-4 e) and the GPU is used.
5. Full SMILES pipeline (domain check -> MMFF94 -> charges -> ESP mesh) runs for diazepam,
   and a rejected input (aspirin, 180 Da) is refused.
6. Throughput: charges for 2,000 random molecules (replicated reference geometries) on the device.
"""
from __future__ import annotations

import json
import os
import sys
import time

import numpy as np
import torch

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from chelpg_esp import esp as E  # noqa: E402
from chelpg_esp import model as M  # noqa: E402
from chelpg_esp.pipeline import Predictor, device_label  # noqa: E402

ASSETS = os.path.join(HERE, "assets")


def main() -> int:
    failures = []
    with open(os.path.join(ASSETS, "selftest_reference.json")) as fh:
        ref = json.load(fh)
    tol_q, tol_v = ref["tolerance_charges_e"], ref["tolerance_esp_kcal"]
    P = Predictor(ASSETS)
    dev = P.device
    print(f"torch {torch.__version__} | CUDA available: {torch.cuda.is_available()} | device used: {device_label(dev)}")
    import rdkit
    print(f"rdkit {rdkit.__version__}")
    if P.checker.selfcheck_message:
        failures.append("rdkit consistency: " + P.checker.selfcheck_message)
    else:
        print("[ok] RDKit fingerprints/environments identical to the reference build")

    mols = ref["molecules"]
    preds = M.predict_charges(P.model_on(dev), [m["species"] for m in mols], [m["coords"] for m in mols], device=dev)
    for m, q in zip(mols, preds):
        d = float(np.abs(q - np.asarray(m["predicted_charges_cpu"])).max())
        mae = float(np.abs(q - np.asarray(m["dft_chelpg_charges"])).mean())
        ext = E.esp_extrema(m["coords"], m["species"], q, device=dev)
        dv = max(abs(ext["vmin_kcal"] - m["vmin_kcal_predicted"]), abs(ext["vmax_kcal"] - m["vmax_kcal_predicted"]))
        status = "ok" if (d < tol_q and dv < tol_v) else "FAIL"
        print(f"[{status}] mol {m['mol_id']}: max|dq| vs reference {d:.2e} e, MAE vs DFT CHELPG {mae:.4f} e, "
              f"Vmin {ext['vmin_kcal']:.2f} / Vmax {ext['vmax_kcal']:.2f} kcal/mol (|d| {dv:.1e})")
        if status != "ok":
            failures.append(f"reference molecule {m['mol_id']}")

    if torch.cuda.is_available():
        cpu = torch.device("cpu")
        pc = M.predict_charges(P.model_on(cpu), [m["species"] for m in mols], [m["coords"] for m in mols], device=cpu)
        d = max(float(np.abs(a - b).max()) for a, b in zip(preds, pc))
        ok = d < tol_q and dev.type == "cuda"
        print(f"[{'ok' if ok else 'FAIL'}] GPU vs CPU charges: max|dq| {d:.2e} e on {device_label(dev)}")
        if not ok:
            failures.append("GPU/CPU agreement")
    else:
        print("[info] no CUDA device: running on CPU (in Colab: Runtime > Change runtime type > GPU)")

    pr = P.run("CN1C2=CC=C(Cl)C=C2C(=NCC1=O)C1=CC=CC=C1", mesh_spacing=0.25)
    if pr.ok and pr.report.level == "in-domain" and pr.mesh_verts is not None:
        print(f"[ok] diazepam: Vmin {pr.surface['vmin_kcal']:.1f}, Vmax {pr.surface['vmax_kcal']:.1f} kcal/mol, "
              f"dipole {pr.dipole_D:.2f} D, mesh {len(pr.mesh_verts)} vertices, total {1000 * pr.timings['total_s']:.0f} ms")
    else:
        failures.append("diazepam pipeline")
    rj = P.run("CC(=O)Oc1ccccc1C(=O)O")
    if rj.report.level == "rejected" and not rj.ok:
        print(f"[ok] aspirin rejected: {rj.report.errors[0]}")
    else:
        failures.append("aspirin should be rejected")

    n = 2000
    sp = [mols[k % 3]["species"] for k in range(n)]
    xs = [np.asarray(mols[k % 3]["coords"]) + 0.01 * np.random.default_rng(k).standard_normal((len(mols[k % 3]["species"]), 3)) for k in range(n)]
    M.predict_charges(P.model_on(dev), sp[:10], xs[:10], device=dev)
    if dev.type == "cuda":
        torch.cuda.synchronize()
    t0 = time.perf_counter()
    M.predict_charges(P.model_on(dev), sp, xs, device=dev)
    if dev.type == "cuda":
        torch.cuda.synchronize()
    dt = time.perf_counter() - t0
    print(f"[ok] throughput: {n} molecules in {dt:.2f} s ({n / dt:.0f} molecules/s) on {device_label(dev)}")

    if failures:
        print("\nFAILED: " + "; ".join(failures))
        return 1
    print("\nAll self-tests passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
