"""CHELSEA — CHELPG-based Surface Electrostatics Analyzer.

Local / Colab:        python app.py [--share] [--cpu] [--port 7860]
Hugging Face Spaces:  Gradio SDK, app_file: app.py (ZeroGPU is used automatically when present)
"""
from __future__ import annotations

import os
import sys

try:  # Hugging Face ZeroGPU: `spaces` has to be imported before torch initialises CUDA
    import spaces  # noqa: F401
except Exception:  # not on Hugging Face, or package not installed
    spaces = None

import argparse
import base64
import hashlib
import html
import inspect
import json
import tempfile
from pathlib import Path

import gradio as gr
import numpy as np
import pandas as pd
import plotly.graph_objects as go
from rdkit import Chem
from rdkit.Chem import rdDistGeom
from rdkit.Chem.Draw import rdMolDraw2D

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from chelpg_esp import (  # noqa: E402
    DATASET_DOI, FULL_NAME, MODEL_REVISION, MODEL_URL, NAME, PAPER_DOI, __version__, exports, viz,
)
from chelpg_esp.charge_map import charge_map  # noqa: E402
from chelpg_esp.esp import AU_TO_KCAL, BOHR, RADII_SETS  # noqa: E402
from chelpg_esp.functional_groups import group_picker  # noqa: E402
from chelpg_esp.pipeline import Predictor, device_label  # noqa: E402

ASSETS = os.path.join(HERE, "assets")
if "--cpu" in sys.argv:
    os.environ["CHELPG_DEVICE"] = "cpu"
def _load_json(name):
    with open(os.path.join(ASSETS, name)) as fh:
        return json.load(fh)


PRED = Predictor(ASSETS, device=os.environ.get("CHELPG_DEVICE", "auto"))
VAL = _load_json("validation_summary.json")
STATS = PRED.stats
EXAMPLES = _load_json("examples.json")
BATCH_LIMIT = int(os.environ.get("CHELPG_BATCH_LIMIT", "500"))
RESOLUTION = {"Fast (0.35 Å grid)": 0.35, "Standard (0.25 Å grid)": 0.25, "Fine (0.18 Å grid)": 0.18}
RADII_CHOICES = {"COSMO radii (DrugESP-149k protocol)": "cosmo", "Bondi vdW radii": "bondi"}


# --------------------------------------------------------------------------- GPU entry points
def gpu_stage(species, coords_list, display_idx, mesh_spacing, radii_name):
    return PRED.gpu_stage(species, coords_list, display_idx, mesh_spacing, radii_name)


def gpu_batch(species_list, coords_list, radii_name):
    return PRED.gpu_batch_stage(species_list, coords_list, radii_name)


def gpu_surface(species, coords, charges, mesh_spacing, radii_name):
    return PRED.gpu_surface_stage(species, coords, charges, mesh_spacing, radii_name)


if spaces is not None and os.environ.get("SPACES_ZERO_GPU"):
    gpu_stage = spaces.GPU(duration=60)(gpu_stage)
    gpu_batch = spaces.GPU(duration=120)(gpu_batch)
    gpu_surface = spaces.GPU(duration=60)(gpu_surface)


# --------------------------------------------------------------------------- rendering helpers
LEVELS = {
    "in-domain": "In domain",
    "borderline": "Borderline",
    "out-of-domain": "Out of domain",
    "rejected": "Rejected",
}

CSS = "\n".join(Path(HERE, f).read_text(encoding="utf-8")
                for f in ("chelsea.css", "viewer3d.css", "atom_table.css"))
SOFTWARE = f"{NAME} {__version__}"
SOFTWARE_AUTHOR = "Umut Ozuguzel"
PROVENANCE = {
    "software": SOFTWARE,
    "software_author": SOFTWARE_AUTHOR,
    "model_revision": MODEL_REVISION,
    "model_url": MODEL_URL,
    "paper_doi": PAPER_DOI,
    "dataset_doi": DATASET_DOI,
}
SELECTION_JS = Path(HERE, "atom_selection.js").read_text(encoding="utf-8") + "\n"


def _esc(s) -> str:
    return html.escape(str(s))



def molecule_image(smiles, label):
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return ""
    draw = rdMolDraw2D.MolDraw2DSVG(360, 232)
    draw.drawOptions().clearBackground = False
    rdMolDraw2D.PrepareAndDrawMolecule(draw, mol)
    draw.FinishDrawing()
    return f"<figure>{svg_img(draw.GetDrawingText())}<figcaption>{label}</figcaption></figure>"


def report_html(rep) -> str:
    level = rep.level
    parts = [f'<div class="report"><div class="identity"><span class="status {level}">{LEVELS[level]}</span>']
    d = rep.descriptors
    if d and rep.ok:
        parts.append(f'<span>{d["mw"]:.1f} Da &nbsp;·&nbsp; {d["n_heavy"]} heavy atoms</span>')
    parts.append("</div>")
    for item in rep.errors + rep.warnings:
        parts.append(f'<p class="notice">{_esc(item)}</p>')
    if rep.ok and rep.neighbours:
        match = rep.neighbours[0]
        parts.extend([
            '<details class="nearest"><summary>See nearest training molecule</summary>',
            f'<div class="match-score">Morgan similarity <strong>{match["tanimoto"]:.3f} Tanimoto</strong></div>',
            '<div class="structures">',
            molecule_image(rep.canonical_smiles, "Query"),
            molecule_image(match["smiles"], "Nearest match"),
            '</div>',
            f'<code title="Nearest training SMILES">{_esc(match["smiles"])}</code>',
            '</details>',
        ])
    return "".join(parts) + "</div>"


def flagged_atoms(pred):
    env = pred.report.atom_env_counts
    return [int(i) for i in np.where((env[:, 0] == 0) | (env[:, 1] == 0))[0]]


def selection_key(pred):
    """Identify the ordered atoms and geometry independently of viewer settings."""
    order = json.dumps([list(pred.species), pred.bonds()]).encode()
    return hashlib.sha256(order + np.asarray(pred.coords, dtype="<f8").tobytes()).hexdigest()


