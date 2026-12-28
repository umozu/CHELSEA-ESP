"""Local checks for CHELSEA downloads and the packaged model. No external services."""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

os.environ.setdefault("GRADIO_ANALYTICS_ENABLED", "False")
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")

import numpy as np
from rdkit import Chem

import app
from chelpg_esp import DATASET_DOI, FULL_NAME, MODEL_REVISION, NAME, PAPER_DOI, __version__
from deploy_to_hf import FILES

ROOT = Path(app.HERE)
ASSETS = ROOT / "assets"
DIAZEPAM = "CN1C2=CC=C(Cl)C=C2C(=NCC1=O)C1=CC=CC=C1"
ASPIRIN = "CC(=O)Oc1ccccc1C(=O)O"


class ReleaseTests(unittest.TestCase):
    def test_asset_integrity(self):
        manifest = (ASSETS / "SHA256SUMS").read_text(encoding="utf-8")
        entries = dict(line.split("  ", 1)[::-1] for line in manifest.splitlines())
        self.assertIn("schnet_chelpg_best.pt", entries)
        self.assertIn("domain_reference.npz", entries)
        self.assertIn("train_smiles.txt.gz", entries)
        for name, expected in entries.items():
            with self.subTest(asset=name):
                self.assertEqual(hashlib.sha256((ASSETS / name).read_bytes()).hexdigest(), expected)

    def test_brand_and_credits(self):
        self.assertIn(f"<h1>{NAME}</h1>", app.HEADER)
        self.assertIn(FULL_NAME, app.HEADER)
        self.assertIn(f"Developed by [{app.SOFTWARE_AUTHOR}]", app.about_markdown())
        self.assertIn(app.SOFTWARE_AUTHOR, (ROOT / "LICENSE").read_text(encoding="utf-8"))
        self.assertIn(DATASET_DOI, app.about_markdown())
        self.assertIn(f"https://doi.org/{PAPER_DOI}", app.about_markdown())
        self.assertIn(MODEL_REVISION, app.about_markdown())
        self.assertIn("https://creativecommons.org/licenses/by/4.0/", app.about_markdown())
        for name in ("README.md", "THIRD_PARTY_NOTICES.md", "CITATION.cff"):
            text = (ROOT / name).read_text(encoding="utf-8")
            for marker in (NAME, MODEL_REVISION, DATASET_DOI, PAPER_DOI):
                self.assertIn(marker, text, name)
        self.assertEqual(len(FILES), len(set(FILES)))
        for name in FILES:
            self.assertTrue((ROOT / name).is_file(), name)
        for name in ("LICENSE", "LICENSE_DrugESP-149k.txt", "THIRD_PARTY_NOTICES.md"):
            self.assertIn(name, FILES)

    def test_preferred_citation(self):
        import yaml
        item = yaml.safe_load((ROOT / "CITATION.cff").read_text(encoding="utf-8"))
        paper = item["preferred-citation"]
        self.assertEqual((paper["type"], paper["journal"], paper["doi"]),
                         ("article", "Scientific Data", "10.1038/s41597-026-08831-7"))
        self.assertEqual(paper["doi"], PAPER_DOI)
        self.assertEqual([a["family-names"] for a in paper["authors"]], ["Pattnaik", "Alpay", "Ozuguzel"])
        self.assertIn(DATASET_DOI, [r.get("doi") for r in item["references"]])
        for path in ("README.md", "THIRD_PARTY_NOTICES.md", "notebooks/CHELSEA_ESP_Colab.ipynb", "docs/validation.md"):
            text = (ROOT / path).read_text(encoding="utf-8")
            self.assertIn(paper["title"], text, path)
            self.assertIn(f"https://doi.org/{PAPER_DOI}", text, path)

    def test_single_molecule_exports(self):
        prediction = app.PRED.run(DIAZEPAM)
        self.assertTrue(prediction.ok)
        with tempfile.TemporaryDirectory() as tmp:
            with patch.object(app.tempfile, "mkdtemp", return_value=tmp):
                paths = [Path(p) for p in app.write_downloads(prediction)]
            self.assertCountEqual([p.suffix for p in paths], [".sdf", ".pqr", ".xyz", ".csv", ".csv", ".ply", ".json"])
            self.assertTrue(all(p.stat().st_size > 0 for p in paths))
            result = json.loads(next(p for p in paths if p.suffix == ".json").read_text())
            self.assertEqual(result["software"], f"{NAME} {__version__}")
            self.assertEqual(result["software_author"], app.SOFTWARE_AUTHOR)
            self.assertEqual(result["model_revision"], MODEL_REVISION)
            self.assertEqual(result["dataset_doi"], DATASET_DOI)
            self.assertEqual(result["paper_doi"], PAPER_DOI)
            self.assertAlmostEqual(sum(result["chelpg_charges_e"]), 0, places=4)
            sdf = next(p for p in paths if p.suffix == ".sdf")
            with Chem.SDMolSupplier(str(sdf), removeHs=False) as supplier:
                mol = next(supplier)
            self.assertEqual(mol.GetProp("software"), result["software"])
            self.assertEqual(mol.GetProp("software_author"), app.SOFTWARE_AUTHOR)
            self.assertEqual(mol.GetProp("model_revision"), MODEL_REVISION)
            self.assertEqual(mol.GetProp("paper_doi"), PAPER_DOI)
            q = [atom.GetDoubleProp("CHELPG_charge") for atom in mol.GetAtoms()]
            np.testing.assert_allclose(q, result["chelpg_charges_e"], atol=1e-7)

    def test_batch_and_rejection(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp, "example.csv")
            source.write_text(f"smiles,name\n{DIAZEPAM},Diazepam\n{ASPIRIN},Aspirin\n", encoding="utf-8")
            with patch.object(app.tempfile, "mkdtemp", return_value=tmp):
                df, paths, message, rows = app.batch_data("", str(source))
            self.assertEqual(message, "1 of 2 predicted")
            self.assertEqual(df["domain"].tolist(), ["in-domain", "rejected"])
            self.assertEqual([Path(p).name for p in paths], ["batch_results.csv", "batch_charges.sdf"])
            self.assertEqual(app.batch_list(rows).count("data-row="), 2)
            with Chem.SDMolSupplier(paths[1], removeHs=False) as supplier:
                entries = list(supplier)
            self.assertEqual(len(entries), 1)
            self.assertEqual(entries[0].GetProp("software_author"), app.SOFTWARE_AUTHOR)
            self.assertEqual(entries[0].GetProp("dataset_doi"), DATASET_DOI)
            self.assertEqual(entries[0].GetProp("paper_doi"), PAPER_DOI)
            self.assertEqual(entries[0].GetProp("model_revision"), MODEL_REVISION)
            self.assertEqual(entries[0].GetNumAtoms(), len(rows[0]["charges"]))
            self.assertNotIn("charges", rows[1])

    def test_resolved_structure_and_exports(self):
        settings = (1, app.STANDARD, "Auto (symmetric)", 40, .65, True, False, False, app.COSMO, False)
        record = SimpleNamespace(smiles="CC(C)NC[C@@H](COC1=CC=CC2=CC=CC=C21)O",
                                 name="Levopropranolol", cid=91536)
        with tempfile.TemporaryDirectory() as tmp:
            with patch.object(app.tempfile, "mkdtemp", return_value=tmp):
                result = app.on_lookup(*settings, record)
            self.assertEqual(result[9], record.smiles)
            self.assertIn(record.name, result[1])
            self.assertIn("@", result[8].report.canonical_smiles)
            paths = [Path(p) for p in result[7]]
            summary = json.loads(next(p for p in paths if p.suffix == ".json").read_text())
            self.assertEqual(summary["pubchem_cid"], record.cid)
            self.assertEqual(summary["compound_name"], record.name)
            self.assertEqual(summary["input_smiles"], record.smiles)
            sdf = next(p for p in paths if p.suffix == ".sdf")
            with Chem.SDMolSupplier(str(sdf), removeHs=False) as supplier:
                mol = next(supplier)
                self.assertEqual(mol.GetProp("pubchem_cid"), str(record.cid))
                q = [atom.GetDoubleProp("CHELPG_charge") for atom in mol.GetAtoms()]
                np.testing.assert_allclose(q, summary["chelpg_charges_e"], atol=1e-7)
            with patch.object(app.tempfile, "mkdtemp", return_value=tmp):
                changed = app.on_predict(DIAZEPAM, *settings, source=result[-1])
            json_path = next(p for p in map(Path, changed[7]) if p.suffix == ".json")
            self.assertNotIn("pubchem_cid", json.loads(json_path.read_text()))

    def test_lookup_preview_has_no_predictions(self):
        settings = (1, app.STANDARD, "Auto (symmetric)", 40, .65, True, False, False, app.COSMO, False)
        for smiles, name, geometry in [(ASPIRIN, "Aspirin", True), ("[Na+].[Cl-]", "Salt", False)]:
            record = SimpleNamespace(smiles=smiles, name=name, cid=None)
            result = app.on_lookup(*settings, record)
            preview = json.loads(result[2])
            self.assertTrue(preview["preview"])
            self.assertEqual(preview["name"], name)
            self.assertIn("<svg", preview["svg"])
            self.assertEqual("geometry" in preview, geometry)
            self.assertNotIn("charges", preview)
            self.assertIsNone(result[7])
            self.assertIsNone(result[8])
            self.assertEqual(result[9], smiles)


if __name__ == "__main__":
    unittest.main()
