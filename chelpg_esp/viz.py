"""Plotly 3D ESP surface + ball-and-stick molecule, and RDKit 2D charge depictions."""
from __future__ import annotations

from typing import Optional, Sequence

import numpy as np
import plotly.graph_objects as go
from rdkit import Chem
from rdkit.Chem.Draw import rdMolDraw2D

CPK = {"H": "#EDEDED", "C": "#5A5A5A", "N": "#2F55E6", "O": "#E8342A", "F": "#7BD148",
       "S": "#E6C229", "Cl": "#25C26E"}
BALL_RADIUS = {"H": 0.22, "C": 0.34, "N": 0.33, "O": 0.32, "F": 0.30, "S": 0.42, "Cl": 0.40}
BOND_RADIUS = 0.10
# Red = negative (electron-rich), white = 0, blue = positive (electron-poor)
ESP_COLORSCALE = [[0.0, "#B2182B"], [0.25, "#EF8A62"], [0.5, "#F7F7F7"], [0.75, "#67A9CF"], [1.0, "#2166AC"]]
CHARGE_COLORSCALE = ESP_COLORSCALE


def _icosphere(subdiv: int = 2):
    t = (1.0 + 5 ** 0.5) / 2.0
    v = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
         (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2),
         (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11),
         (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    verts = [np.array(p, dtype=float) / np.linalg.norm(p) for p in v]
    faces = list(f)
    for _ in range(subdiv):
        cache, new_faces = {}, []

        def mid(a, b):
            key = (min(a, b), max(a, b))
            if key not in cache:
                m = verts[a] + verts[b]
                verts.append(m / np.linalg.norm(m))
                cache[key] = len(verts) - 1
            return cache[key]
        for a, b, c in faces:
            ab, bc, ca = mid(a, b), mid(b, c), mid(c, a)
            new_faces += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        faces = new_faces
    return np.array(verts), np.array(faces)


_SPH_V, _SPH_F = _icosphere(2)


def _cylinder(p0, p1, r, n=14):
    axis = p1 - p0
    L = np.linalg.norm(axis)
    if L < 1e-8:
        return np.zeros((0, 3)), np.zeros((0, 3), dtype=int)
    a = axis / L
    tmp = np.array([1.0, 0, 0]) if abs(a[0]) < 0.9 else np.array([0, 1.0, 0])
    u = np.cross(a, tmp); u /= np.linalg.norm(u)
    w = np.cross(a, u)
    ang = np.linspace(0, 2 * np.pi, n, endpoint=False)
    ring = np.cos(ang)[:, None] * u + np.sin(ang)[:, None] * w
    verts = np.vstack([p0 + r * ring, p1 + r * ring])
    faces = []
    for k in range(n):
        k2 = (k + 1) % n
        faces += [(k, k2, n + k), (k2, n + k2, n + k)]
    return verts, np.array(faces)


def _hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _interp_color(x: float, scale=ESP_COLORSCALE) -> str:
    x = float(np.clip(x, 0, 1))
    for (p0, c0), (p1, c1) in zip(scale[:-1], scale[1:]):
        if x <= p1:
            t = 0 if p1 == p0 else (x - p0) / (p1 - p0)
            a, b = np.array(_hex_to_rgb(c0)), np.array(_hex_to_rgb(c1))
            r, g, bb = (a + t * (b - a)).round().astype(int)
            return f"rgb({r},{g},{bb})"
    return scale[-1][1]


def ball_and_stick(coords, species, bonds, atom_colors: Optional[Sequence[str]] = None, scale: float = 1.0,
                   name: str = "molecule"):
    """Two Mesh3d traces (atoms, bonds) for a ball-and-stick model."""
    coords = np.asarray(coords, dtype=float)
    av, af, vc = [], [], []
    off = 0
    for i, (p, s) in enumerate(zip(coords, species)):
        r = BALL_RADIUS.get(s, 0.33) * scale
        av.append(p + r * _SPH_V)
        af.append(_SPH_F + off)
        col = atom_colors[i] if atom_colors is not None else CPK.get(s, "#FF69B4")
        vc += [col] * len(_SPH_V)
        off += len(_SPH_V)
    av, af = np.vstack(av), np.vstack(af)
    atoms = go.Mesh3d(x=av[:, 0], y=av[:, 1], z=av[:, 2], i=af[:, 0], j=af[:, 1], k=af[:, 2],
                      vertexcolor=vc, flatshading=False, hoverinfo="skip", name=name + " atoms",
                      lighting=dict(ambient=0.45, diffuse=0.8, specular=0.35, roughness=0.35, fresnel=0.2),
                      lightposition=dict(x=100, y=200, z=150), showscale=False)
    bv, bf, off = [], [], 0
    for a, b in bonds:
        v, f = _cylinder(coords[a], coords[b], BOND_RADIUS * scale)
        if len(v):
            bv.append(v); bf.append(f + off); off += len(v)
    traces = [atoms]
    if bv:
        bv, bf = np.vstack(bv), np.vstack(bf)
        traces.append(go.Mesh3d(x=bv[:, 0], y=bv[:, 1], z=bv[:, 2], i=bf[:, 0], j=bf[:, 1], k=bf[:, 2],
                                color="#9A9A9A", flatshading=False, hoverinfo="skip", name=name + " bonds",
                                lighting=dict(ambient=0.5, diffuse=0.7, specular=0.2, roughness=0.5)))
    return traces


def _dipole_arrow(coords, surface, direction, dark):
    """Draw a fixed-scale directional glyph across the molecule's centre.

    The entire arrowhead clears the surface. Length follows molecular size,
    while the numerical label gives the physical dipole magnitude.
    """
    centre = coords.mean(axis=0)
    extent = surface if surface is not None and len(surface) else coords
    projected = (extent - centre) @ direction
    size = max(float(np.ptp(extent, axis=0).max()), 1.0)
    tail = centre + (projected.min() - 0.10 * size) * direction
    neck = centre + (projected.max() + 0.045 * size) * direction
    tip = neck + 0.115 * size * direction
    n = 28
    shaft, faces = _cylinder(tail, neck, 0.012 * size, n)
    rim = neck + 3.2 * (shaft[n:] - neck)
    verts = np.vstack((shaft, rim, tail, tip))
    # Close the shaft, join the two concentric rings and taper the outer ring.
    caps = []
    for k in range(n):
        nxt = (k + 1) % n
        caps.extend([(3*n, nxt, k),
                     (n+k, n+nxt, 2*n+k), (n+nxt, 2*n+nxt, 2*n+k),
                     (2*n+k, 2*n+nxt, 3*n+1)])
    faces = np.vstack((faces, caps))
    arrow = go.Mesh3d(
        x=verts[:, 0], y=verts[:, 1], z=verts[:, 2],
        i=faces[:, 0], j=faces[:, 1], k=faces[:, 2],
        color="#40dfba" if dark else "#008365", name="Dipole",
        lighting=dict(ambient=0.72, diffuse=0.46, specular=0.08, roughness=0.8),
        hoverinfo="skip", showscale=False)
    return arrow, tip


def esp_figure(coords, species, bonds, charges, mesh_verts=None, mesh_faces=None, mesh_values=None,
               vmin=None, vmax=None, color_limit: Optional[float] = None, surface_opacity: float = 0.85,
               show_molecule: bool = True, color_atoms_by_charge: bool = False, atom_hover: Optional[Sequence[str]] = None,
               flagged_atoms: Sequence[int] = (), dark: bool = False, title: str = "",
               dipole_vec_D: Optional[Sequence[float]] = None) -> go.Figure:
    coords = np.asarray(coords, dtype=float)
    charges = np.asarray(charges, dtype=float)
    bg = "#111418" if dark else "#fffefa"
    ink = "#f6f5ec" if dark else "#38392e"
    traces = []
    if mesh_verts is not None and len(mesh_verts):
        lim = color_limit if color_limit else float(np.percentile(np.abs(mesh_values), 99.5))
        lim = max(lim, 1.0)
        traces.append(go.Mesh3d(
            x=mesh_verts[:, 0], y=mesh_verts[:, 1], z=mesh_verts[:, 2],
            i=mesh_faces[:, 0], j=mesh_faces[:, 1], k=mesh_faces[:, 2],
            intensity=mesh_values, intensitymode="vertex", colorscale=ESP_COLORSCALE, cmin=-lim, cmax=lim,
            opacity=surface_opacity, flatshading=False, name="ESP surface",
            colorbar=dict(title=dict(text="ESP<br>kcal/mol", side="top", font=dict(size=13, color=ink)),
                          tickfont=dict(size=12, color=ink), outlinewidth=0, len=0.68, thickness=14, x=0.98),
            hovertemplate="ESP %{intensity:.1f} kcal/mol<extra></extra>",
            lighting=dict(ambient=0.60, diffuse=0.63, specular=0.08, roughness=0.82, fresnel=0.08),
            lightposition=dict(x=100, y=200, z=150)))
    if show_molecule:
        cols = None
        if color_atoms_by_charge:
            qlim = max(np.abs(charges).max(), 1e-3)
            cols = [_interp_color(0.5 + 0.5 * q / qlim) for q in charges]
        traces += ball_and_stick(coords, species, bonds, atom_colors=cols)
    hover = atom_hover or [f"{s}{i}  q = {q:+.3f} e" for i, (s, q) in enumerate(zip(species, charges))]
    traces.append(go.Scatter3d(x=coords[:, 0], y=coords[:, 1], z=coords[:, 2], mode="markers",
                               marker=dict(size=7, color="rgba(0,0,0,0)"), text=hover,
                               hovertemplate="%{text}<extra></extra>", name="atoms", showlegend=False))
    if len(flagged_atoms):
        fa = np.asarray(list(flagged_atoms), dtype=int)
        traces.append(go.Scatter3d(x=coords[fa, 0], y=coords[fa, 1], z=coords[fa, 2], mode="markers",
                                   marker=dict(size=11, color="rgba(0,0,0,0)", line=dict(color="#FF00FF", width=4)),
                                   text=[hover[k] + "  (environment not in training set)" for k in fa],
                                   hovertemplate="%{text}<extra></extra>", name="flagged atoms"))
    labels = []
    for ext, lab, col, shift in ((vmin, "Vmin", "#8d3026", -28), (vmax, "Vmax", "#1e4e76", 28)):
        if ext:
            x, y, z = ext["xyz"]
            labels.append(dict(x=x, y=y, z=z, ax=0, ay=shift, arrowwidth=1, arrowhead=0, arrowcolor=col,
                               text=f"{lab} {ext['value']:+.1f}", font=dict(color=col, size=12),
                               bgcolor="#fffefa", opacity=0.94, borderpad=3))
            traces.append(go.Scatter3d(x=[x], y=[y], z=[z], mode="markers",
                                       marker=dict(size=6, color=col, symbol="diamond"),
                                       hovertemplate=f"{lab} {ext['value']:+.1f} kcal/mol<extra></extra>",
                                       name=lab, showlegend=False))
    eye = np.array([1.4, 1.4, 0.9])
    magnitude = 0.0 if dipole_vec_D is None else float(np.linalg.norm(dipole_vec_D))
    # Suppress unstable directions for dipoles that round to zero at 0.01 D.
    if np.isfinite(magnitude) and magnitude >= 0.005:
        direction = np.asarray(dipole_vec_D, dtype=float) / magnitude
        arrow, tip = _dipole_arrow(coords, mesh_verts, direction, dark)
        traces.append(arrow)
        labels.append(dict(x=tip[0], y=tip[1], z=tip[2], yshift=28, showarrow=False,
                           text=f"<b>μ {magnitude:.2f} D</b>", font=dict(size=13, color="#7ef5d7" if dark else "#005c48"),
                           bgcolor="#143b34" if dark else "#e0f6ed", borderpad=3))
        # Start broadside so neither pole is hidden behind the molecule.
        eye -= np.dot(eye, direction) * direction
        if np.linalg.norm(eye[:2]) < 0.15:
            eye = np.cross(direction, [0., 0., 1.])
    eye *= 1.89 / np.linalg.norm(eye)
    fig = go.Figure(traces)
    if dipole_vec_D is not None and magnitude < 0.005:
        fig.add_annotation(xref="paper", yref="paper", x=0.02, y=0.98, text="μ < 0.005 D",
                           showarrow=False, font=dict(color=ink))
    axis = dict(visible=False, showbackground=False)
    fig.update_layout(
        scene=dict(xaxis=axis, yaxis=axis, zaxis=axis, aspectmode="data", bgcolor=bg, annotations=labels,
                   camera=dict(eye=dict(x=eye[0], y=eye[1], z=eye[2]))),
        paper_bgcolor=bg, margin=dict(l=0, r=0, t=30 if title else 0, b=0), height=475,
        title=dict(text=title, x=0.02, font=dict(size=14, color="#DDD" if dark else "#222")),
        showlegend=False, uirevision="dipole" if magnitude >= 0.005 else "keep")
    return fig


def charge_depiction_svg(mol_h: Chem.Mol, charges: Sequence[float], width: int = 620, height: int = 460,
                         show_polar_h: bool = True, flagged: Sequence[int] = (), label_mode: str = "charge") -> str:
    """2D drawing with charge-coloured atom highlights.

    label_mode "charge": atom notes are the CHELPG charges; "index": atom notes are the atom
    indices of the full explicit-H molecule (the numbering of the atom table and downloads).
    Heavy atoms are drawn with their own charge; H on N/O/S are drawn, other H are hidden.
    Flagged atoms (environment unseen in training) are highlighted in magenta.
    """
    from rdkit.Chem import rdDepictor
    mol = Chem.Mol(mol_h)
    mol.RemoveAllConformers()
    keep = []
    for a in mol.GetAtoms():
        if a.GetAtomicNum() != 1:
            keep.append(a.GetIdx())
        elif show_polar_h and any(n.GetSymbol() in ("N", "O", "S") for n in a.GetNeighbors()):
            keep.append(a.GetIdx())
    rw = Chem.RWMol(mol)
    for idx in sorted(set(range(mol.GetNumAtoms())) - set(keep), reverse=True):
        rw.RemoveAtom(idx)
    sub = rw.GetMol()
    sub.UpdatePropertyCache(strict=False)
    rdDepictor.SetPreferCoordGen(True)
    rdDepictor.Compute2DCoords(sub)
    q = np.asarray(charges, dtype=float)[keep]
    qlim = max(np.abs(q).max(), 1e-3)
    hl_cols, hl_rad = {}, {}
    for k, a in enumerate(sub.GetAtoms()):
        a.SetProp("atomNote", f"{q[k]:+.2f}" if label_mode == "charge" else str(keep[k]))
        rgb = _interp_color(0.5 + 0.5 * q[k] / qlim).strip("rgb()").split(",")
        hl_cols[k] = tuple(int(c) / 255 for c in rgb)
        hl_rad[k] = 0.32 + 0.25 * abs(q[k]) / qlim
    d2d = rdMolDraw2D.MolDraw2DSVG(width, height)
    opts = d2d.drawOptions()
    opts.addAtomIndices = False
    opts.annotationFontScale = 0.7
    opts.fillHighlights = True
    opts.clearBackground = True
    flagged_set = set(int(f) for f in flagged)
    for k, orig in enumerate(keep):
        if orig in flagged_set:
            hl_cols[k] = (1.0, 0.0, 1.0)
    d2d.DrawMolecule(sub, highlightAtoms=list(range(sub.GetNumAtoms())), highlightAtomColors=hl_cols,
                     highlightAtomRadii=hl_rad, highlightBonds=[])
    d2d.FinishDrawing()
    return d2d.GetDrawingText()


def esp_histogram(values: np.ndarray, weights: Optional[np.ndarray] = None, bins: int = 60, dark: bool = False) -> go.Figure:
    lim = float(np.abs(values).max())
    h, e = np.histogram(values, bins=bins, range=(-lim, lim), weights=weights)
    c = 0.5 * (e[1:] + e[:-1])
    cols = [_interp_color(0.5 + 0.5 * x / lim) for x in c]
    fig = go.Figure(go.Bar(x=c, y=h, marker=dict(color=cols, line=dict(width=0.5, color="#333")),
                           hovertemplate="%{x:.1f} kcal/mol: %{y:.2f}<extra></extra>"))
    fig.update_layout(xaxis_title="ESP on surface (kcal/mol)", yaxis_title="surface area (A^2)" if weights is not None else "points",
                      height=300, margin=dict(l=50, r=10, t=10, b=45), bargap=0.02,
                      paper_bgcolor="#111418" if dark else "#FFFFFF", plot_bgcolor="#111418" if dark else "#FFFFFF")
    return fig
