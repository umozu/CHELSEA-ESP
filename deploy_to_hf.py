"""Preview a CHELSEA manifest or explicitly deploy to Hugging Face Spaces.

    python deploy_to_hf.py --dry-run
    python deploy_to_hf.py --repo OWNER/CHELSEA-ESP --private

Set HF_TOKEN in the environment for deployment only. Omit --hardware to
leave hardware selection to the Space. Dedicated GPUs may incur charges.
"""
from __future__ import annotations

import argparse
import os
from pathlib import Path

from huggingface_hub import HfApi

HERE = Path(__file__).resolve().parent
# Exact, reviewed paths keep local environments, secrets and validation data out of a Space.
FILES = """
README.md LICENSE LICENSE_DrugESP-149k.txt THIRD_PARTY_NOTICES.md CITATION.cff
requirements.txt requirements-colab.txt app.py selftest.py deploy_to_hf.py
atom_selection.js atom_table.css atom_table.html atom_table.js charge_layout.js charge_map.js
chelsea.css functional_groups.js name_search.js name_search.html viewer3d.css viewer3d.html viewer3d.js
chelpg_esp/__init__.py chelpg_esp/charge_map.py chelpg_esp/domain.py chelpg_esp/esp.py
chelpg_esp/exports.py chelpg_esp/functional_groups.py chelpg_esp/geometry.py
chelpg_esp/model.py chelpg_esp/pipeline.py chelpg_esp/viz.py
assets/chelsea.svg assets/domain_reference.npz assets/domain_stats.json assets/examples.json
assets/schnet_chelpg_best.pt assets/selftest_reference.json assets/train_smiles.txt.gz
assets/validation_summary.json assets/SHA256SUMS
docs/surface.png docs/charges.png docs/atoms.png docs/batch.png docs/validation.md
notebooks/CHELSEA_ESP_Colab.ipynb validation/reproduce_validation.py
validation/test_functional_groups.py validation/check_atom_table.cjs validation/test_release.py
""".split()


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--repo", help="OWNER/CHELSEA-ESP")
    ap.add_argument("--dry-run", action="store_true", help="Check and list files locally without contacting the Hub")
    ap.add_argument("--hardware", default=None, help="e.g. t4-small, l4x1, a10g-small (paid); omit for CPU / ZeroGPU")
    ap.add_argument("--private", action="store_true")
    args = ap.parse_args()
    for path in FILES:
        src = HERE / path
        if not src.is_file() or src.resolve() != src:
            raise SystemExit(f"Missing or linked release file: {path}")
    if args.dry_run:
        print("\n".join(sorted(FILES)))
        print(f"Verified {len(FILES)} CHELSEA files. No upload.")
        return
    if not args.repo:
        ap.error("--repo is required for deployment")
    token = os.environ.get("HF_TOKEN")
    if not token:
        raise SystemExit("Set HF_TOKEN to a Hugging Face token with write access.")
    api = HfApi(token=token)
    api.create_repo(args.repo, repo_type="space", space_sdk="gradio", private=args.private, exist_ok=True)
    api.upload_folder(folder_path=str(HERE), repo_id=args.repo, repo_type="space", allow_patterns=FILES,
                      commit_message="Deploy CHELSEA-ESP")
    if args.hardware:
        api.request_space_hardware(args.repo, hardware=args.hardware)
    print(f"Space: https://huggingface.co/spaces/{args.repo}")


if __name__ == "__main__":
    main()
