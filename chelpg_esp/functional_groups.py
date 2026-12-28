"""Recognize selectable functional-group cores in the prediction's atom order."""
from __future__ import annotations

from base64 import b64encode
from collections import Counter
from dataclasses import dataclass
from html import escape
import json

from rdkit import Chem
from rdkit.Chem.Draw import rdMolDraw2D

from .charge_map import _layout


@dataclass(frozen=True)
class Group:
    name: str
    atoms: tuple[int, ...]
    ring: bool = False


# List specific groups before their subgroups. Recursive SMARTS give context
# without selecting the adjacent scaffold, e.g. the carbon bearing an OH.
_PATTERNS = (
    ("Anhydride", "O=C-O-C=O"),
    ("Imide", "O=[#6]~[#7]~[#6]=O"),
    ("Urea", "[#7]~[#6](=O)~[#7]"),
    ("Thiourea", "[#7]~[#6](=S)~[#7]"),
    ("Carbamate", "[#7]~[#6](=O)~[#8;X2;H0]"),
    ("Carbonate", "[OX2H0]-C(=O)-[OX2H0]"),
    ("Guanidine", "N-C(=N)-N"),
    ("Amidine", "N-C=N"),
    ("Carboxylic acid", "C(=O)-[OX2H1]"),
    ("Lactam", "O=[#6]@[#7]"),
    ("Lactone", "O=[#6]@[#8;X2;H0]"),
    ("Amide", "O=C-[#7]"),
    ("Thioamide", "S=C-N"),
    ("Ester", "O=C-[OX2H0]"),
    ("Thioester", "O=C-[SX2H0]"),
    ("Acyl halide", "O=C-[F,Cl]"),
    ("Aldehyde", "[CH1]=O"),
    ("Ketone", "[$([C](-[#6])-[#6])]=O"),
    ("Isocyanate", "N=C=O"),
    ("Isothiocyanate", "N=C=S"),
    ("Sulfonamide", "N-S(=O)(=O)"),
    ("Sulfonic acid", "[OX2H1]-S(=O)(=O)"),
    ("Sulfonyl halide", "[F,Cl]-S(=O)(=O)"),
    ("Sulfonate ester", "[OX2H0]-S(=O)(=O)"),
    ("Sulfone", "[$(S(-[#6])-[#6])](=O)(=O)"),
    ("Sulfoxide", "[$([SX3](-[#6])-[#6])]=O"),
    ("Disulfide", "[SX2]-[SX2]"),
    ("Thiol", "[SX2H1]"),
    ("Thioether", "[$([SX2](-[#6])-[#6])]"),
    ("Nitrile", "C#N"),
    ("Oxime", "C=N-[OX2H1]"),
    ("Hydrazone", "C=N-N"),
    ("Imine", "C=N"),
    ("Azo", "N=N"),
    ("Primary amine", "[NX3H2;$([N]-[#6])]"),
    ("Secondary amine", "[NX3H1;$([N](-[#6])-[#6])]"),
    ("Tertiary amine", "[$([NX3](-[#6])(-[#6])-[#6])]"),
    ("Phenol", "[OX2H1;$([O]-c)]"),
    ("Alcohol", "[OX2H1;$([O]-[CX4])]"),
    ("Enol", "[OX2H1]-C=C"),
    ("Epoxide", "O1CC1"),
    ("Methoxy", "[OX2;$([O]-[#6;!H3]);!$([O]-C=[O,S])]-[CH3]"),
    ("Ether", "[$([OX2](-[#6])-[#6])]"),
    ("Peroxide", "[OX2]-[OX2]"),
    ("Trifluoromethyl", "F-C(-F)(-F)"),
    ("Difluoromethyl", "F-[CH1]-F"),
    ("Fluoro", "[F]"),
    ("Chloro", "[Cl]"),
    ("Alkyne", "C#C"),
    ("Alkene", "C=C"),
)


def _query(smarts):
    query = Chem.MolFromSmarts(smarts)
    if query is None:
        raise ValueError(f"Invalid functional-group SMARTS {smarts}")
    return query


_QUERIES = tuple((name, _query(pattern)) for name, pattern in _PATTERNS)

# Aromatic rings are separate selections, including individual fused rings.
_RINGS = (
    ("Benzene", "c1ccccc1"), ("Pyridine", "n1ccccc1"),
    ("Pyridazine", "n1ncccc1"), ("Pyrimidine", "n1cnccc1"), ("Pyrazine", "n1ccncc1"),
    ("Pyrrole", "n1cccc1"), ("Furan", "o1cccc1"), ("Thiophene", "s1cccc1"),
    ("Imidazole", "n1cncc1"), ("Pyrazole", "n1nccc1"),
    ("Oxazole", "o1cncc1"), ("Isoxazole", "o1nccc1"),
    ("Thiazole", "s1cncc1"), ("Isothiazole", "s1nccc1"),
    ("Triazole", "n1nncc1"), ("Triazole", "n1ncnc1"),
)
_RING_QUERIES = tuple((name, _query(pattern)) for name, pattern in _RINGS)
_EXOCYCLIC = _query("c=[O,S,N]")


def _skeleton(mol):
    # MMFF may use a different aromaticity model. Sanitize an H-suppressed copy
    # for matching, remembering actual atom indices even if H atoms are interleaved.
    copy = Chem.Mol(mol)
    for atom in copy.GetAtoms():
        atom.SetIntProp("_sourceIndex", atom.GetIdx())
    return Chem.RemoveHs(copy)


