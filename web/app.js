let current=null, worker=null, ready=false, busy=false, batchActive=false, serial=0;
let rows=[], total=0, previewIndex=-1, autoExample=true;
let resolved=null;
const titleCase=s=>s.charAt(0).toUpperCase()+s.slice(1);
const exampleFor=s=>spec.examples.find(ex=>ex.smiles===s);
const lookup=mountNameSearch($('lookup'),record=>{
    resolved=record;
    $('smiles').value=record.smiles;
    $('examples').value='';
    autoExample=false;
    switchTab($('tab-surface'));
    if(ready) predict();
},spec.examples);
function resetName() {
    resolved=null;
    lookup.cancel(true);
}
function switchTab(button) {
    if(button.id==='tab-batch') lookup.interrupt();
    for (const tab of button.parentElement.querySelectorAll('[role="tab"]')) {
        const active=tab===button;
        tab.setAttribute('aria-selected',String(active));
        tab.tabIndex=active?0:-1;
        $(tab.getAttribute('aria-controls')).hidden=!active;
    }
}
for (const bar of document.querySelectorAll('[role="tablist"]')) {
    const tabs=Array.from(bar.querySelectorAll('[role="tab"]'));
    tabs.forEach((tab,i)=>{
        tab.onclick=()=>switchTab(tab);
        tab.onkeydown=e=>{
            const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
            if(!(e.key in next)) return;
            e.preventDefault();
            switchTab(tabs[next[e.key]]);
            tabs[next[e.key]].focus();
        };
    });
}
$('more').onclick=()=>{ $('about').open=true; };
if(location.hash==='#about') $('about').open=true;
for(const item of spec.examples) $('examples').add(new Option(titleCase(item.name),item.smiles));
$('examples').value=$('smiles').value;
$('examples').onchange=()=>{
    resetName();
    $('smiles').value=$('examples').value;
    if(!$('smiles').value) $('smiles').focus();
    message('');
};
$('smiles').oninput=()=>{
    resetName();
    $('examples').value=exampleFor($('smiles').value.trim())?.smiles || '';
    message('');
};
$('smiles').onkeydown=e=>{
    if(e.key==='Enter' && !e.shiftKey) {
        e.preventDefault();
        $('predict').click();
    }
};
$('load-examples').onclick=()=>{
    $('list').value=spec.examples.map(x=>x.smiles+' '+titleCase(x.name)).join('\n');
    $('file').value='';
    message('');
};
$('file').onchange=async ()=>{
    const file=$('file').files[0];
    if(!file) return;
    if(file.size>1000000) {
        $('file').value='';
        message('Choose a text file smaller than 1 MB.',true);
        return;
    }
    try {
        $('list').value=await file.text();
        message('File loaded. You can edit the list before running.');
    } catch { message('Could not open this file.',true); }
};
$('list').oninput=()=>{$('file').value='';message('');};

