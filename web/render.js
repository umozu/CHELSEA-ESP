const $ = id=>document.getElementById(id);
const views = Object.create(null);
function mount(id, setup) {
    const element=$(id), props={value:''};
    let update=()=>{};
    setup(element,props,(_,callback)=>{update=callback;});
    views[id]=value=>{ props.value=value; update(); };
}

const elementNames={C:'Carbon',N:'Nitrogen',H:'Hydrogen',O:'Oxygen',S:'Sulfur',F:'Fluorine',Cl:'Chlorine'};
const escapeText = value=>String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function signed(x, digits=4) {
    const s=Math.abs(x).toFixed(digits);
    return (Number(s)===0?'':x<0?'−':'+')+s;
}
function palette(value) {
    const colors=[[178,24,43],[239,138,98],[247,247,247],[103,169,207],[33,102,172]];
    const f=2*(1+Math.max(-1,Math.min(1,value))), k=Math.min(3,Math.floor(f));
    return colors[k].map((c,j)=>Math.round(c+(f-k)*(colors[k+1][j]-c)));
}
function tableData(d) {
    const multi=d.chargesAll.length>1;
    const columns=['atom','element','bonded to','q CHELPG (e)',
        ...(multi?['q mean over conformers (e)','SD over conformers (e)']:[]),
        'r1 env. count in training','r2 env. count in training','typical |error| (e)','flag'];
    const adjacent=d.q.map(()=>[]);
    for(const [i,j] of d.bonds) {
        adjacent[i].push(d.species[j]+j);
        adjacent[j].push(d.species[i]+i);
    }
    const data=d.q.map((q,i)=>{
        const [a,b]=d.counts[i];
        const bin=spec.stats.calibration.by_atom_r2_env_count.find(row=>b>row.count_lo_exclusive &&
            (row.count_hi_inclusive===null || b<=row.count_hi_inclusive));
        const qs=d.chargesAll.map(x=>x[i]), mean=qs.reduce((s,x)=>s+x,0)/qs.length;
        const sd=Math.sqrt(qs.reduce((s,x)=>s+(x-mean)**2,0)/qs.length);
        return [i,d.species[i],adjacent[i].join(' '),q,...(multi?[mean,sd]:[]),a,b,
                bin.atom_mae, a && b?'':'unseen environment'];
    });
    return {columns,data};
}

// Use a right-handed principal-axis frame. With the arrow enabled, project
// its full length horizontally for the initial view. User rotation is free.
function camera(xyz,dipole) {
    const unit=a=>a.map(x=>x/Math.hypot(...a));
    const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
    const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
    const matrix=[0,1,2].map(i=>[0,1,2].map(j=>xyz.reduce((s,p)=>s+p[i]*p[j],0)));
    const canonical=[[1,0,0],[0,1,0],[0,0,1]];
    function axis(normal) {
        let v=canonical.slice().sort((a,b)=>dot(a,normal)**2-dot(b,normal)**2)[0];
        v=v.map((x,i)=>x+.02*(i+1));
        for(let n=0;n<32;n++) {
            const u=matrix.map(row=>dot(row,v));
            const t=dot(u,normal);
            const next=u.map((x,i)=>x-t*normal[i]);
            if(Math.hypot(...next)<1e-9) return unit(cross(normal,canonical.find(a=>Math.abs(dot(a,normal))<.9)));
            v=unit(next);
        }
        return v;
    }
    const a=dipole && Math.hypot(...dipole)>=.005?unit(dipole):axis([0,0,0]);
    const b=axis(a);
    return [a,b,unit(cross(a,b))];
}

function updateScene(d) {
    const center=[0,1,2].map(j=>d.coords.reduce((s,p)=>s+p[j],0)/d.coords.length);
    const relative=p=>p.map((v,i)=>v-center[i]);
    const qmax=Math.max(.001,...d.q.map(Math.abs));
    const atoms=d.species.map((symbol,i)=>{
        const color=$('charge-colors').checked?palette(d.q[i]/qmax):
            spec.cpk[symbol].slice(1).match(/../g).map(x=>parseInt(x,16));
        return {symbol, q:d.q[i], p:relative(d.coords[i]), type:elementNames[symbol]+' ('+symbol+')',
            color, r:spec.radii[d.radii][symbol],ball:1.12*spec.ball[symbol],flagged:d.counts[i].includes(0)};
    });
    const dipole=$('dipole').checked?d.dipole:null;
    const scene={atoms,bonds:d.bonds,selectionKey:d.key,table:d.table,dipole,
        extrema:d.extrema.map(e=>({value:e.value,p:relative(e.p)})),axes:camera(atoms.map(a=>a.p),dipole),
        factor:spec.factor,limit:$('auto').checked?d.limit:Number($('limit').value),
        opacity:Number($('opacity').value),molecule:$('molecule').checked,dark:$('dark').checked};
    views.gl(JSON.stringify(scene));
}

