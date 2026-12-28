"""An interactive, explicit-hydrogen charge map in the prediction's atom order."""
from __future__ import annotations

from html import escape
import json
import re

import numpy as np
from rdkit import Chem
from rdkit.Chem import rdDepictor
from rdkit.Chem.Draw import rdMolDraw2D

from .viz import _interp_color


# All distances below refer to SVG viewBox units. The 2D projection is a copy.
_HALF = np.array([26., 11.])
_MARGIN = 58


def _layout(mol):
    drawing = Chem.Mol(mol)
    rdDepictor.Compute2DCoords(drawing, forceRDKit=True)
    conf = drawing.GetConformer()
    xy = conf.GetPositions()[:, :2].copy()
    # Crowded branches can put two H atoms at virtually the same location.
    # Separate just the affected symbols, preferentially moving the hydrogens.
    weights = np.array([4. if a.GetAtomicNum() == 1 else 1. for a in drawing.GetAtoms()])
    for _ in range(32):
        delta = xy[:, None] - xy
        dist = np.linalg.norm(delta, axis=-1)
        i, j = np.where(np.triu(dist < 0.88, k=1))
        if not len(i):
            break
        step = delta[i, j] / np.maximum(dist[i, j, None], 1e-8)
        step[dist[i, j] < 1e-8] = [0., 1.]
        step *= ((0.89 - dist[i, j]) / (weights[i] + weights[j]))[:, None]
        np.add.at(xy, i, weights[i, None] * step)
        np.add.at(xy, j, -weights[j, None] * step)
    # Choose a rotation that uses the available width without changing stereo.
    angles = np.deg2rad(np.arange(0, 180, 5))
    c, s = np.cos(angles), np.sin(angles)
    candidates = xy @ np.array([[c, -s], [s, c]]).transpose(2, 0, 1)
    spans = np.ptp(candidates, axis=1)
    pos = candidates[np.argmin((spans / [694, 416]).max(axis=1))]
    for i, (x, y) in enumerate(pos):
        conf.SetAtomPosition(i, (float(x), float(y), 0.))
    return drawing, np.ptp(pos, axis=0)


def _bonds(mol, span, scale):
    # Keep RDKit's double bonds and stereochemical wedges. Use its actual pixel
    # coordinates for our atom targets, including any rotation or centering.
    width, height = np.ceil(span * scale + 2).astype(int)
    draw = rdMolDraw2D.MolDraw2DSVG(int(width), int(height))
    opts = draw.drawOptions()
    opts.padding = 0
    opts.noAtomLabels = True
    opts.clearBackground = False
    opts.useBWAtomPalette()
    opts.bondLineWidth = 2.1
    opts.multipleBondOffset = 0.095
    draw.DrawMolecule(mol)
    centers = np.array([tuple(draw.GetDrawCoords(i)) for i in range(mol.GetNumAtoms())])
    draw.FinishDrawing()
    paths = re.findall(r"<path class='bond-[^>]+/>", draw.GetDrawingText())
    return "".join(paths).replace("#000000", "#706e62"), centers


def _place_labels(xy, edges, radii, size, *, allow_crossings=False):
    """Try the free sectors around each atom, most constrained atoms first."""
    theta = np.arange(24) * (2 * np.pi / 24)
    directions = np.column_stack([np.cos(theta), np.sin(theta)])
    # Four rings of candidate boxes, closer vertically than horizontally.
    ring = np.array([0., 8., 18., 32., 52.])[:, None, None]
    offsets = directions * (_HALF + radii[:, None, None, None] + 8 + ring)
    options = xy[:, None] + offsets.reshape(len(xy), -1, 2)
    clear = ((options >= _HALF + 3) & (options <= size - _HALF - 3)).all(axis=-1)
    for center, radius in zip(xy, radii):
        gap = np.maximum(np.abs(options - center) - _HALF, 0.)
        # Leave room for a gold selection ring without moving labels on click.
        clear &= (gap ** 2).sum(axis=-1) >= (radius + 7) ** 2

    # Separating-axis test between each bond and each padded label rectangle.
    a, b = xy[edges[:, 0]], xy[edges[:, 1]]
    normal = (b - a)[:, ::-1] * [-1., 1.]
    pad = _HALF + 4
    scores = np.linalg.norm(options - xy[:, None], axis=-1)
    leaders = options - xy[:, None]
    perpendicular = leaders[:, :, ::-1] * [-1., 1.]
    for (i, j), start, end, n in zip(edges, a, b, normal):
        midpoint = (start + end) / 2
        half = np.abs(end - start) / 2
        v = options - midpoint
        side = v @ n
        crosses = (np.abs(v) <= half + pad).all(axis=-1) & (np.abs(side) <= pad @ np.abs(n))
        # Keep the atom and its label on the same side of nearby bonds.
        cuts = (side * ((xy - midpoint) @ n)[:, None] < 0)
        cuts &= np.sum((start - xy)[:, None] * perpendicular, axis=2) * np.sum(
            (end - xy)[:, None] * perpendicular, axis=2) < 0
        cuts[[i, j]] = False
        if allow_crossings:
            scores += 150 * crosses + 80 * cuts
        else:
            clear &= ~(crosses | cuts)
    # Prefer a label in its own atom's vicinity, with a short, direct leader.
    for k, p in enumerate(xy):
        d = np.linalg.norm(options[k, :, None, :] - xy, axis=-1)
        scores[k] += 2 * (d[:, k] - d.min(axis=1))
    scores[~clear] = np.inf
    result = np.empty_like(xy)
    placed = np.zeros(len(xy), dtype=bool)
    for _ in xy:
        count = np.isfinite(scores).sum(axis=1)
        index = int(np.argmin(np.where(placed, np.inf, count)))
        if count[index] == 0:
            return None
        target = options[index, scores[index].argmin()]
        result[index] = target
        overlap = (np.abs(options - target) < 2 * _HALF + 3).all(axis=-1)
        scores[overlap] = np.inf
        placed[index] = True
    return result


