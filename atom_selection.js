// Each Gradio view runs in its own scope and may mount on first use.
// Keep the atom state on the workspace shared by the sidebar and the tabs.
function createAtomSelection() {
    const listeners = new Map();
    const selected = new Set(), omitted = new Set(), preview = new Set();
    let key = null, tableKey = null, table = null, renderTable = null;
    let current = null, source = null, comparing = false;
    let charges = [];
    // A fresh charge map shows values without selecting atoms or covering
    // the 3D surface. Explicit Show/Hide and Clear still act across views.
    let labelScope = '2d';
    // A user choice applies to both drawings. Until the user chooses, the
    // map and bare model show symbols and the ESP surface stays unlabelled.
    let labelMode = null;
    // Hiding the surface temporarily adds labels to 3D only. Keep the map's
    // display and the user's explicit surface settings intact underneath.
    let exposed = null;
    let refreshGroups = null;
    function setPicked(i, picked) {
        if (picked) {
            selected.add(i);
            omitted.delete(i);
            exposed?.omitted.delete(i);
        } else {
            selected.delete(i);
            if (labelScope !== 'picked') omitted.add(i);
            if (exposed?.charges) exposed.omitted.add(i);
        }
    }
    function updateSums() {
        // Accumulate raw scene values in atom order. Neither sorted table rows
        // nor rounded drawing labels are a source of numerical charge data.
        let text = '';
        if (selected.size && charges.length) {
            const total = charges.reduce((sum, q, i) => selected.has(i) ? sum + q : sum, 0);
            const magnitude = Math.abs(total).toFixed(4);
            const sign = magnitude === '0.0000' ? '' : total < 0 ? '−' : '+';
            text = sign + magnitude + ' e';
        }
        for (const binding of listeners.values()) {
            const value = binding.key === key ? text : '';
            if (binding.output.textContent !== value) binding.output.textContent = value;
        }
    }
    function notify(reason) {
        if (reason !== 'preview' && reason !== 'hover') {
            current = source = null;
            updateSums();
        }
        for (const binding of listeners.values()) {
            if (binding.key === key) binding.refresh(reason);
        }
        // The cards reflect both permanent picks and the one inspected atom.
        // A card's own preview must not activate its overlapping neighbours.
        if (reason !== 'preview') refreshGroups?.(key, reason);
    }
    return {
        selected, preview,
        get current() { return current; },
        get source() { return source; },
        get comparing() { return comparing; },
        // Only the owner can end an inspection. A delayed blur or pointerout
        // from another view must not erase the new highlight.
        inspect(view, i) {
            if (listeners.get(view)?.key !== key || !Number.isInteger(i) || i < 0 || i >= charges.length) return;
            if (source === view && current === i) return;
            if (preview.size) this.previewGroup();
            source = view;
            current = i;
            notify('hover');
        },
        leave(view) {
            if (current === null || (view && view !== source)) return;
            current = source = null;
            notify('hover');
        },
        compare(active) {
            if (comparing === active) return;
            comparing = active;
            notify('layout');
        },
        get canSelectAll() { return selected.size < charges.length; },
        get all() { return labelScope === 'both' || (charges.length > 0 && selected.size === charges.length); },
        get mapAll() { return labelScope === '2d' || this.all; },
        get sceneAll() { return this.all || !!exposed?.charges; },
        get mapMode() { return labelMode ?? 'types'; },
        get sceneMode() { return labelMode ?? (exposed?.types ? 'types' : 'none'); },
        get active() { return !!(selected.size || this.sceneAll || labelMode || exposed?.types); },
        visible(i, view='3d') {
            if (view === '3d' && exposed?.charges) return selected.has(i) || !exposed.omitted.has(i);
            return selected.has(i) || ((view === '2d' ? this.mapAll : this.all) && !omitted.has(i));
        },
        setSurfaceHidden(hidden) {
            if (hidden === !!exposed) return;
            exposed = hidden ? {types:true, charges:true, omitted:new Set()} : null;
            notify('surface');
        },
        observeGroups(refresh) {
            refreshGroups = refresh;
            refresh?.(key);
        },
        // A preview highlights the same IDs in every view without changing
        // the actual selection, charge totals or the checked state of a card.
        previewGroup(indices = []) {
            if (!indices.length && !preview.size) return;
            if (indices.length) this.leave();
            preview.clear();
            for (const i of indices) {
                if (Number.isInteger(i) && i >= 0 && i < charges.length) preview.add(i);
            }
            notify('preview');
        },
        // The table can first mount after the user has already picked atoms.
        observeTable(render) {
            renderTable = render;
            if (tableKey === key) render(key, table);
        },
        setTable(id, data) {
            if (id !== key) return;
            if (tableKey === id && JSON.stringify(data) === JSON.stringify(table)) return;
            tableKey = id;
            table = data;
            listeners.delete('atoms');
            renderTable?.(id, table);
        },
        bind(view, id, refresh, output, atoms) {
            // Views of the same prediction carry an identical key and can mount in any order.
            listeners.set(view, {key: id, refresh, output});
            const firstCharges = !charges.length && atoms?.length;
            if (atoms) charges = atoms.map(atom => atom.q);
            else if (key !== id) charges = [];
            if (key !== id) {
                key = id;
                // A new 2D result may arrive before the matching table.
                if (tableKey !== id) this.setTable(id, null);
                this.clear({newResult:true});
            } else if (firstCharges) {
                // Enable Select all if the map mounted before the scene arrived.
                notify('mount');
            } else {
                updateSums();
                refresh('mount');
            }
        },
        toggle(i) {
            setPicked(i, !selected.has(i));
            notify('pick');
            return selected.has(i);
        },
        toggleGroup(indices) {
            if (!indices.length || indices.some(i => !Number.isInteger(i) || i < 0 || i >= charges.length)) return;
            preview.clear();
            const add = !indices.every(i => selected.has(i));
            for (const i of indices) setPicked(i, add);
            notify('group');
        },
        selectAll() {
            if (!this.canSelectAll) return;
            // Use the whole molecule even when the table is sorted or filtered.
            if (exposed) exposed.charges = false;
            labelScope = 'picked';
            omitted.clear();
            selected.clear();
            for (const i of charges.keys()) selected.add(i);
            notify('select');
        },
        toggleAll(view='3d') {
            const hide = view === '2d' ? this.mapAll : this.sceneAll;
            if (exposed) {
                exposed.charges = false;
                if (!hide) exposed.types = true;
            }
            labelScope = hide ? 'picked' : 'both';
            if (hide) selected.clear();
            omitted.clear();
            notify('charges');
        },
        setLabelMode(mode) {
            if (!['numbers','types','none'].includes(mode) || mode === labelMode) return;
            labelMode = mode;
            notify('names');
        },
        clear({newResult=false}={}) {
            preview.clear();
            selected.clear();
            omitted.clear();
            // Keep the label choice for new molecules until an explicit Clear.
            if (!newResult) labelMode = null;
            if (newResult) exposed = null;
            else if (exposed) {
                exposed.types = false;
                exposed.charges = false;
                exposed.omitted.clear();
            }
            labelScope = newResult ? '2d' : 'picked';
            notify('clear');
        }
    };
}
const selectionHost = element.closest('#workspace') || element.getRootNode();
const picks = selectionHost[Symbol.for('chelpg.atomSelection')] ??= createAtomSelection();

