---
title: CHELSEA-ESP
colorFrom: yellow
colorTo: green
sdk: gradio
sdk_version: "6.30.0"
python_version: "3.12"
app_file: app.py
pinned: false
license: mit
short_description: Explore CHELPG charges and ESP by molecule name or SMILES
---

# CHELSEA

**CHELPG-based Surface Electrostatics Analyzer**

## [Open CHELSEA in your browser ↗](https://umozu.github.io/CHELSEA-ESP/)

No installation or sign-in is required. Type **lorazepam** in **Molecule name** and press **Enter** or click **Find & view**. CHELSEA fills in the SMILES and opens the molecule. You can also paste a SMILES and click **Predict charges & ESP**, or choose **Batch** to process a list.

The first visit loads about 16 MB of software, model weights and reference data. Predictions run on your device. Name searches send the submitted name or CID to [PubChem](https://pubchem.ncbi.nlm.nih.gov/). For private structures, use the SMILES or Batch input. Both stay in your browser on the public site.

By [Umut Ozuguzel](https://github.com/umozu) · [How to cite](#how-to-cite)

Pick atoms or functional groups to explore the electrostatic potential (ESP) and sum the predicted CHELPG charges. The 2D drawing, 3D surface and atom table share one selection.

![CHELSEA displaying diazepam's electrostatic potential surface and a 3.02 D dipole arrow](docs/surface.png)

Use a current browser with WebGL 2 for the 3D surface. The [browser version](https://github.com/umozu/CHELSEA-ESP/tree/main/web) uses the same trained weights as the Python app. Conformer generation can vary across platforms. Save the JSON to preserve the exact coordinates and charges used for a result.

## Run locally

Download and extract the repository ZIP. Open a terminal in the directory that contains `app.py`. CHELSEA includes the trained model and reference data. The self-test and standard predictions work offline after installation.

Create a **Python 3.12** environment and activate it.

**Windows PowerShell**

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**Linux or macOS**

```bash
python3.12 -m venv .venv
source .venv/bin/activate
```

Then run the following commands in the activated environment.

```bash
python -m pip install -r requirements.txt
python selftest.py
python app.py
```

Open [http://127.0.0.1:7860](http://127.0.0.1:7860) in a browser with WebGL 2. Stop the server with **Ctrl+C**. If the port is busy, use `python app.py --port 7862`.

The app runs on CPU and uses CUDA when available. For NVIDIA acceleration, install a compatible [PyTorch](https://pytorch.org/get-started/locally/) CUDA build of the version in [requirements.txt](requirements.txt) before installing the remaining requirements. Use `python app.py --cpu` to force CPU inference. The browser renders the surface independently of the inference device.

## Find a molecule

Enter a common name, chemical name or PubChem identifier such as `CID 3958`. When several records match, choose one from the list. Use the linked **PubChem CID** to check the compound, stereochemistry and salt form. The SMILES remains editable. Changing it clears the PubChem association.

CHELSEA automatically predicts charges and ESP for supported structures. Try **caffeine** to see how the app handles a molecule outside the [model limits](#scope-and-accuracy). You get a rotatable 3D structure and a 2D drawing without predicted charges. Salts, larger molecules and structures without a suitable 3D conformer use a 2D preview when possible. CHELSEA preserves the retrieved chemical form.

Name search needs an internet connection. If PubChem is unavailable, an exact match to a built-in example still works. A successful PubChem lookup adds `pubchem_cid` to the single-molecule SDF and JSON.

## Try diazepam

The first example is ready to predict. You can also paste this SMILES and click **Predict charges & ESP**.

```text
CN1C2=CC=C(Cl)C=C2C(=NCC1=O)C1=CC=CC=C1
```

1. In **3D surface**, drag to rotate, scroll to zoom and double-click to reset. Red indicates negative ESP and blue indicates positive ESP. Click **Hide ESP surface** to see CHELPG charges beside the element symbols. **Show ESP surface** removes the automatic labels and keeps your pinned charges.
2. In **Functional groups**, hover over **Imine** to preview the matching atoms in teal. Click the card to pin them in gold. In the example shown below, N5 and C6 sum to **−0.1892 e**.
3. Switch to **2D charges** or **Atoms**. Select another atom to add its charge or click it again to remove it. The sum uses unrounded charges and counts overlapping groups once.
4. Use **Select all** to check the molecular total, then exclude individual atoms. **Clear all** clears the selection in all three views.

| 2D charges | Atoms |
| --- | --- |
| ![The imine N5 and C6 with pinned charges](docs/charges.png) | ![A highlighted atom and its CHELPG charge in both structures above the selected imine rows](docs/atoms.png) |

In **Atoms**, hover over a row to see the atom and its CHELPG charge in both drawings. Hover over either drawing to bring the matching row into view. Move away to return to your place in the table. You can rotate the 3D model or click an atom in either drawing to pin it.

Hover over an atom, charge or table row to see a **teal ring** around that atom in every matching **Functional groups** thumbnail. The gold region shows the whole group, including its hydrogens. Try moving between N5 and C6 in diazepam, or hover over C13 in propranolol to locate it in both benzene rings. Compact previews show matches when the thumbnails are offscreen. Hovering leaves your selection and charge sum unchanged.

**2D charges** opens with each predicted charge beside its atom. In both **2D** and **3D**, hover over an atom or its charge to highlight the pair and the line between them in teal. Gold marks your selections. The 3D PNG includes your pins and omits the temporary hover highlight.

In **2D charges** and **3D surface**, open the **Atom labels** menu to choose **Atom numbers** (zero-based indices from the **Atoms** table), **Atom type** (element symbols) or **No label** (plain atoms). Your choice applies to both views and stays in effect for new molecules until you click **Clear all**. Charges have their own control. **Hide all charges** leaves the values available on hover or tap.

Hover over an atom to read its element, index and charge. Use **See nearest training molecule** to compare the query with its closest training structure.

## Batch predictions and exports

Open **Batch** and choose **Load examples**, or supply one SMILES per line followed by an optional name. CSV and TSV files can have a `smiles` column and an optional `name` or `id` column. The default limit is 500 entries per run, configurable with `CHELPG_BATCH_LIMIT`.

```csv
smiles,name
CN1C2=CC=C(Cl)C=C2C(=NCC1=O)C1=CC=CC=C1,Diazepam
COC1=CC(CC2=CN=C(N)N=C2N)=CC(OC)=C1OC,Trimethoprim
```

Select **Run batch**, then click a result to open its [molecular views](docs/batch.png). The CSV records every processed input and any rejection reason. The SDF contains successful predictions with per-atom `CHELPG_charge` values. If every input is rejected, only the CSV is produced.

**Downloads** provides SDF, PQR, XYZ, atom and surface CSVs, a PLY mesh and a JSON summary for the active molecule. The 3D toolbar also exports a PNG. Atom indices in the app and CSV start at 0. PQR serials start at 1.

## Scope and accuracy

CHELSEA uses the [DrugESP-149k SchNet checkpoint](https://github.com/staradutt/DrugESP-149k/blob/b73c53986bb93233c28db603ab814e4d5f0161ed/SchNetHPC/schnet_chelpg_best.pt) to estimate gas-phase B3LYP/6-31G\* CHELPG charges on RDKit conformers. The ESP is a Coulomb sum over the predicted charges.

- **Supported molecules** are single, neutral, closed-shell structures with no formally charged atoms. The allowed molecular mass is 250–350 Da, with 13–26 heavy atoms, 15–61 atoms including hydrogen and at least one heteroatom. Supported elements are H, C, N, O, F, S and Cl.
- **Buried atoms need extra caution.** The external potential usually constrains surface-atom charges more tightly. Individual interior charges can remain uncertain even when the surface potential is accurate.
- **Geometry matters.** The recorded charge mean absolute error was 0.0127 e on 14,917 held-out dataset geometries. A separate 300-molecule check starting from SMILES gave 0.0210 e against the original conformers' reference charges.

See [methods, validation and limitations](docs/validation.md) for the testing conditions, results and reproduction commands. To check the packaged files and exports, run `python -m unittest discover -s validation -v`.

## Other ways to run CHELSEA

- **Colab** — Open [the notebook](notebooks/CHELSEA_ESP_Colab.ipynb) in Google Colab and upload the ZIP. Sharing is opt-in. Use the local app for confidential structures.
- **Hugging Face Spaces** — Run `python deploy_to_hf.py --dry-run` for a local file check. To intentionally create or update a Space, supply a write token through `HF_TOKEN` and run `python deploy_to_hf.py --repo OWNER/CHELSEA-ESP --private`. Replace `OWNER` with your account or organization. Verify the visibility of any existing Space before deploying.

## How to cite

When publishing results from CHELSEA, please cite the **main DrugESP paper**, the software and the dataset.

1. **Main paper** — Taradutt Pattnaik, S. Pamir Alpay and Umut Ozuguzel (2026). A quantum chemical dataset of electrostatic and electronic properties of drug-like molecules. *Scientific Data*. [doi:10.1038/s41597-026-08831-7](https://doi.org/10.1038/s41597-026-08831-7)
2. **Software** — Umut Ozuguzel (2026). [*CHELSEA: CHELPG-based Surface Electrostatics Analyzer*](https://github.com/umozu/CHELSEA-ESP), version 0.1.0.
3. **Dataset** — Taradutt Pattnaik, Pamir Alpay and Umut Ozuguzel (2026). *DrugESP: A Quantum Chemical Dataset of Electrostatic and Electronic Properties of Drug-like Molecules*, v2.0. Zenodo. [doi:10.5281/zenodo.21709579](https://doi.org/10.5281/zenodo.21709579)

GitHub’s **Cite this repository** action uses the paper as the preferred citation in [CITATION.cff](CITATION.cff).

<details>
<summary>BibTeX for the main paper</summary>

```bibtex
@article{Pattnaik2026DrugESP,
  author  = {Pattnaik, Taradutt and Alpay, S. Pamir and Ozuguzel, Umut},
  title   = {A quantum chemical dataset of electrostatic and electronic properties of drug-like molecules},
  journal = {Scientific Data},
  year    = {2026},
  month   = dec,
  doi     = {10.1038/s41597-026-08831-7},
  url     = {https://doi.org/10.1038/s41597-026-08831-7}
}
```

</details>

## Licenses

| Material | License and attribution |
| --- | --- |
| CHELSEA source, interface, tests and notebook | [MIT](LICENSE), © 2026 Umut Ozuguzel |
| DrugESP model and protocols | [Pinned upstream revision](https://github.com/staradutt/DrugESP-149k/tree/b73c53986bb93233c28db603ab814e4d5f0161ed) with its [MIT notice](LICENSE_DrugESP-149k.txt) |
| DrugESP data used in the reference files | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with the modifications described in [third-party notices](THIRD_PARTY_NOTICES.md) |

[Third-party notices](THIRD_PARTY_NOTICES.md) also credit the MOSES benchmark, PyTorch Geometric and the scientific computing libraries. The [browser runtime licenses](https://umozu.github.io/CHELSEA-ESP/RUNTIME-LICENSES.txt) accompany the online version.
