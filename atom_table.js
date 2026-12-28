// The scene and the atom CSV use the same data frame. Keep its atom index on
// every row, independent of the current sort order or visible subset.
const panel=element.querySelector('.atom-browser');
const find=selector=>panel.querySelector(selector);
const scrollBox=find('.row-scroll'), head=find('thead tr'), body=find('tbody');
const filter=find('[data-action="filter"]'), clear=find('[data-mode="clear"]');
const select=find('[data-mode="select"]');
const copy=find('[data-action="copy"]'), expand=find('[data-action="expand"]');
const hint=find('.row-hint'), count=find('.row-count');
const rowHelp='Hover over a row or atom to trace its charge. Click to pin or unpin.';
const views=panel.closest('#views');
const headers={
    'atom':'Atom', 'element':'Element', 'bonded to':'Bonded to', 'q CHELPG (e)':'CHELPG\n(e)',
    'q mean over conformers (e)':'Mean q\n(e)', 'SD over conformers (e)':'SD\n(e)',
    'r1 env. count in training':'r1 count', 'r2 env. count in training':'r2 count',
    'typical |error| (e)':'Typical\n|error| (e)', 'flag':'Flag'
};
const fmt=(v,places)=>(v>0?'+':'')+v.toFixed(places).replace('-','−');
let rows=[], columns=[], sortCol=0, direction=1, filtered=false;
let pending=null, latest=null, previewTop=null;
// Both apps have the same three panels. Display the actual drawings above
// the table, so a transient highlight can be seen before the pointer leaves.
function layout() {
    if(!views) return;
    const tab=views.querySelector('[role=tab][aria-selected=true]');
    const mode=tab?.dataset.tabId || tab?.getAttribute('aria-controls');
    const tabs=views.querySelector('#view-tabs');
    if(tabs) {
        views.dataset.localTab=mode || 'surface';
        for(const button of tabs.querySelectorAll('[data-tab-id]')) {
            const id=button.dataset.tabId, panel=views.querySelector(':scope > #'+id);
            if(!panel) continue;
            button.id='tab-'+id;
            button.setAttribute('aria-controls',id);
            panel.setAttribute('role','tabpanel');
            panel.setAttribute('aria-labelledby',button.id);
        }
    }
    const active=rows.length>0 && mode==='atoms';
    views.classList.toggle('atom-compare',active);
    picks.compare(active);
}
if(views) {
    layout();
    new MutationObserver(()=>{
        picks.leave();
        layout();
    }).observe(views,{subtree:true,attributes:true,attributeFilter:['aria-selected']});
    views.addEventListener('keydown',e=>{ if(e.key==='Escape') picks.leave(); });
}
function make(tag,text) {
    const node=document.createElement(tag);
    if(text!==undefined) node.textContent=text;
    return node;
}
function reveal() {
    if(pending===null || !scrollBox.clientHeight) return;
    const target=body.querySelector('[data-atom="'+pending+'"]');
    pending=null;
    if(!target || target.hidden) return;
    const box=scrollBox.getBoundingClientRect(), row=target.getBoundingClientRect();
    const top=box.top+head.getBoundingClientRect().height;
    const bottom=box.top+scrollBox.clientHeight;
    if(row.top<top || row.bottom>bottom) {
        scrollBox.scrollTop+=(row.top+row.bottom-top-bottom)/2;
    }
}
new ResizeObserver(reveal).observe(scrollBox);

// Keep the sort order and show the whole group if it fits. For widely split
// groups, leave visible matches in place and list every ID below the table.
function revealPreview(matches) {
    if(!scrollBox.clientHeight) return;
    const box=scrollBox.getBoundingClientRect();
    const top=box.top+scrollBox.clientTop+head.getBoundingClientRect().height;
    const bottom=box.top+scrollBox.clientTop+scrollBox.clientHeight;
    const rects=matches.map(r=>r.tr.getBoundingClientRect());
    const first=rects[0], last=rects.at(-1);
    if(first.top>=top && last.bottom<=bottom) return;
    if(last.bottom-first.top<=bottom-top) {
        scrollBox.scrollTop+=(first.top+last.bottom-top-bottom)/2;
    } else if(!rects.some(r=>r.top>=top && r.bottom<=bottom)) {
        scrollBox.scrollTop+=first.top-top;
    }
}