function thumbnail(svg) {
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace(/^<\?xml[^>]*>\s*/,''));
}
function groupPanel(d) {
    const groups=d.art.groups;
    groups.sort((a,b)=>a.ring-b.ring || a.name.localeCompare(b.name) || a.atoms[0]-b.atoms[0]);
    if(!groups.length) return '<p class="hint">No recognized groups or aromatic rings.</p>';
    const seen=new Map();
    let rings=false;
    const cards=groups.map(g=>{
        const count=(seen.get(g.name)||0)+1;
        seen.set(g.name,count);
        const title=g.name+(groups.filter(x=>x.name===g.name).length>1?' '+count:'');
        const atoms=g.atoms.map(i=>d.species[i]+i).join(', ');
        const total=g.atoms.reduce((s,i)=>s+d.q[i],0);
        const head=g.ring && !rings?'<h4>Aromatic rings</h4>':'';
        rings=!!g.ring;
        return head+`<button type="button" class="group-card" aria-pressed="false" data-atoms="${g.atoms}"
            aria-label="${escapeText(title)}" title="${escapeText(atoms)}" disabled>
            <img alt="" src="${thumbnail(g.svg)}"><strong>${escapeText(title)}</strong>
            <span>${g.atoms.length} atom${g.atoms.length===1?'':'s'} · ${signed(total)} e</span></button>`;
    }).join('');
    return `<details class="group-picker" data-selection-key="${d.key}" open><summary>Functional groups</summary>
        <p>Hover to preview. Click to select the group and its hydrogens.</p>
        <div class="group-grid">${cards}</div></details>`;
}

// Label placement mirrors charge_map.py. Reserve every atom and leader line
// before committing the least flexible labels, expanding the drawing if needed.
function placeLabels(xy,radii,bonds,width,height,relax) {
    const options=xy.map(([x,y],i)=>{
        const list=[];
        for(const gap of [8,16,26,40,60]) {
            for(let k=0;k<24;k++) {
                const angle=Math.PI*k/12, dx=Math.cos(angle)*(26+radii[i]+gap), dy=Math.sin(angle)*(11+radii[i]+gap);
                const a=x+dx,b=y+dy;
                if(a<29 || b<14 || a>width-29 || b>height-14) continue;
                const dist=Math.hypot(dx,dy);
                let closest=dist, cost=dist, valid=true;
                for(let j=0;j<xy.length;j++) {
                    const u=Math.abs(xy[j][0]-a),v=Math.abs(xy[j][1]-b);
                    if(Math.max(u-26,0)**2+Math.max(v-11,0)**2<(radii[j]+7)**2) {valid=false;break;}
                    closest=Math.min(closest,Math.sqrt(u*u+v*v));
                }
                if(!valid) continue;
                for(const [j,l] of bonds) {
                    const [x1,y1]=xy[j], [x2,y2]=xy[l], nx=y1-y2, ny=x2-x1;
                    const side=(a-x1)*nx+(b-y1)*ny;
                    const crosses=Math.abs(a-(x1+x2)/2)<=Math.abs(ny)/2+30 &&
                        Math.abs(b-(y1+y2)/2)<=Math.abs(nx)/2+15 && Math.abs(side)<=30*Math.abs(nx)+15*Math.abs(ny);
                    const cuts=i!==j && i!==l && side*((x-x1)*nx+(y-y1)*ny)<0 &&
                        ((y1-y)*dx-(x1-x)*dy)*((y2-y)*dx-(x2-x)*dy)<0;
                    if(!relax && (crosses||cuts)) {valid=false;break;}
                    if(crosses) cost+=150;
                    if(cuts) cost+=80;
                }
                if(valid) list.push({a,b,score:cost+2*(dist-closest)});
            }
        }
        return list.sort((a,b)=>a.score-b.score);
    });
    const out=[];
    for(let j=0;j<xy.length;++j) {
        let i=-1;
        for(let k=0;k<xy.length;k++) if(!out[k] && (i<0 || options[k].length<options[i].length)) i=k;
        if(!options[i].length) return null;
        const {a,b}=options[i][0];
        out[i]=[a,b];
        for(let k=0;k<xy.length;k++) if(!out[k]) options[k]=options[k].filter(p=>Math.abs(a-p.a)>=55||Math.abs(b-p.b)>=25);
    }
    return out;
}