// Both apps use the same native, keyboard-accessible label menu. Gradio can
// reuse the control when a batch result replaces the current drawing.
function bindAtomLabels(control) {
    if (!control.options.length) {
        control.add(new Option('Atom numbers', 'numbers'));
        control.add(new Option('Atom type', 'types'));
        control.add(new Option('No label', 'none'));
    }
    control.onchange = () => picks.setLabelMode(control.value);
    return control;
}

// In the small Atoms panels, leave the molecule readable. Look around the
// highlighted disc for the closest free space, in CSS pixels in either view.
function placeTableCharge(pop, id, discs, rotatable=false) {
    if(!pop.offsetParent) return;
    const {clientWidth:width, clientHeight:height}=pop.offsetParent;
    const w=pop.offsetWidth, h=pop.offsetHeight;
    const [cx,cy,r]=discs[id];
    let best=Infinity, position;
    function consider(left,top) {
        const x=Math.max(3,Math.min(left,width-w-3)), y=Math.max(3,Math.min(top,height-h-3));
        const dx=Math.max(x-cx,Math.min(0,x+w-cx)), dy=Math.max(y-cy,Math.min(0,y+h-cy));
        const distance=Math.hypot(dx,dy);
        if(distance<r+5 || distance>=best) return;
        let cost=distance+Math.abs(x+w/2-cx)*.1+Math.abs(y+h/2-cy)*.04;
        if(x<39 && y<29) cost+=200; // view badge
        if(rotatable && x+w>width-85 && y+h>height-22) cost+=200;
        for(const [u,v,b] of discs) {
            if(u+b+2>x && u-b-2<x+w && v+b+2>y && v-b-2<y+h) cost+=500;
            const t=((u-cx)*dx+(v-cy)*dy)/(distance*distance);
            if(t>0 && t<1 && Math.hypot(u-cx-dx*t,v-cy-dy*t)<b+1) cost+=35;
        }
        if(cost<best) {
            best=cost;
            position={x,y,dx,dy,distance};
        }
    }
    for(let gap=r+8;gap<Math.min(best,Math.max(width,height));gap+=8) {
        for(const shift of [.5,.25,.75,.08,.92]) {
            consider(cx-w*shift,cy-gap-h);
            consider(cx-w*shift,cy+gap);
            consider(cx+gap,cy-h*shift);
            consider(cx-gap-w,cy-h*shift);
        }
    }
    if(!position) return;
    const {x,y,dx,dy,distance}=position;
    pop.style.left=x+'px';
    pop.style.top=y+'px';
    pop.style.setProperty('--stem-x',cx+dx-x-1+'px');
    pop.style.setProperty('--stem-y',cy+dy-y-2+'px');
    pop.style.setProperty('--stem-length',Math.max(0,distance-r-3)+'px');
    pop.style.setProperty('--stem-angle',Math.atan2(-dy,-dx)+'rad');
}