def make_figure(pred, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole=False, *, table=None):
    """Send one record per atom. The browser renders the sphere union at pixel resolution."""
    if pred is None or not pred.ok:
        return empty_figure(dark)
    limits = pred.mesh_values if pred.mesh_values is not None else pred.surface["values"]
    limit = float(np.percentile(np.abs(limits), 99.5)) if color_mode.startswith("Auto") else float(fixed_limit)
    xyz = np.asarray(pred.coords, dtype=float)
    center = xyz.mean(axis=0)
    xyz = xyz - center
    # Fit the long axes to the screen, keeping a right-handed coordinate frame.
    axes = np.linalg.svd(xyz, full_matrices=False)[2]
    axes[2] = np.cross(axes[0], axes[1])
    vec = np.asarray(pred.dipole_vec_D, dtype=float)
    if dipole and np.linalg.norm(vec) >= .005:
        direction = vec / np.linalg.norm(vec)
        normal = np.cross(direction, axes[1] if abs(direction @ axes[1]) < .95 else axes[0])
        normal /= np.linalg.norm(normal)
        axes = np.array([direction, np.cross(normal, direction), normal])
    radii = RADII_SETS[pred.radii_name]
    pt = Chem.GetPeriodicTable()
    flags = set(flagged_atoms(pred))
    qmax = max(.001, float(np.abs(pred.charges).max()))
    atoms = []
    for i, (p, symbol, q) in enumerate(zip(xyz, pred.species, pred.charges)):
        color = viz._hex_to_rgb(viz.CPK[symbol])
        if atom_colors:
            color = [int(c) for c in viz._interp_color(.5 + .5 * q / qmax)[4:-1].split(",")]
        name = pt.GetElementName(pt.GetAtomicNumber(symbol))
        atoms.append(dict(p=p.tolist(), symbol=symbol, type=f"{name} ({symbol})", q=float(q), color=color,
                          r=radii[symbol], ball=viz.BALL_RADIUS[symbol] * 1.12, flagged=i in flags))
    extrema = [dict(p=(np.asarray(pred.surface[v + "_xyz"]) - center).tolist(),
                    value=float(pred.surface[v + "_kcal"])) for v in ("vmin", "vmax")]
    if table is None:
        table = atom_table(pred)
    return json.dumps(dict(selectionKey=selection_key(pred), atoms=atoms, bonds=pred.bonds(),
                           table=table.to_dict(orient="split", index=False),
                           extrema=extrema, axes=axes.tolist(),
                           dipole=vec.tolist() if dipole else None, factor=BOHR * AU_TO_KCAL,
                           limit=max(1., limit), opacity=float(opacity), molecule=bool(show_mol),
                           dark=bool(dark)), allow_nan=False, separators=(",", ":"))


def empty_figure(dark=False):
    return json.dumps(dict(atoms=[], dark=bool(dark)))


def structure_preview(smiles, name, reason):
    """Preserve the resolved structure when it cannot receive a prediction."""
    mol = Chem.MolFromSmiles(smiles)
    if mol is None or not 0 < mol.GetNumAtoms() <= 160:
        return None
    draw = rdMolDraw2D.MolDraw2DSVG(820, 480)
    draw.drawOptions().clearBackground = False
    draw.drawOptions().padding = .08
    draw.drawOptions().bondLineWidth = 2.6
    rdMolDraw2D.PrepareAndDrawMolecule(draw, mol)
    draw.FinishDrawing()
    data = dict(preview=True, name=name, reason=reason, selectionKey="preview-" + smiles,
                svg=draw.GetDrawingText())
    if len(Chem.GetMolFrags(mol)) == 1 and mol.GetNumHeavyAtoms() <= 42:
        try:
            full = Chem.AddHs(mol)
            allowed = {1, 5, 6, 7, 8, 9, 14, 15, 16, 17, 35, 53}
            if (2 <= full.GetNumAtoms() <= 64 and full.GetNumBonds() <= 96
                    and all(a.GetAtomicNum() in allowed for a in full.GetAtoms())):
                params = rdDistGeom.ETKDGv3()
                params.randomSeed, params.numThreads, params.maxIterations = 42, 1, 40
                if rdDistGeom.EmbedMolecule(full, params) >= 0:
                    xyz = full.GetConformer().GetPositions()
                    if np.isfinite(xyz).all():
                        data["geometry"] = dict(coords=xyz.tolist(),
                                                species=[a.GetSymbol() for a in full.GetAtoms()],
                                                bonds=[[b.GetBeginAtomIdx(), b.GetEndAtomIdx()] for b in full.GetBonds()])
        except (RuntimeError, ValueError):
            pass  # A 2D drawing is still available.
    return json.dumps(data, allow_nan=False)


def svg_img(svg: str) -> str:
    return '<img src="data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode() + '"/>'


def depictions(pred) -> str:
    return charge_map(pred.geometry.mol, pred.charges, flagged_atoms(pred), selection_key=selection_key(pred))


def atom_table(pred) -> pd.DataFrame:
    env = pred.report.atom_env_counts
    exp_err = PRED.expected_atom_error(env[:, 1])
    std = pred.charges_all.std(0) if len(pred.charges_all) > 1 else None
    mol = pred.geometry.mol
    rows = []
    for i, (s, q) in enumerate(zip(pred.species, pred.charges)):
        a = mol.GetAtomWithIdx(i)
        r = {"atom": i, "element": s, "bonded to": " ".join(f"{n.GetSymbol()}{n.GetIdx()}" for n in a.GetNeighbors()),
             "q CHELPG (e)": round(float(q), 4)}
        if std is not None:
            r["q mean over conformers (e)"] = round(float(pred.charges_all[:, i].mean()), 4)
            r["SD over conformers (e)"] = round(float(std[i]), 4)
        r["r1 env. count in training"] = int(env[i, 0])
        r["r2 env. count in training"] = int(env[i, 1])
        r["typical |error| (e)"] = round(float(exp_err[i]), 3)
        r["flag"] = "unseen environment" if (env[i, 0] == 0 or env[i, 1] == 0) else ""
        rows.append(r)
    return pd.DataFrame(rows)