function chargeDrawing(d) {
    const original=d.art.xy, radii=d.species.map(s=>s==='H'?12:16);
    const lo=[0,1].map(k=>Math.min(...original.map(p=>p[k])));
    const hi=[0,1].map(k=>Math.max(...original.map(p=>p[k])));
    let xy,labels,w,h,tx,ty,zoom;
    for(let step=0;step<6;step++) {
        zoom=1.15**step;
        w=Math.max(812,Math.ceil((hi[0]-lo[0])*zoom)+118);
        h=Math.max(534,Math.ceil((hi[1]-lo[1])*zoom)+118);
        tx=(w-zoom*(hi[0]+lo[0]))/2;
        ty=(h-zoom*(hi[1]+lo[1]))/2;
        xy=original.map(([x,y])=>[tx+x*zoom,ty+y*zoom]);
        labels=placeLabels(xy,radii,d.bonds,w,h,step===5);
        if(labels) break;
    }
    if(!labels) {
        labels=xy.map((_,i)=>[w+30,16+i*26]);
        w+=60; h=Math.max(h,xy.length*26+6);
    }
    const qmax=Math.max(.001,...d.q.map(Math.abs));
    const wires=[],nodes=[];
    for(const [i,[x,y]] of xy.entries()) {
        const q=d.q[i], [lx,ly]=labels[i], r=radii[i], symbol=d.species[i];
        const name=elementNames[symbol], color=palette(q/qmax);
        wires.push(`<line data-atom="${i}" x1="${x}" y1="${y}" x2="${lx}" y2="${ly}"/>`);
        nodes.push(`<g class="site ${q<0?'negative':'positive'}${d.counts[i].includes(0)?' unseen':''}"
            data-atom="${i}" data-type="${name} (${symbol})" data-q="${signed(q)}"
            tabindex="0" role="button" aria-pressed="false" aria-label="${name}, atom ${i}, charge ${signed(q)} e">
          <g transform="translate(${x} ${y})">
            <circle r="${r}" fill="#fffefa"/><circle class="disc" r="${r}" fill="rgb(${color})" fill-opacity=".68"/>
            <text class="symbol" y=".34em">${symbol}</text><text class="number" y=".34em">${i}</text>
            <circle r="${r+3}" class="pin-outline"/><circle r="${r+3}" class="target"/>
          </g>
          <g class="value" transform="translate(${lx} ${ly})">
            <rect x="-26" y="-11" width="52" height="22" rx="6"/>
            <text class="short-charge" y=".34em">${signed(q,3)}</text>
            <text class="pin-charge" y=".34em" textLength="44" lengthAdjust="spacingAndGlyphs">${signed(q)}</text>
          </g></g>`);
    }
    // Only import paths emitted for bonds, never the user's SMILES or SVG markup.
    const paths=(d.art.drawing.match(/<path class='bond-[^>]+\/>/g)||[]).join('').replaceAll('#000000','#706e62');
    return `<section class="charge-map" data-selection-key="${d.key}">
        <div class="map-tools">
          <button data-mode="charges" aria-pressed="false">Show all charges</button>
          <button data-mode="numbers">Atom numbers</button>
          <div class="selection-tools"><button data-mode="select" disabled>Select all</button><button data-mode="clear" disabled>Clear all</button></div>
          <output class="charge-sum" aria-label="Selected CHELPG charge sum"></output>
          <div class="zoom-tools"><button data-zoom="out" aria-label="Zoom out">−</button><button data-zoom="fit">Fit</button><button data-zoom="in" aria-label="Zoom in">+</button></div>
        </div>
        <div class="map-window"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="group" aria-label="CHELPG charges with explicit hydrogens">
          <g transform="translate(${tx} ${ty}) scale(${zoom})">${paths}</g>
          <g class="leaders">${wires.join('')}</g>${nodes.join('')}
        </svg></div><span class="map-pop" hidden></span>
        <div class="atom-info" aria-live="polite">
          <span>Atom type<strong data-field="type">—</strong></span>
          <span>Atom number<strong data-field="atom">—</strong></span>
          <span>CHELPG charge<strong data-field="q">—</strong></span>
        </div>
        <div class="map-key"><span class="negative">Negative</span><span class="positive">Positive</span>
          ${d.counts.some(c=>c.includes(0))?'<span class="flag-key">Unseen environment</span>':''}
          <span>Charges in e · Hover to inspect · Click to pin or unpin</span></div></section>`;
}