function syncPreview(reason) {
    const matches=[];
    const fromDrawing=picks.current!==null && picks.source!=='atoms';
    if((picks.preview.size || fromDrawing) && previewTop===null && scrollBox.clientHeight) previewTop=scrollBox.scrollTop;
    for(const row of rows) {
        const preview=picks.preview.has(row.id);
        const current=picks.current===row.id;
        row.tr.classList.toggle('preview',preview);
        row.tr.classList.toggle('current',current);
        // Temporarily show matches even in Selected only. Their checkboxes
        // and the selected-only copy still reflect only real picks.
        row.tr.hidden=filtered && !preview && !current && !picks.selected.has(row.id);
        if(preview || (current && fromDrawing)) matches.push(row);
    }
    hint.classList.toggle('preview',picks.preview.size>0);
    if(picks.preview.size) {
        hint.textContent='Preview · '+matches.map(r=>r.data[1]+r.id).join(', ');
    } else if(hint.textContent!==rowHelp) hint.textContent=rowHelp;
    if(matches.length) revealPreview(matches);
    else {
        // A click commits the highlighted rows where the user saw them.
        if(previewTop!==null && reason!=='group') scrollBox.scrollTop=previewTop;
        previewTop=null;
    }
}

function syncRows(reason) {
    const n=picks.selected.size;
    if(!n) filtered=false;
    syncPreview(reason);
    if(reason==='preview' || reason==='hover') return;
    select.disabled=!picks.canSelectAll;
    clear.disabled=!picks.active;
    filter.disabled=!n;
    filter.setAttribute('aria-pressed',String(filtered));
    count.textContent=n+' of '+rows.length+' selected';
    for(const {id,tr,button} of rows) {
        const chosen=picks.selected.has(id);
        tr.classList.toggle('pinned',chosen);
        button.setAttribute('aria-pressed',String(chosen));
    }
    // On opening Atoms, reveal the last pick made in either drawing. Don't
    // move the table under the pointer while someone clicks several rows.
    const last=Array.from(picks.selected).at(-1) ?? null;
    if(last===null || n===rows.length) pending=null;
    else if(reason==='mount' || (!scrollBox.clientHeight && last!==latest)) {
        pending=last;
        requestAnimationFrame(reveal);
    }
    latest=last;
}
function orderBy(col) {
    picks.leave();
    direction=sortCol===col ? -direction : 1;
    sortCol=col;
    for(const [i,th] of Array.from(head.children).entries()) {
        th.setAttribute('aria-sort',i===col?(direction===1?'ascending':'descending'):'none');
    }
    rows.sort((a,b)=>{
        const x=a.data[col], y=b.data[col];
        const comparison=typeof x==='number'?x-y:x.localeCompare(y,undefined,{numeric:true});
        return comparison*direction || a.id-b.id;
    });
    body.replaceChildren(...rows.map(r=>r.tr));
    scrollBox.scrollTop=0;
}

