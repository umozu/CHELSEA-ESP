// Run with Node from the CHELSEA-ESP root. No GUI, network or system clipboard.
const fs = require('node:fs'), assert = require('node:assert/strict');
class Element {
    constructor() {
        this.children=[]; this.attrs={}; this.dataset={}; this.styles=new Set();
        this.classList={toggle:(s,yes)=>yes?this.styles.add(s):this.styles.delete(s), remove:s=>this.styles.delete(s)};
        this.textContent=''; this.hidden=false; this.scrollTop=0; this.clientHeight=0; this.clientTop=0;
    }
    setAttribute(k,v){this.attrs[k]=v;}
    addEventListener(){}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;}
    querySelector(){return null;}
    closest(){return null;}
}
const fakeDocument={createElement:()=>new Element(),createDocumentFragment:()=>new Element(),fullscreenEnabled:false};
const workspace={}, panel=new Element(), parts=new Map();
panel.querySelector = s=>{if (!parts.has(s)) parts.set(s,new Element());return parts.get(s);};
const root={closest:()=>workspace,querySelector:()=>panel};
let copied='';
const nav={clipboard:{writeText:async s=>{copied=s;}}};
const read=f=>fs.readFileSync(f,'utf8');
const prepare=new Function('element','document','navigator','ResizeObserver','requestAnimationFrame','setTimeout',
    read('atom_selection.js')+'\n'+read('atom_table.js')+'\nreturn {picks, copy, clear, filter, count, orderBy, get rows(){return rows;}};');