function message(text,error=false) {
    $('message').textContent=text;
    $('message').classList.toggle('error',error);
}
function setBusy(value,isBatch=false) {
    busy=value;
    lookup.setBusy(busy);
    batchActive=value && isBatch;
    for(const id of ['predict','run']) $(id).disabled=!ready || busy;
    $('predict').textContent=busy && !isBatch?'Predicting…':'Predict charges & ESP';
    $('run').textContent=batchActive?'Running batch…':'Run batch';
    $('stop').hidden=!batchActive;
    $('stop').disabled=false;
    for(const id of ['load-examples','file','list','smiles','examples','radii','nconf','grid'])
        $(id).disabled=busy;
    for(const el of $('rows').children) el.disabled=busy;
    $('viewer').setAttribute('aria-busy',String(busy));
}
function resetDisplay(title,note,loading=true) {
    current=null;
    $('result').hidden=true;
    $('views').hidden=true;
    $('wait').hidden=false;
    $('wait-title').textContent=title;
    $('wait-note').textContent=note;
    $('wait').classList.toggle('static',!loading);
    $('groups').replaceChildren();
    views.groups('');
    $('map').replaceChildren();
    views.gl('{"atoms":[]}');
}
function fail(text, fatal=false) {
    if(fatal) {
        ready=false;
        $('retry').hidden=false;
        worker?.terminate();
    }
    setBusy(false);
    message(text,true);
    resetDisplay(fatal?'CHELSEA could not start':'No prediction',fatal?
        'Reload in a current browser with WebAssembly enabled.':'Check the input or select an example molecule.',false);
}
$('retry').onclick=()=>location.reload();
function predict() {
    if(!ready || busy) return;
    lookup.interrupt();
    const smiles=$('smiles').value.trim();
    const match=resolved?.smiles===smiles?resolved:null;
    const name=match?.name || titleCase(exampleFor(smiles)?.name||'Prediction');
    const nconf=Number($('nconf').value);
    if(!Number.isInteger(nconf) || nconf<1 || nconf>50) {
        $('nconf').closest('details').open=true;
        $('nconf').focus();
        message('Use a whole number of conformers from 1 to 50.',true); return;
    }
    if(!smiles) {fail('Enter a SMILES string.');return;}
    setBusy(true);
    message('');
    resetDisplay('Predicting charges & ESP',nconf>1?'Optimizing up to '+nconf+' conformers':'Generating the 3D structure');
    worker.postMessage({type:'predict',item:{smiles,name,lookup:!!match,cid:match?.cid},
        settings:{nconf,spacing:+$('grid').value,radii:$('radii').value}});
}
$('predict').onclick=predict;
$('run').onclick=()=>{
    if(!ready || busy) return;
    lookup.interrupt();
    let items;
    try {items=parseBatch($('list').value);} catch(e) {message(e.message,true);return;}
    total=items.length; rows=[]; previewIndex=-1;
    $('rows').replaceChildren();
    $('progress').textContent='Starting…';
    $('batch-results').hidden=false;
    $('batch-csv').disabled=$('batch-sdf').disabled=true;
    message('');
    resetDisplay('Running batch','The first successful result will open here.');
    setBusy(true,true);
    worker.postMessage({type:'batch',items,settings:{spacing:.25,radii:'cosmo'}});
};
$('stop').onclick=()=>{
    $('stop').disabled=true;
    worker.postMessage({type:'stop'});
};
$('batch-csv').onclick=()=>saveBatch(rows,'csv');
$('batch-sdf').onclick=()=>saveBatch(rows,'sdf');
function status(level) {
    return `<span class="status ${level}">${{'in-domain':'In domain','out-of-domain':'Out of domain',borderline:'Borderline',rejected:'Rejected'}[level]}</span>`;
}
function selectRow(index) {
    previewIndex=index;
    for(const [j,el] of Array.from($('rows').children).entries()) el.setAttribute('aria-pressed',String(index===j));
}
function addRow(row) {
    const index=rows.push(row)-1, button=document.createElement('button');
    const label=row.name || row.smiles || 'Row '+(index+1);
    button.disabled=true;
    button.setAttribute('aria-pressed','false');
    button.title=row.error || row.smiles;
    button.innerHTML=`<span>${escapeText(label)}</span><span>${row.error?'—':row.moment.toFixed(2)}</span>${status(row.level)}`;
    button.onclick=()=>{
        if(busy) return;
        selectRow(index);
        if(row.error) {fail(row.error);return;}
        message('');
        setBusy(true);
        worker.postMessage({type:'show',index});
    };
    $('rows').append(button);
    const progress=rows.length+' of '+total+' processed';
    $('progress').textContent=progress;
    $('wait-note').textContent=progress;
}
function summaryPanel(d) {
    const metric=(kind,title,n,unit)=>`<div class="${kind}"><span>${title}</span><strong>${n}</strong><small>${unit}</small></div>`;
    const image=(label,svg)=>`<figure><img src="${thumbnail(svg)}" alt="${label}"><figcaption>${label}</figcaption></figure>`;
    return `<h2 class="result-name">${escapeText(d.name||'Prediction')}</h2>
        <div class="metrics">
            ${metric('low','V<sub>min</sub>',signed(d.extrema[0].value,1),'kcal/mol')}
            ${metric('high','V<sub>max</sub>',signed(d.extrema[1].value,1),'kcal/mol')}
            ${metric('moment','Dipole',d.moment.toFixed(2),'D')}
        </div>
        <div class="identity">${status(d.level)}<span>${d.desc.mw.toFixed(1)} Da · ${d.desc.n_heavy} heavy atoms</span></div>
        ${d.nconf>1?'<p class="hint">Lowest-energy conformer of '+d.energies.length+' shown.</p>':''}
        ${d.notes.concat(d.warnings).map(s=>'<p class="notice">'+escapeText(s)+'</p>').join('')}
        <details class="nearest"><summary>See nearest training molecule</summary>
          <div class="match-score">Morgan similarity <strong>${d.similarity.toFixed(3)} Tanimoto</strong></div>
          <div class="structures">${image('Query',d.art.query)}${image('Nearest match',d.art.neighbor)}</div>
          <code>${escapeText(d.neighbors[0].smiles)}</code>
        </details>`;
}
function statistics(d) {
    const {range,bins}=d.histogram, peak=Math.max(...bins), s=d.stats;
    const extreme=e=>signed(e.value,2)+' kcal/mol · '+d.species[e.owner]+e.owner;
    const rows=[['Minimum ESP',extreme(d.extrema[0])],['Maximum ESP',extreme(d.extrema[1])],
        ['Exposed surface points',d.points.length.toLocaleString()],['Dipole magnitude',d.moment.toFixed(3)+' D'],
        ['Mesh surface area',s.area_A2.toFixed(2)+' Å²'],
        ['Positive / negative area',s.area_pos_A2.toFixed(1)+' / '+s.area_neg_A2.toFixed(1)+' Å²'],
        ['Mean ESP, positive / negative',signed(s.V_pos_mean,2)+' / '+signed(s.V_neg_mean,2)+' kcal/mol'],
        ['σ²₊ / σ²₋ / σ² total',[s.sigma2_pos,s.sigma2_neg,s.sigma2_tot].map(v=>v.toFixed(1)).join(' / ')+' (kcal/mol)²'],
        ['Balance ν',s.nu_balance.toFixed(3)],['Average deviation Π',s.Pi_avg_dev.toFixed(2)+' kcal/mol']];
    const bars=bins.map((b,i)=>{
        const h=120*b/peak, x=12+i*12;
        return `<rect x="${x}" y="${126-h}" width="11" height="${h}" fill="rgb(${palette((i-23.5)/24)})">
            <title>${((i-24)*range/24).toFixed(1)} to ${((i-23)*range/24).toFixed(1)} kcal/mol · ${b.toFixed(2)} Å²</title></rect>`;
    }).join('');
    return `<h2>Surface area by electrostatic potential</h2>
        <svg class="histogram" viewBox="0 0 600 160" role="img" aria-label="Area-weighted distribution of the surface ESP">
          ${bars}<path d="M12 127H588" stroke="#b3ac98"/>
          <text x="12" y="148">−${range}</text><text x="300" y="148" text-anchor="middle">0 kcal/mol</text>
          <text x="588" y="148" text-anchor="end">+${range}</text>
        </svg>
        <dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
        <p class="hint">Extrema use 200 golden-spiral points per atom with ${d.radii==='cosmo'?'COSMO':'Bondi'} radii, retaining only exposed points. Area-weighted statistics use a ${d.spacing} Å mesh. The display uses an analytic surface.</p>`;
}
function showResult(d,index) {
    d.key='molecule-'+(++serial);
    d.table=tableData(d);
    current=d;
    selectRow(index);
    $('summary').innerHTML=summaryPanel(d);
    $('groups').innerHTML=groupPanel(d);
    $('stats').innerHTML=statistics(d);
    $('file-caption').textContent=(d.name||'Prediction')+' · '+d.canonical;
    $('map').innerHTML=chargeDrawing(d);
    $('result').hidden=false;
    $('wait').hidden=true;
    $('views').hidden=false;
    updateScene(d);
    views.map('');
    views.groups('');
    const glError=$('gl').querySelector('.gl-status');
    if(!glError.hidden && /WebGL|not available|unavailable|failed/i.test(glError.textContent)) {
        switchTab($('tab-depict'));
        message('3D needs WebGL 2. You can still use the 2D map, atom table and downloads.',true);
    }
    if(!autoExample && matchMedia('(max-width:850px)').matches) $('viewer').scrollIntoView({block:'start'});
    autoExample=false;
}
function showPreview({drawing,name,reason}) {
    selectRow(null);
    switchTab($('tab-surface'));
    $('wait').hidden=true;
    $('views').hidden=false;
    views.gl(JSON.stringify({...drawing,name,reason,preview:true,selectionKey:'preview-'+(++serial)}));
    if(matchMedia('(max-width:850px)').matches) $('viewer').scrollIntoView({block:'start'});
}
for(const id of ['dipole','molecule','charge-colors','dark','opacity','auto','limit']) {
    $(id).oninput=()=>{
        $('limit').disabled=$('auto').checked;
        $('limit-label').textContent='±'+$('limit').value+' kcal/mol';
        $('opacity-label').textContent=Math.round(100*$('opacity').value)+'%';
        if(current) updateScene(current);
    };
}
for(const b of document.querySelectorAll('[data-file]')) b.onclick=()=>{if(current) saveMolecule(current,b.dataset.file);};

