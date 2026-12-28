# Third-party notices for CHELSEA

CHELPG-based Surface Electrostatics Analyzer

The [MIT license](LICENSE) covers the original CHELSEA code, including its Python, JavaScript, CSS, HTML, tests and notebook. The notices below identify the separate terms and provenance of the included model, reference data and upstream software.

## DrugESP paper

Please cite the primary publication when reporting results from CHELSEA.

Taradutt Pattnaik, S. Pamir Alpay and Umut Ozuguzel (2026).
[A quantum chemical dataset of electrostatic and electronic properties of drug-like molecules](https://doi.org/10.1038/s41597-026-08831-7).
*Scientific Data*, published December 16, 2026. See the [citation guide](README.md#how-to-cite) for BibTeX and the separate software and dataset records.

## DrugESP reference data

Taradutt Pattnaik, Pamir Alpay and Umut Ozuguzel (2026).
[*DrugESP: A Quantum Chemical Dataset of Electrostatic and Electronic Properties of Drug-like Molecules*, version 2.0](https://doi.org/10.5281/zenodo.21709579).
Zenodo, July 30, 2026. The source dataset is licensed under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

CHELSEA uses a subset of the data. We extracted and compressed the 120,742 training SMILES, calculated molecular fingerprints and atom-environment counts, and prepared statistical summaries, validation results and self-test references. These changes are reflected in `assets/train_smiles.txt.gz`, `assets/domain_reference.npz`, `assets/domain_stats.json`, `assets/validation_summary.json` and `assets/selftest_reference.json`. The DrugESP material in those files and the training comparisons in `assets/examples.json` retain the source dataset's CC BY 4.0 terms.

## DrugESP model and methods

The bundled `assets/schnet_chelpg_best.pt` is the unmodified [DrugESP-149k SchNet checkpoint from May 17, 2026](https://github.com/staradutt/DrugESP-149k/blob/b73c53986bb93233c28db603ab814e4d5f0161ed/SchNetHPC/schnet_chelpg_best.pt).
CHELSEA implements the charge model in plain PyTorch and adapts the geometry and electrostatic potential calculations from [DrugESP-149k](https://github.com/staradutt/DrugESP-149k/tree/b73c53986bb93233c28db603ab814e4d5f0161ed).
The [source repository's MIT notice](https://github.com/staradutt/DrugESP-149k/blob/b73c53986bb93233c28db603ab814e4d5f0161ed/LICENSE) is included in [LICENSE_DrugESP-149k.txt](LICENSE_DrugESP-149k.txt). The model directory at that revision contains no separate license for the weights.

The SHA-256 of the bundled checkpoint is `8fa6cf18235b563363e21507e37953663444c255655cf133eebfd8036943fb0f`.

## PubChem name search

Optional name and CID searches use [PubChem](https://pubchem.ncbi.nlm.nih.gov/) at the U.S. National Library of Medicine, National Center for Biotechnology Information, through [PUG REST](https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest-tutorial). The linked PubChem record identifies the source of each retrieved compound title, formula and SMILES. Test fixtures reference CIDs [3958](https://pubchem.ncbi.nlm.nih.gov/compound/3958), [2519](https://pubchem.ncbi.nlm.nih.gov/compound/2519), [5234](https://pubchem.ncbi.nlm.nih.gov/compound/5234) and [91536](https://pubchem.ncbi.nlm.nih.gov/compound/91536). CHELSEA generates the displayed geometries and charge predictions.

## Related software and benchmark

The molecular sets and split assignments in DrugESP originate from the [MOSES benchmark](https://github.com/molecularsets/moses), drawn from ZINC Clean Leads.
The model follows the [PyTorch Geometric SchNet architecture](https://github.com/pyg-team/pytorch_geometric/blob/master/torch_geometric/nn/models/schnet.py).

CHELSEA uses [RDKit](https://www.rdkit.org/) for chemistry and depictions, [PyTorch](https://pytorch.org/) for inference, [scikit-image](https://scikit-image.org/) for the mesh, [NumPy](https://numpy.org/), [SciPy](https://scipy.org/) and [pandas](https://pandas.pydata.org/) for analysis, and [Gradio](https://www.gradio.app/) and [Plotly](https://plotly.com/python/) for the interface. Dependencies installed separately retain their own licenses.

The following MIT software notices apply to the respective upstream projects.

- [DrugESP-149k](https://github.com/staradutt/DrugESP-149k/blob/b73c53986bb93233c28db603ab814e4d5f0161ed/LICENSE) — Copyright (c) 2026 Taradutt Pattnaik
- [MOSES](https://github.com/molecularsets/moses/blob/master/LICENSE) — Copyright 2018 Insilico Medicine, Inc
- [PyTorch Geometric](https://github.com/pyg-team/pytorch_geometric/blob/master/LICENSE) — Copyright (c) 2023 PyG Team <team@pyg.org>

### MIT license

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
