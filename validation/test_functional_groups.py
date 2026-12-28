"""Run from the app directory with python -m unittest validation.test_functional_groups."""
from base64 import b64decode
import json
import re
import unittest
from xml.etree import ElementTree

from rdkit import Chem

from chelpg_esp.functional_groups import _PATTERNS, group_picker, identify_groups


# Minimal matching fixtures, independent of the prediction model's size limits.
EXAMPLES = {
    "Anhydride": "CC(=O)OC(=O)C",
    "Imide": "CC(=O)NC(=O)C",
    "Urea": "NC(=O)N",
    "Thiourea": "NC(=S)N",
    "Carbamate": "COC(=O)N",
    "Carbonate": "COC(=O)OC",
    "Guanidine": "NC(=N)N",
    "Amidine": "CC(=N)N",
    "Carboxylic acid": "CC(=O)O",
    "Lactam": "O=C1CCCN1",
    "Lactone": "O=C1CCCO1",
    "Amide": "CC(=O)NC",
    "Thioamide": "CC(=S)N",
    "Ester": "CC(=O)OC",
    "Thioester": "CC(=O)SC",
    "Acyl halide": "CC(=O)Cl",
    "Aldehyde": "CC=O",
    "Ketone": "CC(=O)C",
    "Isocyanate": "CN=C=O",
    "Isothiocyanate": "CN=C=S",
    "Sulfonamide": "CS(=O)(=O)N",
    "Sulfonic acid": "CS(=O)(=O)O",
    "Sulfonyl halide": "CS(=O)(=O)Cl",
    "Sulfonate ester": "CS(=O)(=O)OC",
    "Sulfone": "CS(=O)(=O)C",
    "Sulfoxide": "CS(=O)C",
    "Disulfide": "CSSC",
    "Thiol": "CS",
    "Thioether": "CSC",
    "Nitrile": "CC#N",
    "Oxime": "CC=NO",
    "Hydrazone": "CC=NN",
    "Imine": "CC=NC",
    "Azo": "CN=NC",
    "Primary amine": "CN",
    "Secondary amine": "CNC",
    "Tertiary amine": "CN(C)C",
    "Phenol": "Oc1ccccc1",
    "Alcohol": "CCO",
    "Enol": "C=C(O)C",
    "Epoxide": "C1CO1",
    "Methoxy": "CCOC",
    "Ether": "CCOCC",
    "Peroxide": "COOC",
    "Trifluoromethyl": "CC(F)(F)F",
    "Difluoromethyl": "CC(F)F",
    "Fluoro": "CCF",
    "Chloro": "CCCl",
    "Alkyne": "CC#C",
    "Alkene": "CC=C",
}


def molecule(smiles):
    return Chem.AddHs(Chem.MolFromSmiles(smiles))


class FunctionalGroupsTest(unittest.TestCase):
    def test_each_core_without_spurious_subgroups(self):
        self.assertEqual(set(EXAMPLES), {name for name, _ in _PATTERNS})
        for name, smiles in EXAMPLES.items():
            with self.subTest(name=name):
                groups = identify_groups(molecule(smiles))
                self.assertEqual([g.name for g in groups if not g.ring], [name])

    def test_ring_carbonyls(self):
        for name, smiles in [("Lactam", "O=c1cccc[nH]1"), ("Lactone", "O=c1ccc2ccccc2o1"),
                             ("Carbamate", "O=c1oc2ccccc2[nH]1"), ("Amide", "CC(=O)n1ccc2ccccc21")]:
            with self.subTest(name=name):
                groups = identify_groups(molecule(smiles))
                self.assertEqual([g.name for g in groups if not g.ring], [name])
                self.assertNotIn("Pyridine", [g.name for g in groups])

    def test_attached_hydrogens_and_atom_order(self):
        mol = molecule("COc1cc(N)cc(OC)c1")
        groups = identify_groups(mol)
        methoxy = [g for g in groups if g.name == "Methoxy"]
        self.assertEqual(len(methoxy), 2)
        self.assertTrue(set(methoxy[0].atoms).isdisjoint(methoxy[1].atoms))
        for group in groups:
            elements = sorted(mol.GetAtomWithIdx(i).GetSymbol() for i in group.atoms)
            if group.name == "Methoxy":
                self.assertEqual(elements, list("CHHHO"))
            if group.name == "Primary amine":
                self.assertEqual(elements, list("HHN"))
        order = list(reversed(range(mol.GetNumAtoms())))
        remapped = identify_groups(Chem.RenumberAtoms(mol, order))
        self.assertEqual({(g.name, g.atoms) for g in groups},
                         {(g.name, tuple(sorted(order[i] for i in g.atoms))) for g in remapped})

    def test_fused_ring_overlap_and_empty_list(self):
        rings = identify_groups(molecule("c1ccc2ccccc2c1"))
        self.assertEqual([g.name for g in rings], ["Benzene", "Benzene"])
        self.assertEqual(len(set(rings[0].atoms).intersection(rings[1].atoms)), 2)
        self.assertEqual(identify_groups(molecule("CCCC")), [])

    def test_thumbnail_positions_follow_original_atom_ids(self):
        # Multiple H on one parent, a labelled isotope and fused rings. Keep
        # the original IDs even if the input H do not follow the heavy atoms.
        mol = molecule("[2H]OCc1ccc2cc(N)c(OC)cc2c1")
        mol = Chem.RenumberAtoms(mol, list(reversed(range(mol.GetNumAtoms()))))
        before = Chem.MolToSmiles(mol)
        groups = identify_groups(mol)
        markup = group_picker(mol, [0.] * mol.GetNumAtoms(), "interleaved")
        self.assertEqual(Chem.MolToSmiles(mol), before)
        cards = re.findall(r'data-atoms="([^"]+)" data-sites="([^"]+)".*?base64,([^"]+)', markup)
        self.assertEqual(len(cards), len(groups))
        for group, (ids, data, encoded) in zip(groups, cards):
            with self.subTest(name=group.name):
                self.assertEqual(tuple(map(int, ids.split(","))), group.atoms)
                sites = json.loads(data)
                self.assertEqual(len(set(map(tuple, sites))), len(group.atoms))
                svg = ElementTree.fromstring(b64decode(encoded))
                atoms = svg.findall("{http://www.w3.org/2000/svg}ellipse")
                self.assertEqual(len(atoms), len(group.atoms))
                for (x, y), atom in zip(sites, atoms):
                    self.assertTrue(0 < x < 320 and 0 < y < 156)
                    for value, axis in [(x, "x"), (y, "y")]:
                        self.assertLess(abs(value - float(atom.get("c"+axis))), float(atom.get("r"+axis)))

    def test_distinct_cards_for_repeated_matches(self):
        mol = molecule("N#Cc1cccc(C#N)c1")
        markup = group_picker(mol, [0.] * mol.GetNumAtoms(), "example")
        for n in (1, 2):
            self.assertIn(f'aria-label="Nitrile {n}"', markup)
        self.assertEqual(markup.count("data:image/svg+xml;base64,"), 3)
        self.assertIn('data-selection-key="example"', markup)