def stats_markdown(pred) -> str:
    s, st = pred.surface, pred.surface_stats
    sp = pred.species
    md = ["| Quantity | Value |", "|---|---|",
          f"| V<sub>min</sub> (DrugESP point surface) | **{s['vmin_kcal']:+.2f} kcal/mol**, on the sphere of {sp[s['vmin_atom']]}{s['vmin_atom']} |",
          f"| V<sub>max</sub> (DrugESP point surface) | **{s['vmax_kcal']:+.2f} kcal/mol**, on the sphere of {sp[s['vmax_atom']]}{s['vmax_atom']} |",
          f"| Surface points (200 per atom, exposed) | {s['n_points']} |",
          f"| Dipole from charges | {pred.dipole_D:.2f} D |"]
    if st:
        md += [f"| Mesh surface area | {st['area_A2']:.1f} Å² (positive {st['area_pos_A2']:.1f}, negative {st['area_neg_A2']:.1f}) |",
               f"| Mean ESP: positive / negative regions | {st['V_pos_mean']:+.2f} / {st['V_neg_mean']:+.2f} kcal/mol |",
               f"| σ²₊ / σ²₋ / σ²tot | {st['sigma2_pos']:.1f} / {st['sigma2_neg']:.1f} / {st['sigma2_tot']:.1f} (kcal/mol)² |",
               f"| Balance ν = σ²₊σ²₋/σ⁴tot | {st['nu_balance']:.3f} |",
               f"| Average deviation Π | {st['Pi_avg_dev']:.2f} kcal/mol |"]
    md.append("")
    if getattr(pred, "radii_name", "cosmo") == "cosmo":
        md.append("Surface: COSMO radii, 200 golden-spiral points per atom, Coulomb sum. This is exactly the protocol of "
                  "`Drug_ESP_149k.json`, so V<sub>min</sub>/V<sub>max</sub> are directly comparable with its `vmin_kcal`/`vmax_kcal`.")
    else:
        md.append("Surface: Bondi vdW radii, same point protocol. The `vmin_kcal`/`vmax_kcal` of `Drug_ESP_FDA.json` follow "
                  "a Bondi-type surface; those of `Drug_ESP_149k.json` use COSMO radii.")
    md.append("The area-weighted statistics use a mesh with the same radii as the 3D view.")
    return "\n".join(md)


def histogram(pred, dark=False):
    if pred.mesh_values is None:
        return go.Figure()
    from chelpg_esp.esp import triangle_areas
    area = triangle_areas(pred.mesh_verts, pred.mesh_faces)
    vf = pred.mesh_values[pred.mesh_faces].mean(1)
    return viz.esp_histogram(vf, weights=area, dark=dark)



def key_results(pred) -> str:
    s = pred.surface
    metrics = [
        ("low", "V<sub>min</sub>", f"{s['vmin_kcal']:+.1f}", "kcal/mol"),
        ("high", "V<sub>max</sub>", f"{s['vmax_kcal']:+.1f}", "kcal/mol"),
        ("moment", "Dipole", f"{pred.dipole_D:.2f}", "D"),
    ]
    cards = "".join(f'<div class="{kind}"><span>{name}</span><strong>{v}</strong><small>{unit}</small></div>'
                    for kind, name, v, unit in metrics)
    name = getattr(pred, "batch_label", None) or EXAMPLE_NAMES.get(pred.report.smiles_in, "Prediction")
    result = f'<h3 class="result-name">{_esc(name)}</h3><div class="metrics">{cards}</div>'
    if len(pred.charges_all) > 1:
        result += f'<p class="hint">Lowest-energy conformer of {len(pred.charges_all)} shown.</p>'
    for note in pred.notes:
        result += f'<p class="hint">{_esc(note)}</p>'
    return result


def write_downloads(pred, *, table=None) -> list:
    if table is None:
        table = atom_table(pred)
    can = pred.report.canonical_smiles
    tag = "mol_" + hashlib.sha1(can.encode()).hexdigest()[:8]
    d = tempfile.mkdtemp(prefix="chelpg_")
    sp, X, q = pred.species, pred.coords, pred.charges
    cid = pred.geometry.conformer_ids[pred.display_idx]
    props = {**PROVENANCE, "canonical_smiles": can, "domain_level": pred.report.level,
             "model": "DrugESP-149k SchNet CHELPG (B3LYP/6-31G* target), github.com/staradutt/DrugESP-149k",
             "geometry": "RDKit ETKDGv3 (seed 42) + MMFF94", "Vmin_kcal_mol": f"{pred.surface['vmin_kcal']:.3f}",
             "Vmax_kcal_mol": f"{pred.surface['vmax_kcal']:.3f}", "dipole_debye": f"{pred.dipole_D:.3f}"}
    if getattr(pred, "pubchem_cid", None):
        props["pubchem_cid"] = pred.pubchem_cid
    files = [exports.write_sdf(os.path.join(d, f"{tag}_charges.sdf"), pred.geometry.mol, cid, q, props),
             exports.write_pqr(os.path.join(d, f"{tag}.pqr"), sp, X, q,
                               radii=RADII_SETS[getattr(pred, "radii_name", "cosmo")],
                               radii_label="COSMO" if getattr(pred, "radii_name", "cosmo") == "cosmo" else "Bondi"),
             exports.write_xyz(os.path.join(d, f"{tag}_charges.xyz"), sp, X, q, can),
             exports.write_atom_csv(os.path.join(d, f"{tag}_atoms.csv"), table.to_dict(orient="records")),
             exports.write_surface_csv(os.path.join(d, f"{tag}_esp_surface_points.csv"), pred.surface["points"],
                                       pred.surface["values"], pred.surface["owner"])]
    if pred.mesh_verts is not None:
        lim = float(np.percentile(np.abs(pred.mesh_values), 99.5))
        files.append(exports.write_ply(os.path.join(d, f"{tag}_esp_mesh.ply"), pred.mesh_verts, pred.mesh_faces, pred.mesh_values, lim))
    summary = {**PROVENANCE, "input_smiles": pred.report.smiles_in, "canonical_smiles": can, "domain_level": pred.report.level,
               "domain_errors": pred.report.errors, "domain_warnings": pred.report.warnings,
               "max_tanimoto_to_training": pred.report.max_similarity, "nearest_training_molecules": pred.report.neighbours,
               "species": sp, "coords_A": X, "chelpg_charges_e": q, "n_conformers": int(len(pred.charges_all)),
               "vmin_kcal_mol": pred.surface["vmin_kcal"], "vmax_kcal_mol": pred.surface["vmax_kcal"],
               "vmin_xyz_A": pred.surface["vmin_xyz"], "vmax_xyz_A": pred.surface["vmax_xyz"],
               "dipole_debye": pred.dipole_D, "surface_radii": getattr(pred, "radii_name", "cosmo"),
               "surface_statistics": pred.surface_stats, "timings_s": pred.timings, "device": pred.device}
    if getattr(pred, "pubchem_cid", None):
        summary.update(pubchem_cid=pred.pubchem_cid, compound_name=pred.batch_label)
    files.append(exports.write_json(os.path.join(d, f"{tag}_summary.json"), summary))
    return files