const view=prepare(root,fakeDocument,nav,class {observe(){}},fn=>fn(),()=>{});
const {picks,copy,filter,clear}=view;
const atoms=[-.15,.25779,.39878,-.135,-.37157].map(q=>({q}));
const table={columns:['atom','element','q CHELPG (e)'], data:atoms.map((a,i)=>[i,'CNHOH'[i],a.q])};
const sums=[new Element(),new Element(),parts.get('.charge-sum')];
picks.bind('3d','a',()=>{},sums[0],atoms);
picks.setTable('a',table);
picks.bind('2d','a',()=>{},sums[1]);
const checkCopy=async expected=>{
    copied='';
    await copy.onclick();
    const records=copied.split('\n');
    assert.equal(records.shift(),table.columns.join('\t'));
    assert.deepEqual(records, expected.map(i=>table.data[i].join('\t')));
};
function ids(mask){return atoms.map((_,i)=>i).filter(i=>mask & (1<<i));}
function snapshot(){
    return JSON.stringify([view.count.textContent,filter.attrs['aria-pressed'],clear.disabled,sums.map(e=>e.textContent),
        view.rows.map(r=>[r.id,r.tr.styles.has('pinned'),r.button.attrs['aria-pressed']]),[...picks.selected]]);
}
(async()=>{
    let n=0;
    for(const direction of ['asc','desc']){
        view.orderBy(2);
        const order=[4,0,3,1,2];
        if(direction==='desc') order.reverse();
        assert.deepEqual(view.rows.map(r=>r.id),order);
        for(let mask=0;mask<32;mask++){
            picks.clear();
            if(mask) picks.toggleGroup(ids(mask));
            for(const filtered of (mask?[false,true]:[false])){
                if(filtered) filter.onclick();
                const expected=order.filter(i=>!filtered || picks.selected.has(i));
                const before=snapshot();
                for(let m=1;m<32;m++){
                    const group=ids(m);
                    picks.previewGroup(group);
                    assert.equal(snapshot(),before);
                    for(const r of view.rows) {
                        assert.equal(r.tr.styles.has('preview'),group.includes(r.id));
                        assert.equal(r.tr.hidden, !expected.includes(r.id)&&!group.includes(r.id));
                    }
                    await checkCopy(expected);
                    picks.previewGroup();
                    assert.equal(snapshot(),before);
                    assert.deepEqual(view.rows.filter(r=>!r.tr.hidden).map(r=>r.id),expected);
                    assert(!view.rows.some(r=>r.tr.styles.has('preview')));
                    n++;
                }
            }
        }
    }
    console.log(n,'cases passed with two sort directions, unfiltered and selected-only previews, and mocked Copy table');
    picks.clear(); picks.toggleAll(); picks.previewGroup([1,3]); picks.toggleGroup([1,3]);
    assert.equal(picks.preview.size,0);
    assert.equal(sums[2].textContent,'+0.1228 e');
    assert.equal(view.rows.filter(r=>r.tr.styles.has('pinned')).length,2);
    filter.onclick(); picks.previewGroup([0,2]);
    await checkCopy([1,3]);
    picks.previewGroup();
    for(const source of ['2d','3d','atoms']) {
        picks.inspect(source,0);
        const current=view.rows.filter(r=>r.tr.styles.has('current'));
        assert.deepEqual(current.map(r=>r.id),[0]);
        assert(!current[0].tr.hidden);
        picks.leave(source==='2d'?'3d':'2d');
        assert.equal(picks.current,0);
        assert.equal(sums[2].textContent,'+0.1228 e');
        await checkCopy([1,3]);
        picks.leave(source);
        assert(current[0].tr.hidden && !current[0].tr.styles.has('current'));
    }
    picks.inspect('2d',2);
    picks.clear(); assert.equal(sums[2].textContent,'');
    assert.equal(picks.current,null);
    assert(view.rows.every(r=>!r.tr.hidden && !r.tr.styles.has('preview') && !r.tr.styles.has('pinned')));
    picks.previewGroup([2]);picks.bind('3d','b',()=>{},sums[0],atoms);picks.setTable('b',table);
    assert(!picks.preview.size && !picks.selected.size);
    assert(view.rows.every(r=>!r.tr.styles.has('preview')&&!r.tr.styles.has('pinned')));
    console.log('Click, sum, filter, clear and result replacement passed');
    // Exposing the molecule adds labels, never selections. Existing map
    // preferences and picks survive a round trip through the bare 3D view.
    assert.equal(picks.mapMode,'types');
    assert.equal(picks.sceneMode,'none');
    picks.setLabelMode('numbers');
    picks.toggle(1);
    const before=snapshot();
    picks.setSurfaceHidden(true);
    assert.equal(picks.sceneMode,'numbers');
    assert.equal(picks.mapMode,'numbers');
    assert(atoms.every((_,i)=>picks.visible(i)));
    assert.equal(snapshot(),before);
    picks.setSurfaceHidden(false);
    assert.equal(picks.sceneMode,'numbers');
    assert.deepEqual(atoms.map((_,i)=>picks.visible(i)),[false,true,false,false,false]);
    assert.equal(snapshot(),before);
    picks.clear();
    picks.setSurfaceHidden(true);
    assert(!picks.mapAll && picks.sceneAll && picks.canSelectAll);
    picks.toggle(2); picks.toggle(2);
    assert(!picks.visible(2) && picks.visible(1) && !picks.visible(1,'2d'));
    picks.toggleAll();
    picks.setSurfaceHidden(true); // a style refresh must respect Hide all
    assert(!picks.sceneAll && !picks.selected.size);
    assert.equal(picks.sceneMode,'types');
    picks.setLabelMode('numbers');
    assert.equal(picks.sceneMode,'numbers');
    picks.toggleAll();
    picks.setSurfaceHidden(false);
    assert(picks.sceneAll && picks.mapAll); // explicit Show all persists
    picks.setSurfaceHidden(true);
    picks.selectAll();
    picks.clear();
    assert(!picks.active && !picks.sceneAll && !picks.mapAll && picks.sceneMode==='none');
    picks.setSurfaceHidden(false);
    picks.setSurfaceHidden(true);
    assert(picks.sceneAll && !picks.mapAll);
    picks.bind('3d','c',()=>{},sums[0],atoms);
    assert(!picks.sceneAll && picks.mapAll && picks.sceneMode==='none' && !picks.selected.size);
    picks.toggle(1);
    const choice=snapshot();
    for(const mode of ['numbers','types','none']) {
        picks.setLabelMode(mode);
        for(const hidden of [true,false]) {
            picks.setSurfaceHidden(hidden);
            assert.equal(picks.mapMode,mode);
            assert.equal(picks.sceneMode,mode);
            assert(picks.visible(1) && picks.mapAll);
            assert.equal(snapshot(),choice);
        }
    }
    picks.bind('3d','d',()=>{},sums[0],atoms);
    assert.equal(picks.mapMode,'none');
    picks.setSurfaceHidden(true);
    assert(picks.sceneAll && picks.sceneMode==='none');
    picks.toggleAll(); picks.toggleAll();
    assert(picks.sceneAll && picks.sceneMode==='none');
    picks.clear();
    assert.equal(picks.mapMode,'types');
    assert.equal(picks.sceneMode,'none');
    console.log('Automatic 3D labels, selection, manual overrides and surface restore passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
