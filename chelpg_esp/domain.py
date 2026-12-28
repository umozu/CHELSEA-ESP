"""Applicability-domain checks against the DrugESP-149k training set.

Hard rules (prediction refused): the selection criteria of the training data
(moses_pipeline.py + MOSES itself) and the size range actually present in it.
Soft checks (prediction shown with a warning): how close the molecule is to the
training molecules (Morgan radius-2, 2048-bit Tanimoto) and whether every atom's
local chemical environment (radius-1 / radius-2 Morgan environment including
explicit H) occurs in the training set.

Reference data are built once from the training split by `build_reference` and
stored in assets/ (domain_reference.npz, domain_stats.json, train_smiles.txt.gz).
"""
from __future__ import annotations

import gzip
import json
import os
from dataclasses import dataclass, field
from typing import Dict, List, Optional

import numpy as np
from rdkit import Chem
from rdkit.Chem import Crippen, Descriptors, rdMolDescriptors
from rdkit.Chem import rdFingerprintGenerator as rfg

ALLOWED_ELEMENTS = ("H", "C", "N", "O", "F", "S", "Cl")
FP_RADIUS, FP_SIZE = 2, 2048

_FP_GEN = rfg.GetMorganGenerator(radius=FP_RADIUS, fpSize=FP_SIZE)
_ENV_GEN = rfg.GetMorganGenerator(radius=2, includeRedundantEnvironments=True)


def similarity_fp(mol: Chem.Mol) -> np.ndarray:
    """Packed 2048-bit Morgan radius-2 fingerprint of the heavy-atom graph."""
    return np.packbits(_FP_GEN.GetFingerprintAsNumPy(Chem.RemoveHs(mol)).astype(np.uint8))


def atom_environments(mol_h: Chem.Mol) -> np.ndarray:
    """(N_atoms, 3) uint64 Morgan environment ids (radius 0, 1, 2) for a molecule with explicit H."""
    ao = rfg.AdditionalOutput()
    ao.AllocateAtomToBits()
    _ENV_GEN.GetSparseCountFingerprint(mol_h, additionalOutput=ao)
    a2b = ao.GetAtomToBits()
    out = np.zeros((mol_h.GetNumAtoms(), 3), dtype=np.uint64)
    for i, bits in enumerate(a2b):
        out[i, :len(bits[:3])] = bits[:3]
    return out


def descriptors(mol: Chem.Mol) -> Dict[str, float]:
    ri = mol.GetRingInfo()
    ring_sizes = [len(r) for r in ri.AtomRings()]
    return {
        "mw": Descriptors.MolWt(mol),
        "n_heavy": mol.GetNumHeavyAtoms(),
        "n_atoms_with_H": Chem.AddHs(mol).GetNumAtoms(),
        "rotatable_bonds": rdMolDescriptors.CalcNumRotatableBonds(mol),
        "rings": rdMolDescriptors.CalcNumRings(mol),
        "aromatic_rings": rdMolDescriptors.CalcNumAromaticRings(mol),
        "max_ring_size": max(ring_sizes) if ring_sizes else 0,
        "hbd": rdMolDescriptors.CalcNumHBD(mol),
        "hba": rdMolDescriptors.CalcNumHBA(mol),
        "logp_crippen": Crippen.MolLogP(mol),
        "tpsa": rdMolDescriptors.CalcTPSA(mol),
        "fraction_csp3": rdMolDescriptors.CalcFractionCSP3(mol),
        "stereocenters": len(Chem.FindMolChiralCenters(mol, includeUnassigned=True, useLegacyImplementation=False)),
    }


def popcount_rows(a: np.ndarray) -> np.ndarray:
    if hasattr(np, "bitwise_count"):
        return np.bitwise_count(a).sum(axis=1, dtype=np.int64)
    lut = np.array([bin(i).count("1") for i in range(256)], dtype=np.int64)
    return lut[a].sum(axis=1)


@dataclass
class DomainReport:
    smiles_in: str
    canonical_smiles: Optional[str] = None
    errors: List[str] = field(default_factory=list)      # hard failures -> no prediction
    warnings: List[str] = field(default_factory=list)    # prediction shown, flagged
    info: List[str] = field(default_factory=list)
    descriptors: Dict[str, float] = field(default_factory=dict)
    max_similarity: Optional[float] = None
    neighbours: List[dict] = field(default_factory=list)
    atom_env_counts: Optional[np.ndarray] = None         # (N_atoms, 2): training counts of r1, r2 environments
    level: str = "unknown"                                # in-domain | borderline | out-of-domain | rejected

    @property
    def ok(self) -> bool:
        return not self.errors