# --------------------------------------------------------------------------- callbacks
def on_predict(smiles, n_conf, resolution, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark,
               radii=None, dipole=False, source=None):
    radii_name = RADII_CHOICES.get(radii, "cosmo")
    try:
        pred = PRED.run(smiles, n_conformers=int(n_conf), mesh_spacing=RESOLUTION.get(resolution, 0.25),
                        radii_name=radii_name, gpu_fn=gpu_stage)
        if source and source["smiles"] == smiles:
            pred.batch_label = source["name"]
            pred.pubchem_cid = source["cid"]
            if not pred.ok and pred.report.errors:
                scene = structure_preview(smiles, pred.batch_label, pred.report.errors[0])
                if scene:
                    return "", "", scene, "", None, "", go.Figure(), None, None
    except Exception as exc:  # embedding failures etc.
        msg = f'<div class="notice error">{_esc(exc)}</div>'
        return msg, "", empty_figure(dark), "", None, "", go.Figure(), None, None
    return render_prediction(pred, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole)


def on_lookup(n_conf, resolution, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark,
              radii, dipole, evt: gr.EventData):
    smi, name, cid = evt.smiles, evt.name, evt.cid
    if (not isinstance(smi, str) or not 0 < len(smi) <= 512 or not smi.isascii()
            or any(c.isspace() or c in "|\0" for c in smi) or not isinstance(name, str)
            or (cid is not None and (type(cid) is not int or not 0 < cid < 10**10))):
        raise gr.Error("The selected record does not have a usable SMILES.")
    source = dict(smiles=smi, name=" ".join(name.split())[:512], cid=cid)
    results = on_predict(smi, n_conf, resolution, color_mode, fixed_limit, opacity, show_mol, atom_colors,
                         dark, radii, dipole, source)
    return (*results, smi, None, gr.update(selected="surface"), source)


def render_prediction(pred, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole):
    rep_html = report_html(pred.report)
    if not pred.ok:
        return rep_html, "", empty_figure(dark), "", None, "", go.Figure(), None, None
    rep_html += group_picker(pred.geometry.mol, pred.charges, selection_key(pred))
    table = atom_table(pred)
    scene = make_figure(pred, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole, table=table)
    return (rep_html, key_results(pred), scene, depictions(pred), table, stats_markdown(pred),
            histogram(pred, dark), write_downloads(pred, table=table), pred)


def on_restyle(pred, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole=False):
    return make_figure(pred, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole)


def parse_batch(text, file):
    items = []
    if file is not None:
        path = file if isinstance(file, str) else getattr(file, "name", None)
        if path.lower().endswith(".txt"):
            return parse_batch(Path(path).read_text(encoding="utf-8-sig") + "\n" + (text or ""), None)
        df = pd.read_csv(path, sep="," if path.lower().endswith(".csv") else "\t",
                         dtype=str, keep_default_na=False)
        cols = {c.lower(): c for c in df.columns}
        scol = cols.get("smiles") or df.columns[0]
        ncol = cols.get("name") or cols.get("id")
        for _, r in df.iterrows():
            items.append((str(r[scol]).strip(), str(r[ncol]) if ncol else ""))
    for line in (text or "").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split(None, 1)
        items.append((parts[0], parts[1] if len(parts) > 1 else ""))
    return items


def on_batch(text, file):
    return batch_data(text, file)[:3]


def batch_data(text, file):
    items = parse_batch(text, file)
    if not items:
        return None, None, "Paste SMILES or choose a CSV file.", []
    note = ""
    if len(items) > BATCH_LIMIT:
        note = f"Only the first {BATCH_LIMIT} of {len(items)} molecules were processed (CHELPG_BATCH_LIMIT). "
        items = items[:BATCH_LIMIT]
    rows = PRED.run_batch([s for s, _ in items], gpu_batch_fn=gpu_batch)
    table = []
    d = tempfile.mkdtemp(prefix="chelpg_batch_")
    sdf_path = os.path.join(d, "batch_charges.sdf")
    w = Chem.SDWriter(sdf_path)
    n_ok = 0
    for (smi, name), r in zip(items, rows):
        r["name"] = name
        table.append({"name": name, "input": smi, "canonical_smiles": r["canonical_smiles"], "domain": r["domain"],
                      "max_tanimoto": r["max_tanimoto"], "dipole_D": r.get("dipole_D"), "Vmin_kcal_mol": r.get("vmin_kcal"),
                      "Vmax_kcal_mol": r.get("vmax_kcal"), "messages": r["messages"]})
        if "charges" in r:
            n_ok += 1
            g = r["geometry"]
            m = Chem.Mol(g.mol)
            for a, q in zip(m.GetAtoms(), r["charges"]):
                a.SetDoubleProp("CHELPG_charge", float(q))
            Chem.CreateAtomDoublePropertyList(m, "CHELPG_charge")
            for k, v in PROVENANCE.items():
                m.SetProp(k, v)
            for k, v in (("_Name", name or r["canonical_smiles"]), ("canonical_smiles", r["canonical_smiles"]),
                         ("domain_level", r["domain"]), ("Vmin_kcal_mol", r["vmin_kcal"]), ("Vmax_kcal_mol", r["vmax_kcal"]),
                         ("dipole_debye", r["dipole_D"])):
                m.SetProp(k, str(v))
            w.write(m)
    w.close()
    df = pd.DataFrame(table)
    csv_path = os.path.join(d, "batch_results.csv")
    df.to_csv(csv_path, index=False)

    msg = note + f"{n_ok} of {len(items)} predicted"
    return df, [csv_path, sdf_path] if n_ok else [csv_path], msg, rows


