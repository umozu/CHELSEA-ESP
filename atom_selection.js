// Each Gradio view runs in its own scope and may mount on first use.
// Keep the atom state on the workspace shared by the sidebar and the tabs.
function createAtomSelection() {
    const listeners = new Map();
    const selected = new Set(), omitted = new Set(), preview = new Set();
    let key = null, tableKey = null, table = null, renderTable = null;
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
        if (reason !== 'preview') {
            updateSums();
            refreshGroups?.(key);
        }
        for (const binding of listeners.values()) {
            if (binding.key === key) binding.refresh(reason);
        }
    }
    return {
        selected, preview,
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
            refresh(key);
        },
        // A preview highlights the same IDs in every view without changing
        // the actual selection, charge totals or the checked state of a card.
        previewGroup(indices = []) {
            if (!indices.length && !preview.size) return;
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