class DomainChecker:
    def __init__(self, asset_dir: str):
        with open(os.path.join(asset_dir, "domain_stats.json")) as f:
            self.stats = json.load(f)
        ref = np.load(os.path.join(asset_dir, "domain_reference.npz"))
        self.fps = ref["train_fps"]                       # (N, 256) uint8
        self.fps64 = self.fps.view(np.uint64)             # (N, 32)
        self.fp_pop = ref["train_fp_popcount"].astype(np.int64)
        self.env_ids = {1: ref["env_r1_ids"], 2: ref["env_r2_ids"]}
        self.env_counts = {1: ref["env_r1_counts"], 2: ref["env_r2_counts"]}
        path = os.path.join(asset_dir, "train_smiles.txt.gz")
        with gzip.open(path, "rt") as f:
            self.train_smiles = f.read().split("\n")
        self.limits = self.stats["hard_limits"]
        self.thresholds = self.stats["soft_thresholds"]
        self.selfcheck_message = self.selfcheck()

    def selfcheck(self) -> str:
        """Compare fingerprints/environment ids of reference molecules with the values stored at build time."""
        ref = self.stats.get("rdkit_selfcheck")
        if not ref:
            return ""
        bad = []
        for item in ref["molecules"]:
            mol = Chem.MolFromSmiles(item["smiles"])
            fp = similarity_fp(mol)
            env = atom_environments(Chem.AddHs(mol))
            if fp.tobytes().hex() != item["fp_hex"] or [int(x) for x in env[:, 2]] != item["env_r2"]:
                bad.append(item["smiles"])
        if bad:
            import rdkit
            return (f"RDKit {rdkit.__version__} gives different Morgan fingerprints/environments than the RDKit "
                    f"{ref['rdkit_version']} used to build the training reference; similarity and environment checks "
                    f"may be unreliable. Install rdkit=={ref['rdkit_version']}.")
        return ""

    @staticmethod
    def make_selfcheck(smiles_list) -> dict:
        import rdkit
        out = []
        for s in smiles_list:
            mol = Chem.MolFromSmiles(s)
            out.append({"smiles": s, "fp_hex": similarity_fp(mol).tobytes().hex(),
                        "env_r2": [int(x) for x in atom_environments(Chem.AddHs(mol))[:, 2]]})
        return {"rdkit_version": rdkit.__version__, "molecules": out}

    def _env_count(self, radius: int, ids: np.ndarray) -> np.ndarray:
        ref = self.env_ids[radius]
        pos = np.searchsorted(ref, ids)
        pos = np.clip(pos, 0, len(ref) - 1)
        hit = ref[pos] == ids
        return np.where(hit, self.env_counts[radius][pos], 0)

    def nearest(self, fp_packed: np.ndarray, k: int = 3):
        q = fp_packed.view(np.uint64)
        inter = popcount_rows(self.fps64 & q[None, :])
        qpop = int(popcount_rows(q[None, :])[0])
        sim = inter / np.maximum(self.fp_pop + qpop - inter, 1)
        top = np.argsort(-sim)[:k]
        return float(sim[top[0]]), [{"smiles": self.train_smiles[i], "tanimoto": float(sim[i])} for i in top]

    def check(self, smiles: str) -> DomainReport:
        L, T = self.limits, self.thresholds
        rep = DomainReport(smiles_in=smiles)
        s = (smiles or "").strip()
        if not s:
            rep.errors.append("Empty input.")
            rep.level = "rejected"
            return rep
        mol = Chem.MolFromSmiles(s)
        if mol is None:
            rep.errors.append("RDKit could not parse this SMILES.")
            rep.level = "rejected"
            return rep
        mol = Chem.MolFromSmiles(Chem.MolToSmiles(mol))
        rep.canonical_smiles = Chem.MolToSmiles(mol)
        frags = Chem.GetMolFrags(mol, asMols=True)
        if len(frags) > 1:
            biggest = max(frags, key=lambda m: m.GetNumHeavyAtoms())
            rep.errors.append(f"{len(frags)} disconnected fragments (salt or mixture). The training set has single "
                              f"molecules only; the largest fragment is {Chem.MolToSmiles(biggest)}.")
        elems = sorted({a.GetSymbol() for a in mol.GetAtoms()} | {"H"})
        bad = [e for e in elems if e not in ALLOWED_ELEMENTS]
        if bad:
            rep.errors.append(f"Element(s) {', '.join(bad)} not in the training set (allowed: {', '.join(ALLOWED_ELEMENTS)}).")
        charged = [f"{a.GetSymbol()}{a.GetIdx()}({a.GetFormalCharge():+d})" for a in mol.GetAtoms() if a.GetFormalCharge() != 0]
        if charged:
            rep.errors.append("Formally charged atoms (" + ", ".join(charged[:6]) + ("..." if len(charged) > 6 else "") +
                              "). The training set has no charged atoms at all (no ions, zwitterions, nitro or N-oxide "
                              "groups); the model is trained for neutral, uncharged structures only.")
        rad = [a.GetIdx() for a in mol.GetAtoms() if a.GetNumRadicalElectrons() > 0]
        if rad:
            rep.errors.append(f"Radical centre(s) at atom(s) {rad}; the training set is closed-shell.")
        if any(a.GetIsotope() for a in mol.GetAtoms()):
            rep.warnings.append("Isotope labels present; they are ignored by the model but change the molecular weight.")
        d = descriptors(mol)
        rep.descriptors = d
        if not (L["mw_min"] <= d["mw"] <= L["mw_max"]):
            rep.errors.append(f"Molecular weight {d['mw']:.1f} Da is outside the training range "
                              f"{L['mw_min']:.0f}-{L['mw_max']:.0f} Da.")
        if not (L["heavy_min"] <= d["n_heavy"] <= L["heavy_max"]):
            rep.errors.append(f"{d['n_heavy']} heavy atoms; the training set has {L['heavy_min']}-{L['heavy_max']}.")
        if not (L["atoms_min"] <= d["n_atoms_with_H"] <= L["atoms_max"]):
            rep.errors.append(f"{d['n_atoms_with_H']} atoms including H; the training set has "
                              f"{L['atoms_min']}-{L['atoms_max']}.")
        if not any(a.GetSymbol() not in ("C", "H") for a in mol.GetAtoms()):
            rep.errors.append("Pure hydrocarbon; molecules without heteroatoms were excluded from the training set.")
        if rep.errors:
            rep.level = "rejected"
            return rep
        if self.selfcheck_message:
            rep.warnings.append(self.selfcheck_message)
        # descriptor ranges seen in training (soft)
        for key, lab in (("rotatable_bonds", "rotatable bonds"), ("max_ring_size", "largest ring size"),
                         ("rings", "ring count"), ("stereocenters", "stereocentres"), ("logp_crippen", "Crippen logP"),
                         ("tpsa", "TPSA")):
            lo, hi = self.stats["descriptor_range_train"][key]
            if d[key] < lo or d[key] > hi:
                rep.warnings.append(f"{lab} = {d[key]:.4g} is outside the training range [{lo:.4g}, {hi:.4g}].")
        # similarity
        sim, nbrs = self.nearest(similarity_fp(mol), k=3)
        rep.max_similarity, rep.neighbours = sim, nbrs
        # atom environments
        molh = Chem.AddHs(mol)
        env = atom_environments(molh)
        c1 = self._env_count(1, env[:, 1])
        c2 = self._env_count(2, env[:, 2])
        rep.atom_env_counts = np.stack([c1, c2], axis=1)
        n_new1 = int((c1 == 0).sum())
        n_new2 = int((c2 == 0).sum())
        n_rare2 = int(((c2 > 0) & (c2 < T["rare_env_count"])).sum())
        if n_new1:
            atoms = [f"{molh.GetAtomWithIdx(int(i)).GetSymbol()}{int(i)}" for i in np.where(c1 == 0)[0][:8]]
            rep.warnings.append(f"{n_new1} atom(s) with a first-shell environment never seen in training "
                                f"({', '.join(atoms)}{'...' if n_new1 > 8 else ''}); charges on these atoms are least reliable.")
        if n_new2:
            rep.warnings.append(f"{n_new2} atom(s) with a radius-2 environment absent from training.")
        if n_rare2:
            rep.info.append(f"{n_rare2} atom(s) with a radius-2 environment seen fewer than {T['rare_env_count']} times in training.")
        if sim < T["sim_out"]:
            rep.warnings.append(f"Nearest training molecule has Tanimoto {sim:.2f} (< {T['sim_out']:.2f}); "
                                f"fewer than {T['sim_out_pct_test']:.1f}% of held-out test molecules are this far from training.")
        # overall level
        if n_new1 > 0 or sim < T["sim_out"]:
            rep.level = "out-of-domain"
        elif n_new2 > 0 or sim < T["sim_border"] or rep.warnings:
            rep.level = "borderline"
        else:
            rep.level = "in-domain"
        return rep


