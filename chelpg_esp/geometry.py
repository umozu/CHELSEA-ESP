"""SMILES -> 3D geometry with the DrugESP-149k protocol.

moses_pipeline/moses_pipeline.py: Chem.AddHs, ETKDGv3 (randomSeed 42, enforceChirality),
MMFFOptimizeMolecule(mmffVariant="MMFF94", maxIters=2000). Atom order = RDKit order
after AddHs, as in the dataset. The SMILES is canonicalised first so the same
molecule always gives the same atom order (and the same neighbour lists).
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import List, Optional

import numpy as np
from rdkit import Chem
from rdkit.Chem import AllChem

RANDOM_SEED = 42
MMFF_MAX_ITERS = 2000


@dataclass
class Geometry:
    mol: Chem.Mol                      # with explicit H, conformers attached
    canonical_smiles: str
    species: List[str]
    conformer_ids: List[int]
    coords: List[np.ndarray]           # one (N,3) array per conformer
    mmff_energies: List[Optional[float]]
    mmff_converged: List[bool]
    notes: List[str] = field(default_factory=list)


def canonical_mol(smiles: str) -> Chem.Mol:
    m = Chem.MolFromSmiles(smiles)
    if m is None:
        raise ValueError("RDKit could not parse the SMILES")
    can = Chem.MolToSmiles(m)
    return Chem.MolFromSmiles(can)


def embed(smiles: str, n_conformers: int = 1, seed: int = RANDOM_SEED, prune_rms: float = 0.3,
          canonicalize: bool = True) -> Geometry:
    """Embed and MMFF94-optimise. n_conformers=1 reproduces the dataset protocol."""
    m0 = canonical_mol(smiles) if canonicalize else Chem.MolFromSmiles(smiles)
    if m0 is None:
        raise ValueError("RDKit could not parse the SMILES")
    can = Chem.MolToSmiles(m0)
    mol = Chem.AddHs(m0)
    notes: List[str] = []
    params = AllChem.ETKDGv3()
    params.randomSeed = seed
    params.enforceChirality = True
    if n_conformers <= 1:
        cid = AllChem.EmbedMolecule(mol, params)
        if cid == -1:
            params.useRandomCoords = True
            cid = AllChem.EmbedMolecule(mol, params)
            if cid == -1:
                raise RuntimeError("ETKDGv3 embedding failed")
            notes.append("ETKDGv3 needed random starting coordinates (differs from the dataset protocol).")
        cids = [cid]
    else:
        params.pruneRmsThresh = prune_rms
        cids = list(AllChem.EmbedMultipleConfs(mol, numConfs=int(n_conformers), params=params))
        if not cids:
            raise RuntimeError("ETKDGv3 embedding failed")
        if len(cids) < n_conformers:
            notes.append(f"{len(cids)} distinct conformers after RMS pruning ({prune_rms} A).")
    mp = AllChem.MMFFGetMoleculeProperties(mol, mmffVariant="MMFF94")
    if mp is None:
        raise RuntimeError("MMFF94 has no parameters for this molecule")
    energies, converged = [], []
    for cid in cids:
        # same call as moses_pipeline.py: 0 = converged, 1 = more iterations needed
        status = AllChem.MMFFOptimizeMolecule(mol, mmffVariant="MMFF94", maxIters=MMFF_MAX_ITERS, confId=cid)
        ff = AllChem.MMFFGetMoleculeForceField(mol, mp, confId=cid)
        energies.append(float(ff.CalcEnergy()))
        converged.append(status == 0)
    if not all(converged):
        notes.append("MMFF94 did not fully converge within 2000 iterations for some conformers.")
    coords = [mol.GetConformer(c).GetPositions().astype(np.float64) for c in cids]
    species = [a.GetSymbol() for a in mol.GetAtoms()]
    return Geometry(mol=mol, canonical_smiles=can, species=species, conformer_ids=cids, coords=coords,
                    mmff_energies=energies, mmff_converged=converged, notes=notes)