def charge_map(mol, charges, flagged=(), *, selection_key=""):
    drawing, span = _layout(mol)
    radii = np.array([12 if a.GetAtomicNum() == 1 else 16 for a in drawing.GetAtoms()])
    edges = np.array([(b.GetBeginAtomIdx(), b.GetEndAtomIdx()) for b in drawing.GetBonds()])
    scale = max(43., float(np.min([694, 416] / np.maximum(span, 0.01))))
    for _ in range(5):
        paths, centers = _bonds(drawing, span, scale)
        size = np.maximum(np.ceil(span * scale + 2).astype(int) + 2 * _MARGIN, [812, 534])
        shift = (size - centers.max(axis=0) - centers.min(axis=0)) / 2
        xy = centers + shift
        labels = _place_labels(xy, edges, radii, size)
        if labels is not None:
            break
        scale *= 1.15
    if labels is None:
        # Relax only the bond clearance rule. Atoms and labels stay separate.
        labels = _place_labels(xy, edges, radii, size, allow_crossings=True)
    if labels is None:
        # A strip outside the entire skeleton remains available for exotic layouts.
        labels = np.column_stack([np.full(len(xy), size[0] + 30), 16 + np.argsort(np.argsort(xy[:, 1])) * 26])
        size[0] += 60
        size[1] = max(size[1], len(xy)*26 + 6)

    lim = max(float(np.max(np.abs(charges))), 1e-3)
    wires, nodes = [], []
    pt = Chem.GetPeriodicTable()
    for i, (a, q, (x, y), (lx, ly), r) in enumerate(zip(drawing.GetAtoms(), charges, xy, labels, radii)):
        symbol = a.GetSymbol()
        name = escape(pt.GetElementName(a.GetAtomicNum()))
        signed = f"{q:+.4f}".replace("-", "−")
        label = f"{q:+.3f}".replace("-", "−")
        rgb = _interp_color(0.5 + 0.5 * q / lim)
        tone = "negative" if q < 0 else "positive"
        flag = " unseen" if i in flagged else ""
        wires.append(f'<line data-atom="{i}" x1="{x:.2f}" y1="{y:.2f}" x2="{lx:.2f}" y2="{ly:.2f}"/>')
        nodes.append(f"""
          <g class="site {tone}{flag}" data-atom="{i}" data-type="{name} ({symbol})" data-q="{signed}"
             tabindex="0" role="button" aria-pressed="false" aria-label="{name}, atom {i}, charge {signed} e">
            <g transform="translate({x:.2f} {y:.2f})">
              <circle r="{r}" fill="#fffefa"/>
              <circle class="disc" r="{r}" fill="{rgb}" fill-opacity=".68"/>
              <text class="symbol" y=".34em">{symbol}</text>
              <text class="number" y=".34em">{i}</text>
              <circle r="{r+3}" class="pin-outline"/>
              <circle r="{r+3}" class="target"/>
            </g>
            <g class="value" transform="translate({lx:.2f} {ly:.2f})">
              <rect x="-26" y="-11" width="52" height="22" rx="6"/>
              <text class="short-charge" y=".34em">{label}</text>
              <text class="pin-charge" y=".34em" textLength="44" lengthAdjust="spacingAndGlyphs">{signed}</text>
            </g>
          </g>""")
    key = '<span class="flag-key">Unseen environment</span>' if flagged else ""
    return f"""
    <section class="charge-map" data-selection-key="{escape(selection_key)}" data-bonds="{json.dumps(edges.tolist())}">
      <div class="map-tools">
        <button type="button" data-mode="charges" aria-pressed="false">Show all charges</button>
        <select class="atom-labels" aria-label="Atom labels" title="Atom labels"></select>
        <div class="selection-tools">
          <button type="button" data-mode="select" disabled>Select all</button>
          <button type="button" data-mode="clear" disabled>Clear all</button>
        </div>
        <output class="charge-sum" aria-label="Selected CHELPG charge sum" title="Sum of the selected atoms’ unrounded CHELPG charges"></output>
        <div class="zoom-tools">
          <button type="button" data-zoom="out" aria-label="Zoom out">−</button>
          <button type="button" data-zoom="fit">Fit</button>
          <button type="button" data-zoom="in" aria-label="Zoom in">+</button>
        </div>
      </div>
      <div class="map-window">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size[0]} {size[1]}" role="group"
             aria-label="CHELPG charge map with explicit hydrogens">
          <g transform="translate({shift[0]:.2f} {shift[1]:.2f})">{paths}</g>
          <g class="leaders">{''.join(wires)}</g>
          {''.join(nodes)}
        </svg>
      </div>
      <span class="map-pop" aria-hidden="true" hidden></span>
      <div class="atom-info" aria-live="polite">
        <span>Atom type<strong data-field="type">—</strong></span>
        <span>Atom number<strong data-field="atom">—</strong></span>
        <span>CHELPG charge<strong data-field="q">—</strong></span>
      </div>
      <div class="map-key"><span class="negative">Negative</span><span class="positive">Positive</span>{key}
        <span>Charges in e · Hover to inspect · Click to pin or unpin</span></div>
    </section>"""
