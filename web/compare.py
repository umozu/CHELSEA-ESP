"""Compare the static build with the original CPU predictor, without any network."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

import numpy as np

WEB = Path(__file__).resolve().parent
ROOT = WEB.parent
sys.path.insert(0, str(ROOT))
from chelpg_esp.pipeline import Predictor
from chelpg_esp.functional_groups import identify_groups


def check(site, sample):
    assets = ROOT / 'assets'
    items = json.loads((assets / 'examples.json').read_text())
    reference = json.loads((assets / 'selftest_reference.json').read_text())
    p = Predictor(device='cpu')
    items += [dict(smiles=x, name='invalid') for x in ('', 'invalid', 'C1CC', 'C' * 550)]
    if sample:
        rng = np.random.default_rng(42)
        items += [dict(smiles=s, name='sample') for s in
                  rng.choice(p.checker.train_smiles, sample, replace=False).tolist()]
    items.append(dict(smiles=items[0]['smiles'], name='Bondi', radii='bondi'))
    run = subprocess.run(['node', str(WEB/'compare.cjs'), str(site.resolve())],
                         input=json.dumps(dict(items=items, reference=reference)),
                         text=True, capture_output=True, encoding='utf-8')
    if run.returncode:
        raise RuntimeError(run.stderr[-1800:])
    data = json.loads(run.stdout)
    assert len(data['fixed']) == len(reference['molecules'])
    for r, d in zip(reference['molecules'], data['fixed']):
        np.testing.assert_allclose(d['q'], r['predicted_charges_cpu'], rtol=0,
                                   atol=reference['tolerance_charges_e'])
        np.testing.assert_allclose(d['extrema'], [r['vmin_kcal_predicted'], r['vmax_kcal_predicted']],
                                   rtol=0, atol=reference['tolerance_esp_kcal'])
    print('Fixed geometries passed:', len(data['fixed']))
    assert len(items) == len(data['results'])
    errors, diffs, rejects, same_xyz = [], [], 0, []
    for item, d in zip(items, data['results']):
        s = item['smiles']
        if item['name']=='invalid':
            assert 'error' in d, item
            rejects += 1
            continue
        pred = p.run(s, radii_name=item.get('radii', 'cosmo'))
        if not pred.ok:
            assert 'error' in d, item
            rejects += 1
            continue
        assert 'error' not in d, (item, d.get('error'))
        assert d['canonical'] == pred.report.canonical_smiles and pred.species == d['species'], item
        assert d['level'] == pred.report.level, (item, d['level'], pred.report.level, d['warnings'])
        np.testing.assert_allclose(d['similarity'], pred.report.max_similarity, atol=1e-9)
        np.testing.assert_array_equal(d['counts'], pred.report.atom_env_counts)
        expected = sorted((g.name, list(g.atoms)) for g in identify_groups(pred.geometry.mol))
        got = sorted((g['name'], g['atoms']) for g in d['groups'])
        assert expected == got, (item, expected, got)
        q = np.array(d['q'])
        assert abs(q.sum()) < 1.e-4
        exact = p.gpu_stage(d['species'], [np.array(d['coords'])], 0, .25, item.get('radii','cosmo'))
        exact_q = np.max(np.abs(q-exact['q_all'][0]))
        exact_v = max(abs(d['extrema'][j]['value'] - exact['surface'][key])
                      for j,key in enumerate(('vmin_kcal','vmax_kcal')))
        same_xyz.append((exact_q, exact_v))
        assert exact_q < 1e-4 and exact_v < .01, (item, exact_q, exact_v)
        row = [abs(q-pred.charges).max(), abs(d['moment']-pred.dipole_D),
               max(abs(d['extrema'][j]['value'] - pred.surface[key]) for j,key in enumerate(('vmin_kcal','vmax_kcal'))),
               abs(d['area'] / pred.surface_stats['area_A2']-1)]
        if item['name'] != 'sample' or row[0] > 1e-4:
            print(item['name'], d['canonical'], '  '.join(f'{v:.6g}' for v in row))
        if row[0] > 1e-4:
            diffs.append(s)
        errors.append(row)
    print('Predicted:',len(errors), 'Rejected:', rejects)
    print('Same-coordinate maximum |dq| and |dESP|:', np.max(same_xyz, axis=0))
    print('End-to-end max |dq|, |dipole|, |ESP extrema|, rel. area:',np.max(errors,axis=0))
    print('SMILES with any end-to-end atom difference > 1e-4 e:', len(diffs))
    if not sample:
        assert not diffs, diffs


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site', type=Path)
    parser.add_argument('--sample', type=int, default=0, help='Extra seeded training molecules')
    args = parser.parse_args()
    check(args.site, args.sample)
