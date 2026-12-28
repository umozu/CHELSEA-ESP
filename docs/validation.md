# CHELSEA methods and validation

[Back to the README](../README.md) · [Machine-readable results](../assets/validation_summary.json) · [Asset hashes](../assets/SHA256SUMS)

For the underlying quantum chemical data and computational workflow, see Pattnaik, Alpay and Ozuguzel, [*A quantum chemical dataset of electrostatic and electronic properties of drug-like molecules*](https://doi.org/10.1038/s41597-026-08831-7), *Scientific Data* (2026). Please [cite the paper, software and dataset](../README.md#how-to-cite) when reporting results.

## From SMILES to a surface

1. RDKit checks the SMILES and compares a Morgan radius-2 fingerprint with the training structures. It also counts local atom environments. The **In domain**, **Borderline** and **Out of domain** labels summarize similarity to the reference set. These labels cannot guarantee the accuracy of a new prediction.
2. RDKit ETKDGv3 generates conformers using seed 42. MMFF94 minimizes them for up to 2,000 iterations. If several conformers are requested, CHELSEA displays the one with the lowest MMFF energy and adds the charge mean and standard deviation to the atom table.
3. The [DrugESP SchNet checkpoint](https://github.com/staradutt/DrugESP-149k/blob/b73c53986bb93233c28db603ab814e4d5f0161ed/SchNetHPC/schnet_chelpg_best.pt) predicts atomic charges in units of elementary charge. The target is gas-phase B3LYP/6-31G\* CHELPG. The neutral model shifts the atomic predictions to sum to zero. A near-zero total alone says little about the accuracy of individual charges.
4. CHELSEA sums point-charge contributions to the potential. The default surface is the union of COSMO-radius spheres. The reported extrema use 200 golden-spiral points per atom, discarding points inside other spheres. The WebGL 2 viewer evaluates the potential on the nearest visible surface. The mesh setting controls the marching-cubes mesh used for area statistics and PLY export.
5. The dipole vector is the sum of each atomic position multiplied by its charge. The arrow points from negative to positive, with the magnitude reported in debye. The displayed length scales to the molecule.

## Reading the numbers

- **Potential and charge are different quantities.** A surface color describes the combined potential of all atoms at a point. The 2D atom colors show individual charges. Negative values are red and positive values are blue. Use the fixed scale for comparisons between molecules.
- **Buried atoms** influence the external potential less directly. Several charge assignments can fit the same potential. See the [CHELPG method discussion from LMU Munich](https://www.cup.uni-muenchen.de/ch/compchem/pop/chelpg.html). Point charges also have limited ability to represent directional features such as lone pairs.
- **Group sums** include the highlighted atoms and attached hydrogens. A shared atom contributes once. The SMARTS rules describe common groups, and aromatic rings appear separately. A different tautomer can produce different matches.
- **Domain thresholds** use the original test-set distribution. A nearest-neighbor Tanimoto below 0.40 or an unseen radius-1 environment leads to **Out of domain**. A value below 0.46, an unseen radius-2 environment or a descriptor outside the training range can lead to **Borderline**. The hard size and composition limits are applied first. See [domain statistics](../assets/domain_stats.json).

## Reference splits

[DrugESP v2.0](https://doi.org/10.5281/zenodo.21709579) supplies the structures, DFT reference values and the original MOSES assignments. The [upstream split code](https://github.com/staradutt/DrugESP-149k/blob/b73c53986bb93233c28db603ab814e4d5f0161ed/SchNetHPC/test_train_split.py) sorts the 134,157 MOSES training structures by molecular ID and reserves 10% (rounded down) with NumPy seed 42. All 120,742 remaining training SMILES match the bundled file in order.

| Subset | DrugESP structures | Structures with ORCA ESP grids |
| --- | ---: | ---: |
| Training | 120,742 | 405 |
| Validation | 13,415 | 39 |
| Held-out test | 14,917 | 56 |
| Total | 149,074 | 500 |

The software uses the checkpoint from May 17, 2026, with Git revision `b73c53986bb93233c28db603ab814e4d5f0161ed`. A [later upstream change](https://github.com/staradutt/DrugESP-149k/commit/f31c05baafac6880fa2c9faf4202f94a9ae693c7) replaced the weights at the same path. Use the bundled checkpoint when reproducing these results.

## Results and limitations

| Comparison | Evaluation set | Result |
| --- | --- | --- |
| Atomic charges vs. DFT CHELPG | 14,917 held-out molecules, 596,380 atoms, original coordinates | MAE 0.0127 e, RMSE 0.0279 e, Pearson r 0.9960 |
| Surface ESP vs. ESP of DFT CHELPG charges | 2,000 held-out molecules | Mean per-molecule MAE 0.93 kcal/mol |
| Surface extrema vs. DFT CHELPG extrema | Same 2,000 molecules | Minimum MAE 0.79 and maximum MAE 1.09 kcal/mol |
| Predicted-charge ESP vs. ORCA grid | 56 held-out molecules, 119,233 points | MAE 2.51 kcal/mol, squared Pearson r 0.967 |
| Predicted-charge ESP vs. ORCA grid | All 500 molecules, 1,082,134 points across splits | MAE 2.48 kcal/mol, squared Pearson r 0.966 |
| DFT CHELPG ESP vs. ORCA grid | Same 500 molecules | MAE 2.33 kcal/mol, squared Pearson r 0.971 |

The grid comparison uses the nearest ORCA grid point to each sampled surface point. The two ESP comparisons answer different questions. The first measures the effect of substituting the predicted charges for reference point charges. The grid comparison also includes the limitations of fitting a quantum potential using atom-centered point charges.

On the separate 1,247-molecule DrugESP FDA reference set, the app rejected 887 molecules. For the accepted molecules, mean per-molecule charge MAE was 0.0144 e for 31 in-domain structures, 0.0281 e for 94 borderline structures and 0.0314 e for 235 out-of-domain structures. The small in-domain sample limits generalization.

The saved 300-molecule conformer comparison records an MAE of 0.0134 e on the supplied geometries and 0.0210 e on regenerated geometries against the original references. A SMILES string alone does not specify a unique conformer. This comparison includes the effects of changing geometry.

## Reproduce the checks

Run from the repository root after following the [installation instructions](../README.md#run-locally).

```bash
python selftest.py
python -m unittest discover -s validation -v
python deploy_to_hf.py --dry-run
```

The self-test checks reference charges, extrema, fingerprint compatibility, a complete diazepam prediction and rejection of aspirin by the size filter. If CUDA is available it also checks agreement against CPU inference. The unit tests cover functional groups, data integrity, citations and exported results. The deployment preview runs locally and needs no token.

For a separate browser-independent selection test, run `node validation/check_atom_table.cjs` with Node.js. It uses a simulated table and clipboard.

The following optional command downloads about 1 GB of public data from Zenodo, verifies each file and uses the available CPU or CUDA device.

```bash
python validation/reproduce_validation.py --data data
```

It checks the split and ordered training list, test charges, surface extrema, sampled surface potentials, ORCA grids and the FDA reference set. The separate conformer comparison and historical timing measurements in the saved JSON are outside this script. Downloaded files stay in the ignored `data/` directory.
