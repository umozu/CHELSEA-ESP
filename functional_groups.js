// Each card describes a set of original atom indices, including attached H.
// Derive its check mark from the same selection used by the drawing and table.
let groupMolecule = null;
function bindGroups() {
    // A replacement result can remove the hovered card without pointerleave.
    picks.previewGroup();
    const panel = element.querySelector('.group-picker');
    // Gradio can reuse the grid's scroll offset when replacing a result.
    const nextMolecule = panel?.dataset.selectionKey;
    if (nextMolecule && nextMolecule !== groupMolecule) {
        const grid = panel.querySelector('.group-grid');
        requestAnimationFrame(() => { grid.scrollTop = 0; });
    }
    groupMolecule = nextMolecule;
    const cards = Array.from(element.querySelectorAll('.group-card'), button => ({
        button, indices: button.dataset.atoms.split(',').map(Number)
    }));
    picks.observeGroups(key => {
        for (const {button, indices} of cards) {
            const ready = panel.dataset.selectionKey === key;
            const n = ready ? indices.filter(i => picks.selected.has(i)).length : 0;
            button.disabled = !ready;
            button.setAttribute('aria-pressed', n === 0 ? 'false' : n === indices.length ? 'true' : 'mixed');
        }
    });
    if (!panel) return;
    let active = null;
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