function receive({data}) {
    try {
        if(data.type==='ready') {
            ready=true;
            setBusy(false);
            if(!$('single').hidden && !lookup.pending && (resolved ||
               (!$('compound-name').value && $('smiles').value===spec.examples[0].smiles))) predict();
            else resetDisplay('Ready to predict','Search by name, paste a SMILES or choose an example.',false);
        }
        if(data.type==='row') addRow(data.row);
        if(data.type==='preview') { showPreview(data); setBusy(false); }
        if(data.type==='result') {
            showResult(data.d,data.index);
            if(!batchActive) setBusy(false);
        }
        if(data.type==='complete') {
            const n=rows.filter(x=>!x.error).length;
            setBusy(false);
            $('progress').textContent=(data.stopped?'Stopped · ':'')+n+' of '+rows.length+' predicted';
            $('batch-csv').disabled=rows.length===0;
            $('batch-sdf').disabled=n===0;
            if(!n) resetDisplay('No predictions','Select a rejected row to see its reason.',false);
        }
        if(data.type==='error' || data.type==='fatal') fail(data.message,data.type==='fatal');
    } catch(e) {console.error(e);fail('Could not display this result. Reload to retry.',true);}
}
try {
    if(!window.Worker || !window.WebAssembly || !window.DecompressionStream || !crypto.subtle)
        throw Error('Use a current browser with WebAssembly, gzip and HTTPS support.');
    worker=new Worker('worker.js?v='+document.documentElement.dataset.build);
    worker.onmessage=receive;
    worker.onerror=()=>fail('The chemistry worker stopped. Please reload the page.',true);
} catch(e) {fail(e.message,true);}
