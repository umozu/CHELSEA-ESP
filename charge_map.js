// Gradio replaces the map after each prediction. Delegate events on its stable root.
// Fitting the map above the table temporarily removes the scrollbars. Put a
// zoomed drawing back at its original position when its full tab is visible.
let pan = null;
const mapObserver = new ResizeObserver(entries => {
    for (const {target: map, contentRect} of entries) {
        if (contentRect.width && pan?.restore && !picks.comparing) {
            map.querySelector('.map-window').scrollTo(pan.x, pan.y);
            pan.restore = false;
        }
        const site = map.querySelector('.site.current');
        if (site && contentRect.width && contentRect.height) positionCharge(map, site);
    }
});

// A site's disc and charge share one SVG group. Its connector is painted
// underneath the atoms, so pair it explicitly by atom index.
function siteFor(node) {
    const line = node?.closest?.('.leaders line.visible-charge');
    return line ? line.closest('svg').querySelector('.site[data-atom="'+line.dataset.atom+'"]')
                : node?.closest?.('.site');
}

function clearAtom(map) {
    const site = map.querySelector('.site.current');
    map.querySelector('.leaders line.current')?.classList.remove('current');
    if (!site) return;
    site.classList.remove('current');
    const pop = map.querySelector('.map-pop');
    pop.hidden = true;
    pop.textContent = '';
    for (const field of map.querySelectorAll('[data-field]')) field.textContent = '—';
}

// Keep the single charge legible at any zoom and inside the visible scroll area.
function positionCharge(map, site) {
    const pop = map.querySelector('.map-pop');
    if (pop.hidden || !map.clientWidth) return;
    const frame = map.querySelector('.map-window');
    const bounds = frame.getBoundingClientRect();
    const origin = map.getBoundingClientRect();
    if (picks.comparing) {
        const discs = Array.from(map.querySelectorAll('.site .target'), node => {
            const a = node.getBoundingClientRect();
            return [a.left+a.width/2-origin.left, a.top+a.height/2-origin.top, a.width/2];
        });
        return placeTableCharge(pop, Number(site.dataset.atom), discs);
    }
    const atom = site.querySelector('.target').getBoundingClientRect();
    const right = bounds.left + frame.clientWidth;
    const bottom = bounds.top + frame.clientHeight;
    if (atom.right < bounds.left || atom.left > right || atom.bottom < bounds.top || atom.top > bottom) {
        return picks.leave('2d');
    }
    const x = atom.left + (atom.width - pop.offsetWidth) / 2;
    const above = atom.top - pop.offsetHeight - 5;
    const y = above >= bounds.top ? above : atom.bottom + 5;
    pop.style.left = Math.max(bounds.left, Math.min(x, right - pop.offsetWidth)) - origin.left + 'px';
    pop.style.top = Math.min(y, bottom - pop.offsetHeight) - origin.top + 'px';
}

function inspectAtom(site) {
    if (!site) return;
    const map = site.closest('.charge-map');
    const old = map.querySelector('.site.current');
    if (old === site) return;
    old?.classList.remove('current');
    map.querySelector('.leaders line.current')?.classList.remove('current');
    site.classList.add('current');
    map.querySelector('.leaders line[data-atom="'+site.dataset.atom+'"]')?.classList.add('current');
    for (const field of map.querySelectorAll('[data-field]')) {
        const key = field.dataset.field;
        field.textContent = site.dataset[key] + (key === 'q' ? ' e' : '');
    }
    const pop = map.querySelector('.map-pop');
    const id = site.querySelector('.symbol').textContent + site.dataset.atom;
    pop.textContent = (picks.comparing ? id + '  ' : '') + site.dataset.q + ' e';
    pop.hidden = !picks.comparing && site.classList.contains('visible-charge');
    positionCharge(map, site);
}