def identify_groups(mol: Chem.Mol) -> list[Group]:
    """Return the heavy-atom cores and their directly attached explicit H atoms."""
    return _matches(mol, _skeleton(mol))


def _matches(mol, heavy):
    source = [atom.GetIntProp("_sourceIndex") for atom in heavy.GetAtoms()]
    groups = []

    def add(name, match, ring=False):
        core = {source[i] for i in match}
        hydrogens = {a.GetIdx() for i in core for a in mol.GetAtomWithIdx(i).GetNeighbors()
                     if a.GetAtomicNum() == 1}
        groups.append(Group(name, tuple(sorted(core | hydrogens)), ring))

    cores = []
    for name, query in _QUERIES:
        for match in heavy.GetSubstructMatches(query):
            core = frozenset(match)
            if any(core <= previous for previous in cores):
                continue
            cores.append(core)
            add(name, match)

    # Aromaticity alone can make a pyridone ring look like pyridine.
    exocyclic = {i for i, _ in heavy.GetSubstructMatches(_EXOCYCLIC)}
    names = {frozenset(match): name for name, query in _RING_QUERIES
             for match in heavy.GetSubstructMatches(query) if exocyclic.isdisjoint(match)}
    for ring in heavy.GetRingInfo().AtomRings():
        if all(heavy.GetAtomWithIdx(i).GetIsAromatic() for i in ring):
            add(names.get(frozenset(ring), "Aromatic ring"), ring, ring=True)
    return sorted(groups, key=lambda group: (group.ring, group.name, group.atoms))


def _thumbnail(full, indices):
    # Keep the map's orientation and show the group's own H explicitly.
    # Temporary map numbers protect these H during suppression. Restore
    # original labels and use source indices even for interleaved H.
    copy = Chem.Mol(full)
    for atom in copy.GetAtoms():
        i = atom.GetIdx()
        atom.SetIntProp("_sourceIndex", i)
        if atom.GetAtomicNum() == 1 and i in indices:
            atom.SetAtomMapNum(1)
    options = Chem.RemoveHsParameters()
    options.removeMapped = False
    card = Chem.RemoveHs(copy, options)
    for atom in card.GetAtoms():
        original = full.GetAtomWithIdx(atom.GetIntProp("_sourceIndex"))
        atom.SetAtomMapNum(original.GetAtomMapNum())
    drawing = rdMolDraw2D.PrepareMolForDrawing(card, addChiralHs=False)
    local = {a.GetIntProp("_sourceIndex"): a.GetIdx() for a in drawing.GetAtoms()}
    atoms = [local[i] for i in indices]
    bonds = [b.GetIdx() for b in drawing.GetBonds()
             if b.GetBeginAtomIdx() in atoms and b.GetEndAtomIdx() in atoms]
    drawer = rdMolDraw2D.MolDraw2DSVG(320, 156)
    opts = drawer.drawOptions()
    opts.clearBackground = False
    opts.prepareMolsBeforeDrawing = False
    opts.useBWAtomPalette()
    opts.bondLineWidth = 2.3
    opts.highlightRadius = .49
    opts.setHighlightColour((1., .76, .18))
    opts.padding = .08
    drawer.DrawMolecule(drawing, highlightAtoms=atoms, highlightBonds=bonds)
    sites = [[round(v, 2) for v in drawer.GetDrawCoords(i)] for i in atoms]
    drawer.FinishDrawing()
    return b64encode(drawer.GetDrawingText().encode()).decode("ascii"), sites


def group_picker(mol, charges, selection_key):
    """Build each thumbnail once per result, never on a pick or camera change."""
    heavy = _skeleton(mol)
    groups = _matches(mol, heavy)
    if not groups:
        return '<p class="hint">No matching functional groups or aromatic rings.</p>'
    drawing, _ = _layout(mol)
    counts = Counter(g.name for g in groups)
    seen = Counter()
    parts = [f'<details class="group-picker" data-selection-key="{escape(selection_key)}" open>',
             '<summary>Functional groups</summary>',
             '<p>Hover to preview. Click to toggle the group and its H atoms.</p>',
             '<div class="group-grid">']
    rings = False
    for group in groups:
        if group.ring and not rings:
            parts.append('<h4>Aromatic rings</h4>')
            rings = True
        seen[group.name] += 1
        label = group.name + (f" {seen[group.name]}" if counts[group.name] > 1 else "")
        ids = ",".join(map(str, group.atoms))
        symbols = ", ".join(f"{mol.GetAtomWithIdx(i).GetSymbol()}{i}" for i in group.atoms)
        image, sites = _thumbnail(drawing, group.atoms)
        total = sum(float(charges[i]) for i in group.atoms)
        value = f"{total:+.4f}".replace("-", "−") if abs(total) >= .00005 else "0.0000"
        n = len(group.atoms)
        parts.append(
            f'<button type="button" class="group-card" aria-pressed="false" data-atoms="{ids}" '
            f'data-sites="{json.dumps(sites, separators=(",", ":"))}" '
            f'aria-label="{escape(label)}" title="{escape(symbols)}" disabled>'
            f'<span class="group-figure"><img alt="" src="data:image/svg+xml;base64,{image}"></span>'
            f'<strong>{escape(label)}</strong>'
            f'<span>{n} {"atom" if n == 1 else "atoms"} · {value} e</span></button>')
    return "".join(parts) + "</div></details>"