def build_reference(train_records, asset_dir: str, log=print) -> dict:
    """Build fingerprints, environment vocabulary and descriptor ranges from training records."""
    os.makedirs(asset_dir, exist_ok=True)
    n = len(train_records)
    fps = np.zeros((n, FP_SIZE // 8), dtype=np.uint8)
    env_lists = {1: [], 2: []}
    desc_rows = []
    smiles = []
    for k, rec in enumerate(train_records):
        mol = Chem.MolFromSmiles(rec["smiles"])
        fps[k] = similarity_fp(mol)
        env = atom_environments(Chem.AddHs(mol))
        env_lists[1].append(env[:, 1])
        env_lists[2].append(env[:, 2])
        desc_rows.append(descriptors(mol))
        smiles.append(rec["smiles"])
        if log and (k + 1) % 20000 == 0:
            log(f"  {k + 1}/{n}")
    out = {}
    for r in (1, 2):
        ids, counts = np.unique(np.concatenate(env_lists[r]), return_counts=True)
        out[f"env_r{r}_ids"] = ids.astype(np.uint64)
        out[f"env_r{r}_counts"] = counts.astype(np.int64)
    pop = popcount_rows(fps.view(np.uint64))
    np.savez_compressed(os.path.join(asset_dir, "domain_reference.npz"), train_fps=fps,
                        train_fp_popcount=pop.astype(np.int16), **out)
    with gzip.open(os.path.join(asset_dir, "train_smiles.txt.gz"), "wt") as f:
        f.write("\n".join(smiles))
    return {"descriptor_rows": desc_rows, "n_env_r1": int(len(out["env_r1_ids"])),
            "n_env_r2": int(len(out["env_r2_ids"]))}
