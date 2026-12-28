// Each card describes a set of original atom indices, including attached H.
// Derive its check mark from the same selection used by the drawing and table.
let groupMolecule = null;
let stopTracking;
function bindGroups() {
    // A replacement result can remove the hovered card without pointerleave.
    stopTracking?.();
    stopTracking = null;
    picks.previewGroup();
    const panel = element.querySelector('.group-picker');
    if (!panel) {
        picks.observeGroups(null);
        groupMolecule = null;
        return;
    }
    const grid = panel.querySelector('.group-grid');
    // Gradio can reuse the grid's scroll offset when replacing a result.
    const nextMolecule = panel.dataset.selectionKey;
    if (nextMolecule && nextMolecule !== groupMolecule) {
        grid.scrollTop = 0;
    }
    groupMolecule = nextMolecule;
    const cards = Array.from(grid.querySelectorAll('.group-card'), button => ({
        button, indices: button.dataset.atoms.split(',').map(Number),
        sites: JSON.parse(button.dataset.sites), labels: button.title.split(', ')
    }));
    // Several cards can contain the same atom, e.g. two fused rings.
    // Keep the gold check marks independent of the temporary teal matches.
    let active = null, matches = [], originalTop = null, pending = 0;
    const trace = document.createElement('div');
    trace.className = 'group-trace';
    trace.setAttribute('aria-hidden','true');
    const thumbnails = new Map();
    function thumbnail(button) {
        if (!thumbnails.has(button)) {
            const tile = document.createElement('div');
            tile.append(button.querySelector('.group-figure').cloneNode(true), button.querySelector('strong').cloneNode(true));
            thumbnails.set(button, tile);
        }
        return thumbnails.get(button);
    }
    // The image and its overlay share RDKit's 320 by 156 coordinate frame.
    // A compact preview can stay mounted while the atom changes in one group.
    function markAtom(tile, index, point, label) {
        const figure = tile.querySelector('.group-figure');
        const name = tile.querySelector('strong');
        let dot = figure.querySelector('.group-spot');
        if (!point) {
            dot?.remove();
            delete name.dataset.site;
            return;
        }
        if (!dot) {
            dot = document.createElement('i');
            dot.className = 'group-spot';
            dot.setAttribute('aria-hidden', 'true');
            figure.append(dot);
        }
        dot.dataset.atom = index;
        dot.style.left = point[0]/320*100+'%';
        dot.style.top = point[1]/156*100+'%';
        name.dataset.site = label;
    }
    function resetTrace() {
        cancelAnimationFrame(pending);
        pending = 0;
        trace.remove();
        if (originalTop !== null) grid.scrollTop = originalTop;
        originalTop = null;
    }
    function revealMatches() {
        pending = 0;
        const views = selectionHost.querySelector('#views');
        if (!views || !matches.length || !grid.isConnected) return;
        const first = matches[0], last = matches.at(-1);
        const box = grid.getBoundingClientRect();
        const top = Math.max(0, box.top), bottom = Math.min(innerHeight, box.bottom);
        if (panel.open && !document.fullscreenElement && bottom > top) {
            const start = first.getBoundingClientRect().top, end = last.getBoundingClientRect().bottom;
            const label = last.querySelector('strong');
            // Scroll only the thumbnail list, never the page under the pointer.
            if (bottom-top >= label.getBoundingClientRect().bottom-start && (start < top || end > bottom)) {
                if (originalTop === null) originalTop = grid.scrollTop;
                grid.scrollTop += start - top - Math.max(0, bottom-top-(end-start))/2;
            }
            if (first.getBoundingClientRect().top >= top-1 && label.getBoundingClientRect().bottom <= bottom+1) {
                trace.remove();
                return;
            }
        }
        // On short screens the sidebar can be entirely below the fold. Show
        // the same thumbnails without moving the molecule or opening details.
        if (!trace.isConnected) {
            trace.replaceChildren(...matches.map(thumbnail));
            views.append(trace);
        }
        // A tap can leave the readout visible. On phones keep the thumbnails
        // in the layout, below the object being inspected, clear of controls.
        if (innerWidth <= 850) {
            trace.classList.add('inline');
            trace.style.removeProperty('max-width');
            const anchor = picks.comparing
                ? views.querySelector('.atom-browser .row-hint')
                : views.querySelector(picks.source === '2d' ? '.charge-map .atom-info' : '.viewer3d .atom-info');
            if (anchor && anchor.nextElementSibling !== trace) anchor.after(trace);
            return;
        }
        trace.classList.remove('inline');
        if (trace.parentElement !== views) views.append(trace);
        const mast = selectionHost.closest('.gradio-container')?.querySelector('.mast');
        const left = mast?.firstElementChild.getBoundingClientRect().right;
        const right = mast?.lastElementChild.getBoundingClientRect().left;
        const mastVisible = !document.fullscreenElement && mast?.getBoundingClientRect().bottom >= 70;
        const header = mastVisible && right-left > matches.length*125+16;
        trace.style.left = (header ? (left+right)/2 : innerWidth/2)+'px';
        trace.style.maxWidth = (header ? right-left-16 : innerWidth-20)+'px';
        // Prefer the empty space between the wordmark and navigation.
        // With the header offscreen keep the inspected atom and its readout free.
        const anchor = {atoms:'tr.current', '2d':'.site.current .target', '3d':'.gl-highlight:not(.gl-charge-focus)'}[picks.source];
        const y = views.querySelector(anchor)?.getBoundingClientRect().top ?? innerHeight;
        trace.classList.toggle('at-bottom', !header && (y < 100 || mastVisible));
    }
    function follow() {
        if (matches.length && !pending) pending = requestAnimationFrame(revealMatches);
    }
    const events = new AbortController();
    const options = {signal:events.signal, passive:true};
    window.addEventListener('resize', follow, options);
    document.addEventListener('fullscreenchange', follow, options);
    document.addEventListener('scroll', e => { if (e.target !== grid) follow(); }, {...options,capture:true});
    stopTracking = () => { events.abort(); resetTrace(); };
    picks.observeGroups((key, reason) => {
        const ready = panel.dataset.selectionKey === key;
        const current = ready ? picks.current : null;
        const next = [];
        for (const {button, indices, sites, labels} of cards) {
            const pos = indices.indexOf(current);
            const match = pos >= 0;
            if (match || button.classList.contains('atom-match')) {
                markAtom(button, current, sites[pos], labels[pos]);
                if (thumbnails.has(button)) markAtom(thumbnails.get(button), current, sites[pos], labels[pos]);
            }
            button.classList.toggle('atom-match', match);
            if (match) next.push(button);
            if (reason === 'hover') continue;
            const n = ready ? indices.filter(i => picks.selected.has(i)).length : 0;
            button.disabled = !ready;
            button.setAttribute('aria-pressed', n === 0 ? 'false' : n === indices.length ? 'true' : 'mixed');
        }
        if (current !== null) active = null;
        if (!next.length) {
            matches = [];
            resetTrace();
            return;
        }
        if (next.length !== matches.length || next.some((b,i) => b !== matches[i])) trace.remove();
        matches = next;
        follow();
    });
    function endPreview() {
        active = null;
        picks.previewGroup();
    }
    panel.ontoggle = () => { if (!panel.open) endPreview(); };
    for (const {button, indices} of cards) {
        function preview() {
            if (button.disabled || active === button) return;
            active = button;
            picks.previewGroup(indices);
        }
        function leave() {
            if (active === button) endPreview();
        }
        button.onpointerenter = e => { if (e.pointerType !== 'touch') preview(); };
        button.onpointerleave = button.onpointercancel = button.onblur = leave;
        button.onfocus = () => { if (button.matches(':focus-visible')) preview(); };
        button.onkeydown = e => { if (e.key === 'Escape') leave(); };
        button.onclick = () => {
            active = null;
            picks.toggleGroup(indices);
        };
    }
}
watch('value', bindGroups);
bindGroups();