# --------------------------------------------------------------------------- about text
def about_markdown() -> str:
    v = VAL
    t = v["charges_test_split_dataset_geometry"]
    e = v["esp_predicted_vs_dft_chelpg_charges_test"]
    q = v["esp_vs_orca_qm_500"]
    g = v["geometry_regeneration_rdkit"]
    f = v["fda_external_set"]
    rc = v["reimplementation_checks"]
    L = STATS["hard_limits"]
    th = STATS["soft_thresholds"]
    cal = STATS["calibration"]
    fm = f["mae_by_level_dataset_geometry"]
    sim_rows = "\n".join(f"| [{r['lo']:.2f}, {r['hi']:.2f}) | {r['n_test_mol']} | {r['mol_mae_mean']:.4f} | {r['mol_mae_p90']:.4f} |"
                         for r in cal["by_max_tanimoto"])
    env_rows = "\n".join(f"| {r['label']} | {r['n_test_atoms']} | {r['atom_mae']:.4f} |" for r in cal["by_atom_r2_env_count"])
    return f"""
### Search by name
**Find & view** sends the name or CID you submit to [PubChem](https://pubchem.ncbi.nlm.nih.gov/).
Check the linked record and SMILES for the intended stereochemistry and salt form. Outside the prediction
limits, CHELSEA shows a structure preview when possible. Direct SMILES and batch inputs bypass PubChem.

### Reading the charges
**Treat buried atoms with caution.** CHELPG charges are generally more reliable for atoms exposed at the
molecular surface. Several different charges on buried atoms can produce almost the same external potential.
Even a good surface fit can leave those individual charges uncertain. [Why this happens](https://www.cup.uni-muenchen.de/ch/compchem/pop/chelpg.html)

The dipole arrow points from negative to positive charge along **μ = Σ qᵢ rᵢ**.
Its length adjusts to fit the molecule. The magnitude is shown in debye (D).

### Functional groups
The gold region in each thumbnail marks one match. Its charge includes the highlighted atoms and their
attached hydrogens. Hover over a card to see its atom indices. A check means the whole group is selected
and a dash means part of it is selected. Clicking a partial group adds the missing atoms.
Overlapping groups share atoms, which count once in the sum. Removing a group removes all its atoms.
RDKit matches common functional groups with SMARTS rules. The list is not exhaustive. Aromatic rings
are shown separately, including individual rings in fused systems.

### How {NAME} works
1. **Domain check.** The SMILES is parsed and canonicalised. It is then checked against the DrugESP-149k training set.
   The rules are the dataset's own selection criteria and size range: {L['mw_min']:.0f}-{L['mw_max']:.0f} Da,
   {L['heavy_min']}-{L['heavy_max']} heavy atoms, {L['atoms_min']}-{L['atoms_max']} atoms including H, elements H C N O F S Cl,
   neutral, no charged atoms, one fragment, closed shell, at least one heteroatom. A molecule that fails any rule is rejected.
   Accepted molecules are compared with the {v['split']['train']:,} training molecules in two ways.
   The first is Morgan radius-2 Tanimoto similarity to the nearest training molecule. The second is whether each atom's
   radius-1 and radius-2 environment occurs in training.
2. **Geometry.** The dataset protocol is used: RDKit ETKDGv3 (seed 42) followed by MMFF94 (2000 iterations). Optionally an
   ensemble of conformers is generated, and the charges of all conformers are predicted in one GPU batch.
3. **Charges.** These come from the SchNet model and weights published in
   [DrugESP-149k, May 17, 2026 checkpoint]({MODEL_URL}).
   The model was trained on B3LYP/6-31G* CHELPG charges (ORCA 6.0.0) at the MMFF94 geometries. Its layers are re-implemented
   in plain PyTorch, so no torch_geometric, torch_cluster or torch_scatter is needed. Charges match the original PyG model
   exactly: maximum difference {rc['charges_vs_pyg_schnet_reference_max_abs_diff_e']:.1e} e over {rc['charges_vs_pyg_n_atoms']} atoms.
   The 32-neighbour list follows the CUDA radius kernel used in training ({rc['neighbour_list_vs_cuda_kernel_loop']}).
4. **ESP.** The ESP is a Coulomb sum of the predicted point charges, V(r) = Σ q<sub>j</sub>/|r − R<sub>j</sub>|, evaluated on the CPU or GPU.
   The surface follows `compute_surfce_extrema.py`: the union of COSMO-radius spheres, 200 golden-spiral points per atom,
   buried points removed. The 3D viewer evaluates the potential at the nearest surface point for each pixel.
   The mesh for area statistics and PLY export uses marching cubes on the signed
   distance field, with the ESP evaluated at every vertex. This code reproduces the dataset's stored `vmin_kcal`/`vmax_kcal`
   from the DFT charges to {rc['stored_vmin_vmax_reproduced_max_abs_diff_kcal']['cosmo_radii']:.1e} kcal/mol.

### Accuracy on the stored dataset geometries
The charge and dipole tests use {t['n_mol']:,} held-out MOSES molecules ({t['n_atoms']:,} atoms).
The separate 500-molecule ORCA comparison includes {q['molecule_counts']['train']} training,
{q['molecule_counts']['val']} validation and {q['molecule_counts']['test']} held-out molecules.
| Quantity | Value |
|---|---|
| Charge MAE / RMSE / R | {t['MAE_e']:.4f} e / {t['RMSE_e']:.4f} e / {t['R']:.4f} |
| Per-element MAE (e) | H {t['MAE_H']:.4f} · C {t['MAE_C']:.4f} · N {t['MAE_N']:.4f} · O {t['MAE_O']:.4f} · F {t['MAE_F']:.4f} · S {t['MAE_S']:.4f} · Cl {t['MAE_Cl']:.4f} |
| Dipole magnitude MAE (from charges) | {t['dipole_mag_MAE_D']:.3f} D |
| Surface ESP vs ESP from DFT CHELPG charges ({e['n_mol']} molecules) | MAE {e['ESP_MAE_kcal_mean']:.2f} kcal/mol, median per-molecule R² {e['per_mol_R2_median']:.4f} |
| V<sub>min</sub> / V<sub>max</sub> error | {e['Vmin_MAE_kcal']:.2f} / {e['Vmax_MAE_kcal']:.2f} kcal/mol |
| ESP vs ORCA QM ESP, all 500 molecules | Predicted charges give R² {q['all_500']['R2_schnet_vs_qm']:.3f} and MAE {q['all_500']['MAE_schnet_vs_qm']:.2f} kcal/mol. DFT CHELPG charges give R² {q['all_500']['R2_chelpg_vs_qm']:.3f} and MAE {q['all_500']['MAE_chelpg_vs_qm']:.2f} kcal/mol. |
| ESP vs ORCA QM ESP, held-out subset ({q['test_split_only']['n_points']:,} points) | Predicted charges give R² {q['test_split_only']['R2_schnet_vs_qm']:.3f} and MAE {q['test_split_only']['MAE_schnet_vs_qm']:.2f} kcal/mol. |

**Geometry caveat.** RDKit {v['environment']['rdkit']} does not reproduce the dataset conformers
({g['identical_coordinates']}/{g['n_molecules']} identical; median RMSD {g['rmsd_median_A']:.2f} Å). Against DFT charges computed on
the dataset conformer, the charge MAE for these {g['n_molecules']} molecules is {g['mae_vs_dft_on_regenerated_geometry_e']:.4f} e from SMILES, compared with
{g['mae_vs_dft_on_dataset_geometry_e']:.4f} e on the dataset geometry. The SMILES comparison includes the effect of
changing the conformer. Use the conformer ensemble to inspect how the predictions vary.

**Surface definitions in the source data.** The `vmin_kcal`/`vmax_kcal` values in `Drug_ESP_149k.json` are reproduced
exactly with COSMO radii, which is the default here. Those in `Drug_ESP_FDA.json` follow a Bondi-type surface: the
median deviation from a Bondi recomputation is
{rc['fda_file_stored_vmin_vmax_vs_recomputed_kcal']['bondi_median']:.2f} kcal/mol, against
{rc['fda_file_stored_vmin_vmax_vs_recomputed_kcal']['cosmo_median']:.1f} kcal/mol for COSMO. Choose *Bondi vdW radii* to
compare with that file.

### How the domain levels were calibrated
Thresholds: *out of domain* if the nearest-neighbour Tanimoto is below {th['sim_out']:.2f} ({th['sim_out_pct_test']:.1f}% of test
molecules) or an atom has an unseen radius-1 environment. *Borderline* if the Tanimoto is below {th['sim_border']:.2f}
({th['sim_border_pct_test']:.1f}% of test molecules), or an atom has an unseen radius-2 environment, or a descriptor is outside the
training range.

| Nearest-neighbour Tanimoto | Test molecules | Mean per-molecule MAE (e) | 90th percentile (e) |
|---|---|---|---|
{sim_rows}

| Atom's radius-2 environment, count in training | Test atoms | Atom MAE (e) |
|---|---|---|
{env_rows}

External check on {f['n']} FDA-approved drugs (DrugESP FDA set, DFT CHELPG at the dataset geometries).
{f['domain_levels'].get('rejected', 0)} are rejected by the hard rules, mostly for size. For the rest, the MAE by level is:
in domain {fm['in-domain']['mean']:.4f} e (n = {fm['in-domain']['count']}), borderline {fm['borderline']['mean']:.4f} e
(n = {fm['borderline']['count']}), out of domain {fm['out-of-domain']['mean']:.4f} e (n = {fm['out-of-domain']['count']}).

### Limitations
These are gas-phase B3LYP/6-31G* CHELPG charges for MMFF94 conformers. Point charges cannot represent σ-holes or lone-pair
anisotropy: even the DFT CHELPG charges give an MAE of {q['all_500']['MAE_chelpg_vs_qm']:.1f} kcal/mol against the QM ESP.
Charged species, salts and elements outside H/C/N/O/F/S/Cl are not supported.

### How to cite CHELSEA
When publishing results, please cite the **main DrugESP paper**, CHELSEA and the dataset.

Taradutt Pattnaik, S. Pamir Alpay and Umut Ozuguzel (2026).
[A quantum chemical dataset of electrostatic and electronic properties of drug-like molecules](https://doi.org/{PAPER_DOI}).
*Scientific Data*. [All citations and BibTeX](https://github.com/umozu/CHELSEA-ESP#how-to-cite)

### Software and data credits
**{SOFTWARE}** · {FULL_NAME}. Developed by [{SOFTWARE_AUTHOR}](https://github.com/umozu).
The CHELSEA source code is MIT licensed.

[DrugESP v2.0](https://doi.org/{DATASET_DOI}) by Taradutt Pattnaik, Pamir Alpay and Umut Ozuguzel
is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). CHELSEA uses a subset of its
SMILES, derived molecular fingerprints, atom-environment counts and validation summaries.

The [DrugESP-149k source](https://github.com/staradutt/DrugESP-149k/tree/{MODEL_REVISION}) by Taradutt Pattnaik
provides the model and protocols. The app uses the [MOSES](https://github.com/molecularsets/moses)
benchmark split and implements the [PyTorch Geometric SchNet](https://github.com/pyg-team/pytorch_geometric)
architecture in PyTorch. See THIRD_PARTY_NOTICES.md in the distribution for the software notices.
"""