function renderTable(key,table) {
    rows=[]; filtered=false; latest=pending=previewTop=null;
    hint.classList.remove('preview');
    head.replaceChildren(); body.replaceChildren();
    filter.setAttribute('aria-pressed','false');
    copy.disabled=expand.disabled=select.disabled=clear.disabled=filter.disabled=true;
    count.textContent='';
    find('.charge-sum').textContent='';
    scrollBox.hidden=!table;
    if(!table) {
        hint.textContent='Enter a valid SMILES to see the atoms.';
        layout();
        return;
    }
    columns=table.columns;
    sortCol=0; direction=1;
    copy.disabled=expand.disabled=false;
    hint.textContent=rowHelp;
    columns.forEach((name,i)=>{
        const th=make('th'), button=make('button',headers[name]||name);
        th.scope='col';
        th.setAttribute('aria-sort',i===0?'ascending':'none');
        button.type='button';
        button.title='Sort by '+name;
        button.onclick=()=>orderBy(i);
        th.append(button);
        head.append(th);
    });
    const fragment=document.createDocumentFragment();
    for(const data of table.data) {
        const id=data[0], tr=make('tr'), button=make('button',id);
        tr.dataset.atom=id;
        button.className='row-pick';
        button.type='button';
        button.setAttribute('aria-label','Atom '+id+', '+data[1]);
        const first=make('td');
        first.append(button); tr.append(first);
        for(let i=1;i<columns.length;i++) {
            const label=columns[i], value=data[i], cell=make('td');
            if(label.startsWith('q ')) {
                cell.textContent=fmt(value,4);
                cell.className=value<0?'negative':value>0?'positive':'';
            } else if(label.startsWith('SD ')) cell.textContent=value.toFixed(4);
            else if(label.startsWith('typical')) cell.textContent=value.toFixed(3);
            else cell.textContent=value;
            if(label==='flag' && value) cell.classList.add('flagged');
            tr.append(cell);
        }
        rows.push({id,tr,button,data});
        fragment.append(tr);
    }
    body.append(fragment);
    scrollBox.scrollTop=scrollBox.scrollLeft=0;
    picks.bind('atoms',key,syncRows,find('.charge-sum'));
    layout();
}

function inspectRow(e) {
    if(e.pointerType==='touch') return;
    // Revealing a drawing match can move rows underneath a stationary mouse
    // during a tap or keyboard inspection. A real pointermove still takes over.
    if(e.type==='pointerover' && picks.source && picks.source!=='atoms') return;
    const tr=e.target.closest('tr[data-atom]');
    if(tr && !tr.hidden) picks.inspect('atoms',Number(tr.dataset.atom));
}
body.addEventListener('pointerover',inspectRow);
body.addEventListener('pointermove',inspectRow);
body.addEventListener('pointerleave',()=>picks.leave('atoms'));
body.addEventListener('pointercancel',()=>picks.leave('atoms'));
body.addEventListener('focusin',e=>{ if(e.target.matches(':focus-visible')) inspectRow(e); });
body.addEventListener('focusout',()=>picks.leave('atoms'));
body.addEventListener('click',e=>{
    const row=e.target.closest('tr[data-atom]');
    if(!row || !window.getSelection().isCollapsed) return;
    picks.toggle(Number(row.dataset.atom));
    if(e.detail===0 || e.pointerType==='mouse') inspectRow(e);
});
select.onclick=()=>picks.selectAll();
clear.onclick=()=>picks.clear();
filter.onclick=()=>{
    picks.leave();
    filtered=!filtered;
    syncRows('filter');
    scrollBox.scrollTop=0;
};
expand.onclick=async()=>{
    if(document.fullscreenElement===views) await document.exitFullscreen();
    else await views.requestFullscreen();
};
views?.addEventListener('fullscreenchange',()=>{
    expand.textContent=document.fullscreenElement===views?'Exit fullscreen':'Fullscreen';
});
if(!document.fullscreenEnabled) expand.hidden=true;
copy.onclick=async()=>{
    const data=[columns,...rows.filter(r=>!filtered || picks.selected.has(r.id)).map(r=>r.data)];
    try {
        await navigator.clipboard.writeText(data.map(r=>r.join('\t')).join('\n'));
        copy.textContent='Copied';
    } catch { copy.textContent='Copy unavailable'; }
    setTimeout(()=>{ copy.textContent='Copy table'; },1800);
};
picks.observeTable(renderTable);
