# CHELSEA in the browser

The web client runs on the visitor's CPU in a Web Worker. It has no prediction API, analytics, login or server-side storage. All scripts, model weights and reference data are served by the same GitHub Pages site. Direct SMILES and batch files stay on the device. The browser can cache the static assets. Only an explicit name or CID search contacts PubChem.

[Launch CHELSEA](https://umozu.github.io/CHELSEA-ESP/) · [Cite the paper, software and data](../README.md#how-to-cite)

## Name search

[The shared search control](../name_search.js) submits a name or CID to [PubChem PUG REST](https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest-tutorial) only on **Find & view** or Enter. The POST contains one field. The control requests the title, molecular formula and SMILES, retaining stereochemistry where specified. It uses no connectivity-only substitute. The user chooses among multiple records before a prediction runs. SMILES edits cancel pending lookups and remove the linked CID.

The worker passes the resolved SMILES through the same checks as a pasted molecule. When a named structure cannot be predicted, RDKit can draw a 2D preview for up to 160 parsed atoms. A single connected structure with supported preview elements, at most 42 heavy atoms, 64 atoms including H and 96 bonds can also use an illustrative ETKDGv3 conformer. This preview has no predicted electrostatics or charge exports. Search accepts up to 300 characters and the browser engine accepts up to 512 SMILES characters.

## How predictions work

- [chemistry.cpp](chemistry.cpp) uses RDKit 2026.09.1 compiled to WebAssembly. It canonicalizes a SMILES, checks the model's scope, adds hydrogens and generates ETKDGv3 conformers with seed 42. MMFF94 uses 2,000 iterations and the Python wrapper's 100 Å nonbonded threshold. For multiple conformers the display uses the lowest MMFF energy. The same source also generates the 2D coordinates, bond drawings and group thumbnails.
- [network.h](network.h) implements the six SchNet interactions and charge head in float32. The packer reads the verified PyTorch checkpoint and transposes the linear layers for sequential access. No training or quantization occurs. The first 32 neighbors inside 5 Å are retained in atom order for each center. The mean charge is subtracted to enforce neutrality.
- [science.js](science.js) checks the full training reference, computes the Coulomb sum on 200 golden-spiral points per atom after burial filtering and calculates area-weighted statistics. The nearest match uses Morgan radius 2 and 2,048 bits over all 120,742 training structures. Exact ties use the earliest training index. The grid for PLY and statistics uses classic marching cubes. The Python app uses Lewiner marching cubes, so ambiguous cells and area-weighted statistics can differ slightly.
- [build.py](build.py) reuses the Python SMARTS patterns, constants, calibration data and model assets. It also mounts the original [WebGL viewer](../viewer3d.js), [charge map controls](../charge_map.js), [table](../atom_table.js) and [selection logic](../atom_selection.js). The WebGL surface is evaluated analytically at screen resolution.
- [worker.js](worker.js) verifies the uncompressed length and SHA-256 of each asset before prediction. [exports.js](exports.js) creates the files locally. SDF, JSON and the About panel include the paper and dataset DOIs.

## Browser validation

The release checks used the packaged three fixed reference geometries, ten supported example SMILES, four rejected examples, four malformed or empty/oversized inputs, a Bondi-radii repeat and 32 additional structures sampled from the training reference with seed 42. The extra structures test implementation consistency only.

| Comparison with Python CPU | Result |
| --- | --- |
| Three supplied fixed geometries | Passed the 0.0001 e and 0.01 kcal/mol self-test tolerances |
| Same coordinates for 43 predictions, including the Bondi repeat | Maximum absolute differences of 0.00000060 e per atom and 0.00019 kcal/mol for ESP extrema, rounded up |
| Ten supported examples starting from SMILES | Largest per-atom difference below 0.000032 e |
| Domain decisions, similarity scores, atom environment counts and functional groups | Matched across the 43 predictions |
| Rejected inputs | All eight rejected |
| Export round trip | RDKit read the single SDF and all ten batch structures with atom charges and citations |

**Reproducibility.** Seeded 3D embedding and minimization can still yield different geometries across platforms. Four of the 32 additional structures differed by more than 0.0001 e on at least one atom after separate browser and Windows conformer generation. The largest differences across that run were 0.118 e per atom, 2.44 D and 4.07 kcal/mol for a surface extremum, rounded up. Even small rotations can change which discrete surface points are sampled. Retain the JSON with unrounded coordinates and charges for exact comparisons. These are implementation comparisons. See [scientific validation](../docs/validation.md) for the model's agreement with quantum calculations.

## Build

Use a fresh Ubuntu 24.04 x86-64 environment with CMake, curl, Git, Python 3.12 and the standard build tools. The build script downloads upstream source releases into a fresh temporary directory and extracts Ubuntu headers there. It does not install system packages. Emscripten 7.0.5 and RDKit 2026.09.1 are pinned. The second step uses the project's Python environment from [the installation instructions](../README.md#run-locally). Run these commands from the repository root.

```bash
bash web/build-engine.sh ../chelsea-engine
python web/build.py ../chelsea-engine ../chelsea-pages
python web/compare.py ../chelsea-pages --sample 32
python -m http.server 8080 --bind 127.0.0.1 --directory ../chelsea-pages
```

Open [localhost](http://127.0.0.1:8080/) in a modern browser. The static site requires HTTPS or localhost for asset verification, WebAssembly SIMD and exception handling, and gzip decompression streams. WebGL 2 enables the 3D view. The 2D map, table and downloads remain usable without WebGL.

For browser checks, install Node.js 24 and Playwright Core in a test environment. Set `CHROME_PATH` to Chrome, `TEST_OUTPUT` to a separate temporary directory and run `node web/test-browser.cjs ../chelsea-pages`. The test starts an ephemeral local server. Set `CHELSEA_URL` to the deployed URL with its trailing slash to check the public site instead. The tests use only public example structures.

Run `node web/test-search.cjs ../chelsea-pages` for name search, stereochemistry, preview rotation, no matches, service interruptions, multiple records and cancellation. By default it intercepts PubChem requests with local fixtures. Set `CHELSEA_LIVE_NAMES=1` to look up four public examples. This check also works with `CHELSEA_URL` set to the local Gradio server.

Run `node web/test-2d.cjs ../chelsea-pages` to check every predicted example at desktop and phone widths. The test compares the visible charges, atom symbols and indices with the Atoms table and checks for clipped or overlapping labels. It checks the highlight and readout from both ends of each atom–charge pair, including pinned atoms, and exercises keyboard focus, label choices, zoom and molecule replacement. Set `CHELSEA_URL` to run it against GitHub Pages or the local Gradio app.

Run `node web/test-3d.cjs ../chelsea-pages` with the same settings to check **Hide ESP surface**. The test compares each charge with the Atoms table and checks both directions of hover against the projected WebGL atom centers. It exercises rotation, switching views, full selection, hidden charges and pinned atoms on the restored surface. It covers desktop, 390 px and 320 px layouts.

Run `node web/test-rows.cjs ../chelsea-pages` to check **Atoms** on its first visit. The test matches every row to its 2D site, projected 3D atom and displayed charges at desktop and phone widths. It also checks sorting, temporary previews in **Selected only**, keyboard and touch input, charge sums, rotation and restoration of the full views.

The 2D, 3D and table tests check the atom marker on every matching **Functional groups** thumbnail. The table test compares the marker with the rendered SVG and the relative positions of atoms on the 2D map. It checks the two fused rings in propranolol, the three separate hydrogens on a methoxy carbon in trimethoprim, offscreen previews, scroll restoration and selected or partially selected groups.

The [gh-pages branch](https://github.com/umozu/CHELSEA-ESP/tree/gh-pages) contains only the packaged static files and their checksums. Source changes on main need a fresh build and a separate publication of the checked output. Keep runtime licenses and the model and dataset notices with the build.

## Distribution

The packaged `weights.bin` is a gzip-compressed float32 reorganization of the [DrugESP checkpoint](../LICENSE_DrugESP-149k.txt). The browser's `reference.bin`, `smiles.bin` and embedded reference statistics contain the same DrugESP-derived data as the desktop [assets](../assets), repacked for efficient lookup. These data retain the [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) terms. See the [provenance and attribution](../THIRD_PARTY_NOTICES.md) and the [runtime notices](https://umozu.github.io/CHELSEA-ESP/RUNTIME-LICENSES.txt) for the compiled and embedded libraries.