# --------------------------------------------------------------------------- UI
THEME = gr.themes.Base(
    primary_hue="amber", secondary_hue="stone", neutral_hue="stone",
    font=["Segoe UI", "Arial", "sans-serif"], font_mono=["Consolas", "monospace"],
).set(
    background_fill_primary="#faf8ef", background_fill_secondary="#f7f5eb",
    body_text_color="#302f26", body_text_color_subdued="#686650",
    block_background_fill="#fffefa", block_border_width="0px", block_padding="0px",
    block_shadow="none", block_label_background_fill="transparent",
    block_label_text_color="#524f3d", block_label_text_weight="600",
    block_title_text_color="#524f3d", block_title_text_weight="600",
    input_background_fill="#fcfbf5", input_border_color="#dedbcb", input_shadow="none",
    input_border_color_focus="#b78b1e", input_shadow_focus="0 0 0 2px #fce9a4",
    button_primary_background_fill="#f5d66e", button_primary_background_fill_hover="#f2cc4f",
    button_primary_border_color="#e7c55c", button_primary_text_color="#342d17",
    button_secondary_background_fill="#f7f4e7", button_secondary_text_color="#47432b",
    checkbox_background_color_selected="#427466", checkbox_border_color_selected="#427466",
    slider_color="#c19a32", border_color_primary="#e5e1cf",
)
# Use the same warm palette on machines that request dark mode. The plot has its own switch.
for _attr in vars(THEME):
    if _attr.endswith("_dark") and hasattr(THEME, _attr[:-5]):
        setattr(THEME, _attr, getattr(THEME, _attr[:-5]))

_LAUNCH_PARAMS = inspect.signature(gr.Blocks.launch).parameters
_BLOCKS_KW = {} if "theme" in _LAUNCH_PARAMS else {"theme": THEME, "css": CSS}
_LISTENER_PARAMS = inspect.signature(gr.Button().click).parameters
_PRIVATE = {"api_visibility": "private"} if "api_visibility" in _LISTENER_PARAMS else {"api_name": False}
DEVICE_TEXT = "GPU (ZeroGPU)" if os.environ.get("SPACES_ZERO_GPU") else device_label(PRED.device)
EXAMPLE_NAMES = {e["smiles"]: e["name"].split(" (")[0].capitalize() for e in EXAMPLES}
EXAMPLE_LIST = "\n".join(f"{s} {n}" for s, n in list(EXAMPLE_NAMES.items())[:6])
STANDARD = "Standard (0.25 Å grid)"
COSMO = next(iter(RADII_CHOICES))

HEADER = f"""
<header class="mast">
  <div class="wordmark">
    {Path(ASSETS, "chelsea.svg").read_text(encoding="utf-8")}
    <div><h1>{NAME}</h1><p>{FULL_NAME}</p></div>
  </div>
  <span class="device"><i></i>{_esc(DEVICE_TEXT.replace("GPU: NVIDIA GeForce ", "GPU · "))}</span>
</header>
"""


