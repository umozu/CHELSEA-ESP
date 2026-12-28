"""Create a static browser release. Run from the Python 3.12 app environment."""
import argparse
import gzip
import hashlib
from importlib.metadata import distribution
import json
import sys
from pathlib import Path

import numpy as np
import torch
from skimage.measure import _marching_cubes_lewiner_luts as mc

WEB = Path(__file__).resolve().parent
ROOT = WEB.parent
ASSETS = ROOT / "assets"
sys.path.insert(0, str(ROOT))

from chelpg_esp import DATASET_DOI, MODEL_REVISION, PAPER_DOI, __version__
from chelpg_esp.functional_groups import _PATTERNS, _RINGS
from chelpg_esp.esp import AU_TO_KCAL, BOHR, RADII_SETS
from chelpg_esp.model import load_model
from chelpg_esp.pipeline import EA_TO_DEBYE
from chelpg_esp.viz import BALL_RADIUS, CPK


def check_sources():
    for line in (ASSETS / "SHA256SUMS").read_text().splitlines():
        expected, name = line.split("  ", 1)
        if hashlib.sha256((ASSETS / name).read_bytes()).hexdigest() != expected:
            raise ValueError(f"Asset mismatch for {name}")


def model_bytes():
    """Keep all learned coefficients at float32 precision, in network.h order."""
    model = load_model(str(ASSETS / "schnet_chelpg_best.pt"), torch.device("cpu"))
    net = model.schnet
    arrays = [net.embedding.weight, net.distance_expansion.offset, torch.tensor([net.distance_expansion.coeff])]

    def linear(layer):
        arrays.append(layer.weight.T)
        if layer.bias is not None:
            arrays.append(layer.bias)

    for block in net.interactions:
        linear(block.mlp[0])
        linear(block.mlp[2])
        linear(block.conv.lin1)
        linear(block.conv.lin2)
        linear(block.lin)
    for layer in model.charge_head:
        if isinstance(layer, torch.nn.Linear):
            linear(layer)
    return b"".join(a.detach().numpy().astype("<f4").tobytes() for a in arrays)


def domain_bytes():
    """Store the exact packed fingerprints, populations and radius counts."""
    with np.load(ASSETS / "domain_reference.npz") as ref:
        n = len(ref["train_fps"])
        assert n == 120742 and ref["train_fps"].shape == (n, 256)
        data = [np.array([n, len(ref["env_r1_ids"]), len(ref["env_r2_ids"])], "<u4")]
        for r in (1, 2):
            for suffix in ("ids", "counts"):
                a = ref[f"env_r{r}_{suffix}"]
                assert a.min() >= 0 and a.max() < 2**32
                data.append(a.astype("<u4"))
        assert ref["train_fp_popcount"].max() <= 255
        data.extend([ref["train_fps"], ref["train_fp_popcount"].astype("u1")])
        return b"".join(a.tobytes() for a in data)


def pack(out, engine):
    check_sources()
    out.mkdir(exist_ok=True, parents=True)
    files = {}

    def put(name, data):
        if isinstance(data, str):
            data = data.encode("utf-8")
        files[name] = data

    def text(name):
        return (ROOT / name).read_text(encoding="utf-8").strip()

    blobs = {}

    def blob(name, data):
        digest = hashlib.sha256(data).hexdigest()
        blobs[name] = dict(length=len(data), sha256=digest)
        put(name + ".bin", gzip.compress(data, compresslevel=6, mtime=0))

    blob("engine", (engine / "engine.wasm").read_bytes())
    blob("weights", model_bytes())
    blob("reference", domain_bytes())
    blob("smiles", gzip.decompress((ASSETS / "train_smiles.txt.gz").read_bytes()))
    for name in ("LICENSE", "LICENSE_DrugESP-149k.txt", "THIRD_PARTY_NOTICES.md", "assets/chelsea.svg"):
        put(Path(name).name, (ROOT / name).read_bytes())
    put("RUNTIME-LICENSES.txt", (engine / "RUNTIME-LICENSES.txt").read_bytes() +
        b"\n--- scikit-image 0.26.0, classic marching cubes lookup table ---\n" +
        distribution("scikit-image").read_text("LICENSE.txt").encode("utf-8"))
    put(".nojekyll", b"")
    params = dict(blobs=blobs, stats=json.loads(text("assets/domain_stats.json")),
                  patterns=_PATTERNS, rings=_RINGS, examples=json.loads(text("assets/examples.json")),
                  radii=RADII_SETS, ball=BALL_RADIUS, cpk=CPK, factor=BOHR*AU_TO_KCAL, debye=EA_TO_DEBYE,
                  provenance=dict(software="CHELSEA "+__version__, software_author="Umut Ozuguzel",
                                  model_revision=MODEL_REVISION, paper_doi=PAPER_DOI, dataset_doi=DATASET_DOI))
    prefix = "const spec=" + json.dumps(params, separators=(",", ":")) + ";\n"
    put("engine.js", (engine / "engine.js").read_bytes())
    cases = 'const triangleCases = "' + "".join(mc.CASESCLASSIC[1].split()) + '";\n'
    put("worker.js", prefix + cases + text("web/science.js") + "\n" + text("web/worker.js") + "\n")
    # The original components share one selection model. Adapt their small
    # Gradio mount hooks at build time without eval or a framework dependency.
    views = []
    for target, script in [("gl", "viewer3d"), ("table", "atom_table"),
                           ("map", "charge_map"), ("groups", "functional_groups")]:
        views.append("mount('" + target + "',function(element,props,watch){\n" +
                     text("atom_selection.js") + "\n" + text(script+".js") + "\n});")
    put("app.js", "'use strict';\n" + prefix + text("charge_layout.js") + "\n" + text("web/render.js") + "\n" +
        text("web/exports.js") + "\n" + text("name_search.js") + "\n" +
        "\n".join(views) + "\n" + text("web/app.js") + "\n")
    put("style.css", "\n".join(text(n+".css") for n in ["chelsea", "viewer3d", "atom_table", "web/site"]))
    html = text("web/index.html").replace("<!--3D-->", text("viewer3d.html")).replace(
        "<!--ATOMS-->", text("atom_table.html")).replace("<!--SEARCH-->", text("name_search.html"))
    version = hashlib.sha256(b"".join(files.values()) + html.encode()).hexdigest()[:12]
    put("index.html", html.replace("@BUILD@", version) + "\n")
    unknown = {p.name for p in out.iterdir()} - set(files) - {".git", "SHA256SUMS"}
    if unknown:
        raise ValueError(f"Refusing to package extra files in {out}: {sorted(unknown)}")
    for name, data in files.items():
        path = out / name
        if path.is_symlink():
            raise ValueError(f"Unexpected link in output: {path}")
        if not path.exists() or path.read_bytes() != data:
            path.write_bytes(data)
    manifest = "".join(f"{hashlib.sha256(data).hexdigest()}  {name}\n" for name, data in sorted(files.items()))
    (out / "SHA256SUMS").write_text(manifest, encoding="ascii", newline="\n")
    print(f"Browser build {version} with {len(files)} files + checksums")
    print({n:len(d) for n,d in files.items() if n.endswith(".bin")})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("engine", type=Path, help="Directory produced by build-engine.sh")
    parser.add_argument("output", type=Path, help="An empty directory or previous site build")
    args = parser.parse_args()
    pack(args.output.resolve(), args.engine.resolve())