// Keep the original landscape SVG for wider windows and cache a single
// upright portrait arrangement per molecule. Swap geometry in place so all
// existing selection handlers, focus and keyboard navigation still apply.
const phoneMap = matchMedia('(max-width: 570px) and (orientation: portrait)');
const layouts = new WeakMap();
function fitOrientation(map) {
    if (!map) return;
    // Gradio can patch a new molecule into the same section. Never reuse the
    // previous molecule's coordinates even when the atom count is identical.
    const key = map.dataset.selectionKey;
    if (layouts.get(map)?.key !== key) layouts.delete(map);
    if (!phoneMap.matches && !layouts.has(map)) return;
    const svg = map.querySelector('.map-window svg'), bonds = svg.firstElementChild;
    const sites = [...svg.querySelectorAll('.site')], leaders = svg.querySelectorAll('.leaders line');
    if (!layouts.has(map)) {
        const point = g => {
            const m = g.transform.baseVal.getItem(0).matrix;
            return [m.e,m.f];
        };
        const xy = sites.map(s => point(s.firstElementChild));
        const radii = sites.map(s => Number(s.querySelector('.disc').getAttribute('r')));
        const wide = {xy, labels:sites.map(s=>point(s.querySelector('.value'))),
            viewBox:svg.getAttribute('viewBox'), matrix:''};
        layouts.set(map, {key, wide, tall:portraitLayout(xy,radii,JSON.parse(map.dataset.bonds)),
            base:bonds.getAttribute('transform')});
    }
    const {wide,tall,base} = layouts.get(map);
    const target = phoneMap.matches && tall ? tall : wide;
    if (svg.getAttribute('viewBox') === target.viewBox) return;
    picks.leave('2d');
    zoom(map,'fit');
    svg.setAttribute('viewBox',target.viewBox);
    bonds.setAttribute('transform',target.matrix+base);
    sites.forEach((site,i)=>{
        const [x,y] = target.xy[i], [u,v] = target.labels[i];
        site.firstElementChild.setAttribute('transform','translate('+x+' '+y+')');
        site.querySelector('.value').setAttribute('transform','translate('+u+' '+v+')');
        const line = leaders[i];
        line.setAttribute('x1',x); line.setAttribute('y1',y);
        line.setAttribute('x2',u); line.setAttribute('y2',v);
    });
}
phoneMap.addEventListener('change',()=>fitOrientation(element.querySelector('.charge-map')));

// The map can mount after the first 3D pick. Reapply the current selection both
// on mount and when Gradio replaces the SVG for a different prediction.
function bindMap() {
    mapObserver.disconnect();
    pan = null;
    const map = element.querySelector('.charge-map');
    if (!map) return;
    mapObserver.observe(map);
    fitOrientation(map);
    const sites = map.querySelectorAll('.site, .leaders line');
    const charges = map.querySelector('[data-mode="charges"]');
    const atomLabels = bindAtomLabels(map.querySelector('.atom-labels'));
    const select = map.querySelector('[data-mode="select"]');
    const clear = map.querySelector('[data-mode="clear"]');
    const atoms = map.querySelectorAll('.site');
    picks.bind('2d', map.dataset.selectionKey, reason => {
        if (reason === 'layout' && picks.comparing && pan) pan.restore = true;
        if (reason === 'hover') {
            if (picks.current === null) clearAtom(map);
            else inspectAtom(map.querySelector('.site[data-atom="'+picks.current+'"]'));
            return;
        }
        for (const atom of atoms) {
            atom.classList.toggle('preview', picks.preview.has(Number(atom.dataset.atom)));
        }
        if (reason === 'preview') return;
        clearAtom(map);
        map.dataset.labels = atomLabels.value = picks.mapMode;
        charges.setAttribute('aria-pressed', String(picks.mapAll));
        charges.textContent = picks.mapAll ? 'Hide all charges' : 'Show all charges';
        if (picks.mapAll && (reason === 'charges' || reason === 'select')) zoom(map, 'fit');
        select.disabled = !picks.canSelectAll;
        clear.disabled = !picks.active;
        for (const node of sites) {
            const index = Number(node.dataset.atom);
            const pinned = picks.selected.has(index);
            node.classList.toggle('pinned', pinned);
            node.classList.toggle('visible-charge', picks.visible(index, '2d'));
            if (node.classList.contains('site')) node.setAttribute('aria-pressed', String(pinned));
        }
        if (picks.current !== null) inspectAtom(map.querySelector('.site[data-atom="'+picks.current+'"]'));
    }, map.querySelector('.charge-sum'));
}
watch('value', bindMap);
bindMap();