def batch_list(rows):
    if not rows:
        return ""
    parts = ['<div class="batch-head"><span>Molecule</span><span>Dipole</span><span>Domain</span></div>',
             '<div class="molecules">']
    selected = first_valid_index(rows)
    for idx, row in enumerate(rows):
        name = row["name"] or row["input"]
        level = row["domain"]
        mu = f'{row["dipole_D"]:.2f} D' if "dipole_D" in row else "—"
        parts.append(f'<button type="button" data-row="{idx}" aria-pressed="{str(idx == selected).lower()}" '
                     f'title="{_esc(row["input"])}">'
                     f'<span>{_esc(name)}</span><span>{mu}</span>'
                     f'<span class="status {level}">{LEVELS[level]}</span></button>')
    return "".join(parts) + "</div>"


def preview_row(rows, index, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole):
    row = rows[index]
    pred = PRED.from_batch_row(row, gpu_fn=gpu_surface)
    pred.batch_label = row["name"] or EXAMPLE_NAMES.get(row["input"], f"Molecule {index + 1}")
    rendered = render_prediction(pred, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole)
    smi = row["input"]
    return (*rendered, smi, smi if smi in EXAMPLE_NAMES else None, 1, STANDARD, COSMO, gr.update(selected="surface"))


def select_row(rows, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole, evt: gr.EventData):
    index = int(evt.index)
    if not 0 <= index < len(rows):
        raise gr.Error("Run the batch again to refresh this list.")
    return preview_row(rows, index, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole)


def first_valid_index(rows):
    return next((i for i, r in enumerate(rows) if "charges" in r), 0)


def first_row(rows, color_mode, fixed_limit, opacity, show_mol, atom_colors, dark, dipole):
    if not rows:
        return (*([gr.skip()] * len(preview_outputs)), gr.update(open=True))
    preview = preview_row(rows, first_valid_index(rows), color_mode, fixed_limit,
                          opacity, show_mol, atom_colors, dark, dipole)
    return (*preview, gr.update(open=False))


def batch_ui(text, file):
    try:
        df, paths, msg, rows = batch_data("" if file else text, file)
    except (ValueError, OSError, pd.errors.ParserError) as exc:
        raise gr.Error(f"Could not read batch. {exc}") from exc
    if rows:
        msg += " · Select a row to view"
    return df, paths, msg, rows, batch_list(rows)