function pickSite(site) {
    const id = Number(site.dataset.atom);
    if (picks.toggle(id)) picks.inspect('2d', id);
}

function trackPointer(e) {
    if (e.pointerType === 'touch') return;
    const site = siteFor(e.target);
    if (site) return picks.inspect('2d', Number(site.dataset.atom));
    picks.leave('2d');
}
element.addEventListener('pointerover', trackPointer);
element.addEventListener('pointermove', trackPointer);
element.addEventListener('focusin', trackPointer);
for (const event of ['pointerout', 'focusout']) {
    element.addEventListener(event, e => {
        if (e.pointerType === 'touch') return;
        const site = siteFor(e.target);
        if (site?.classList.contains('current') && site !== siteFor(e.relatedTarget)) {
            picks.leave('2d');
        }
    });
}
element.addEventListener('scroll', e => {
    if (e.target.matches('.map-window') && e.target.clientWidth && !picks.comparing && !pan?.restore) {
        pan = {x:e.target.scrollLeft, y:e.target.scrollTop};
    }
    const site = e.target.querySelector('.site.current');
    if (site) positionCharge(site.closest('.charge-map'), site);
}, true);
element.addEventListener('keydown', e => {
    const site = e.target.closest('.site');
    if (site && e.key === 'Escape') picks.leave('2d');
    if (site && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (!e.repeat) pickSite(site);
    }
});

function zoom(map, action) {
    const frame = map.querySelector('.map-window');
    const svg = frame.querySelector('svg');
    // Fit the entire drawing, including the outer charge boxes. Force no
    // minimum zoom when the map is narrow or mounted on a hidden tab.
    if (action === 'fit') {
        pan = null;
        svg.style.removeProperty('width');
        svg.style.removeProperty('max-height');
        frame.scrollLeft = frame.scrollTop = 0;
        return;
    }
    const current = svg.getBoundingClientRect();
    const view = svg.viewBox.baseVal;
    const ratio = view.width / view.height;
    const width = Math.min(current.width, current.height * ratio);
    const fit = Math.min(frame.offsetWidth, parseFloat(getComputedStyle(frame).maxHeight) * ratio);
    const target = Math.min(2400, width * (action === 'in' ? 1.25 : 0.8));
    if (target <= fit + 1) return zoom(map, 'fit');
    const centerX = (frame.scrollLeft + frame.clientWidth / 2) / current.width;
    const centerY = (frame.scrollTop + frame.clientHeight / 2) / current.height;
    svg.style.width = target + 'px';
    svg.style.maxHeight = 'none';
    frame.scrollLeft = centerX * svg.clientWidth - frame.clientWidth / 2;
    frame.scrollTop = centerY * svg.clientHeight - frame.clientHeight / 2;
}

element.addEventListener('click', e => {
    const map = e.target.closest('.charge-map');
    if (!map) return;
    const site = siteFor(e.target);
    if (site) return pickSite(site);
    picks.leave('2d');
    const button = e.target.closest('.map-tools button');
    if (!button) return;
    const mode = button.dataset.mode;
    if (!mode) return zoom(map, button.dataset.zoom);
    if (mode === 'select') picks.selectAll();
    if (mode === 'clear') picks.clear();
    if (mode === 'charges') picks.toggleAll('2d');
});