with gr.Blocks(title=f"{NAME} · {FULL_NAME}", analytics_enabled=False, **_BLOCKS_KW) as demo:
    gr.HTML(HEADER, apply_default_css=False)
    if PRED.checker.selfcheck_message:
        gr.Markdown(f"> **Warning** {PRED.checker.selfcheck_message}")
    state = gr.State()
    name_source = gr.State()
    batch_rows = gr.State([])
    with gr.Row(elem_id="workspace", equal_height=False):
        with gr.Column(scale=4, min_width=340, elem_id="sidebar"):
            with gr.Column(elem_id="inputs"):
                with gr.Tabs(elem_id="input-tabs"):
                    with gr.Tab("Single molecule", id="single"):
                        lookup = gr.HTML("", elem_id="lookup", apply_default_css=False,
                                         html_template=Path(HERE, "name_search.html").read_text(encoding="utf-8"),
                                         js_on_load=Path(HERE, "name_search.js").read_text(encoding="utf-8")
                                         + "\nmountLocalSearch(element, trigger, " + json.dumps(EXAMPLES) + ");")
                        examples = gr.Dropdown([(e["name"][0].upper() + e["name"][1:], e["smiles"]) for e in EXAMPLES],
                                               label="Example molecule", filterable=False, interactive=True,
                                               value=EXAMPLES[0]["smiles"], elem_id="examples")
                        smiles = gr.Textbox(label="SMILES", value=EXAMPLES[0]["smiles"], lines=2, max_lines=4,
                                            placeholder="Paste a SMILES string", interactive=True, elem_id="query")
                        with gr.Accordion("Calculation settings", open=False, elem_id="settings"):
                            n_conf = gr.Slider(1, 50, value=1, step=1, label="Conformers")
                            resolution = gr.Radio(list(RESOLUTION), value=STANDARD, label="Mesh for statistics and PLY")
                            radii = gr.Radio(list(RADII_CHOICES), value=COSMO, label="Surface radii")
                        run_btn = gr.Button("Predict charges & ESP", variant="primary", elem_id="predict")
                    with gr.Tab("Batch", id="batch"):
                        with gr.Accordion("Batch input", open=True) as batch_input:
                            batch_text = gr.Textbox(lines=3, max_lines=5, label="One SMILES per line · optional name",
                                                    placeholder="Paste molecules or load examples", elem_id="batch-text")
                            batch_file = gr.File(label="Or upload a CSV with a smiles column", file_types=[".csv", ".txt", ".tsv"],
                                                 file_count="single", type="filepath", height=144, elem_id="upload")
                            with gr.Row(elem_id="batch-actions"):
                                sample_btn = gr.Button("Load examples", min_width=115)
                                batch_btn = gr.Button("Run batch", variant="primary", min_width=115)
                        batch_msg = gr.Markdown()
                        batch_listing = gr.HTML("", elem_id="batch-rows", apply_default_css=False, js_on_load="""
                            element.addEventListener('click', e => {
                                const row = e.target.closest('button[data-row]');
                                if (!row) return;
                                element.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
                                row.setAttribute('aria-pressed', 'true');
                                trigger('click', {index: Number(row.dataset.row)});
                            });
                        """)
                        batch_files = gr.File(file_count="multiple", show_label=False, interactive=False,
                                              elem_id="batch-files", container=False)
                        batch_table = gr.Dataframe(visible=False, interactive=False)
            with gr.Column(elem_id="result"):
                summary = gr.HTML("", apply_default_css=False)
                domain_html = gr.HTML("", apply_default_css=False,
                                      js_on_load=SELECTION_JS + Path(HERE, "functional_groups.js").read_text(encoding="utf-8"))
        with gr.Column(scale=8, min_width=370, elem_id="viewer"):
            # The table needs both drawings on its first visit. Keep these
            # components mounted together even when Gradio defers inactive tabs.
            with gr.Column(elem_id="views"):
                with gr.Tabs(elem_id="view-tabs", overflow_behavior="wrap") as views:
                    gr.Tab("3D surface", id="surface")
                    gr.Tab("2D charges", id="depict")
                    gr.Tab("Atoms", id="atoms")
                    with gr.Tab("Statistics", id="stats"):
                        stats_out = gr.Markdown()
                        hist_out = gr.Plot(show_label=False)
                    with gr.Tab("Downloads", id="files"):
                        gr.Markdown("**Selected molecule** · SDF, PQR, XYZ, atom and surface CSVs, mesh and JSON summary. Atom indices start at 0 in the viewer and CSV. PQR serials start at 1.")
                        files_out = gr.File(file_count="multiple", label="Files", interactive=False)
                with gr.Column(elem_id="surface"):
                    fig_out = gr.HTML(value=empty_figure(), elem_id="surface-plot", apply_default_css=False,
                                       html_template=Path(HERE, "viewer3d.html").read_text(encoding="utf-8"),
                                       js_on_load=SELECTION_JS + Path(HERE, "viewer3d.js").read_text(encoding="utf-8"))
                    with gr.Row(elem_id="tools"):
                        dipole = gr.Checkbox(value=False, label="Dipole arrow (− → +)", container=False, min_width=145)
                        show_mol = gr.Checkbox(value=True, label="Molecule", container=False, min_width=88)
                        atom_colors = gr.Checkbox(value=False, label="Color by charge", container=False, min_width=130)
                        dark = gr.Checkbox(value=False, label="Dark background", container=False, min_width=138)
                    with gr.Accordion("Surface appearance", open=False):
                        with gr.Row():
                            opacity = gr.Slider(0.2, 1.0, value=0.65, step=0.05, label="Opacity")
                            color_mode = gr.Radio(["Auto (symmetric)", "Fixed range"], value="Auto (symmetric)", label="Color scale")
                            fixed_limit = gr.Slider(5, 80, value=40, step=1, label="Fixed range ± (kcal/mol)")
                with gr.Column(elem_id="depict"):
                    depict_out = gr.HTML(apply_default_css=False, elem_id="charge-map",
                                         js_on_load=SELECTION_JS + Path(HERE, "charge_layout.js").read_text(encoding="utf-8")
                                         + "\n" + Path(HERE, "charge_map.js").read_text(encoding="utf-8"))
                with gr.Column(elem_id="atoms"):
                    gr.Markdown("**Charge reliability** &nbsp; Charges on exposed atoms are generally more reliable than those on buried atoms.")
                    # Keep the predict API's original DataFrame output. The visible table uses
                    # the same rows and atom indices as the scene and the atom CSV.
                    table_out = gr.Dataframe(interactive=False, visible=False)
                    gr.HTML(elem_id="atom-table", apply_default_css=False,
                            html_template=Path(HERE, "atom_table.html").read_text(encoding="utf-8"),
                            js_on_load=SELECTION_JS + Path(HERE, "atom_table.js").read_text(encoding="utf-8"))
    with gr.Accordion("About & validation", open=False, elem_id="about"):
        gr.Markdown(about_markdown())

    style = [color_mode, fixed_limit, opacity, show_mol, atom_colors, dark]
    inputs = [smiles, n_conf, resolution, *style, radii, dipole]
    outputs = [domain_html, summary, fig_out, depict_out, table_out, stats_out, hist_out, files_out, state]
    preview_outputs = [*outputs, smiles, examples, n_conf, resolution, radii, views]
    preview_inputs = [batch_rows, *style, dipole]
    lookup.click(on_lookup, inputs[1:], [*outputs, smiles, examples, views, name_source],
                 trigger_mode="always_last", **_PRIVATE).then(fn=None, js="""
        () => document.querySelector('#compound-name')?.dispatchEvent(new Event('lookup-finished'))
    """, **_PRIVATE)
    run_btn.click(on_predict, [*inputs, name_source], outputs, api_name="predict")
    smiles.submit(on_predict, [*inputs, name_source], outputs, **_PRIVATE)
    # The plot is shared. A fresh single prediction supersedes any active batch row.
    gr.on(triggers=[run_btn.click, smiles.submit, examples.input], fn=None, queue=False, js="""
        () => document.querySelector('#batch-rows [aria-pressed="true"]')?.setAttribute('aria-pressed', 'false')
    """, **_PRIVATE)
    smiles.input(lambda: (None, None), outputs=[examples, name_source], queue=False, **_PRIVATE)
    examples.input(lambda smi: (smi or "", None), examples, [smiles, name_source], queue=False, **_PRIVATE).then(
        on_predict, inputs, outputs, **_PRIVATE)
    if not PRED.zero_gpu:
        demo.load(on_predict, inputs, outputs, show_progress="hidden", **_PRIVATE)
    for comp in [*style, dipole]:
        comp.change(on_restyle, [state, *style, dipole], fig_out, show_progress="hidden",
                    trigger_mode="always_last", **_PRIVATE)

    sample_btn.click(lambda: (EXAMPLE_LIST, None), outputs=[batch_text, batch_file], **_PRIVATE)
    batch_file.change(lambda f: gr.update(interactive=f is None, visible=f is None), batch_file, batch_text, **_PRIVATE)
    batch_btn.click(lambda: None, outputs=name_source, queue=False, **_PRIVATE)
    batch_btn.click(batch_ui, [batch_text, batch_file],
                    [batch_table, batch_files, batch_msg, batch_rows, batch_listing], api_name="batch").success(
        first_row, preview_inputs, [*preview_outputs, batch_input], **_PRIVATE)
    batch_listing.click(select_row, preview_inputs, preview_outputs, trigger_mode="always_last", **_PRIVATE)


def launch(**kwargs):
    """Launch with theme/CSS passed where the installed Gradio expects them (Gradio 6: launch())."""
    extra = {"theme": THEME, "css": CSS} if "theme" in _LAUNCH_PARAMS else {}
    if "footer_links" in _LAUNCH_PARAMS:
        extra["footer_links"] = []
    extra["favicon_path"] = os.path.join(ASSETS, "chelsea.svg")
    extra.update(kwargs)
    return demo.queue(max_size=40).launch(**extra)


def main():
    ap = argparse.ArgumentParser(description=f"{NAME} · {FULL_NAME}")
    ap.add_argument("--share", action="store_true", help="create a public gradio.live link (Colab)")
    ap.add_argument("--cpu", action="store_true", help="force CPU")
    ap.add_argument("--port", type=int, default=int(os.environ.get("PORT", 7860)))
    default_host = "0.0.0.0" if os.environ.get("SPACE_ID") else "127.0.0.1"
    ap.add_argument("--host", default=os.environ.get("GRADIO_SERVER_NAME", default_host))
    args = ap.parse_args()
    launch(share=args.share, server_name=args.host, server_port=args.port)


if __name__ == "__main__":
    main()
