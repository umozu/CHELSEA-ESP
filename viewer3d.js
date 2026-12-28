// Orthographic camera, +z toward the viewer. Distances are in angstroms.
// Solve the front intersection analytically. One composite per pixel avoids
// order-dependent alpha blending and needs no lower-detail mesh while dragging.
const vertex = `#version 300 es
void main() {
    vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
    gl_Position = vec4(p, 0.0, 1.0);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 spheres[64], balls[64];  // center + shell radius, RGB + atom radius
uniform vec4 charge[16];              // four signed charges per vector
uniform ivec4 edges[48];              // two pairs of atom indices per vector
uniform int n, m;
uniform vec2 origin;
uniform float scale, opacity, factor;
uniform vec3 background;
uniform bool molecule;
out vec4 pixel;

vec3 palette(float v) {
    vec3 lo = vec3(178,24,43), midlo = vec3(239,138,98), zero = vec3(247);
    vec3 midhi = vec3(103,169,207), hi = vec3(33,102,172);
    float x = clamp(v, -1., 1.) * 2.;
    return (x < -1. ? mix(lo,midlo,x+2.) : x < 0. ? mix(midlo,zero,x+1.) :
            x < 1. ? mix(zero,midhi,x) : mix(midhi,hi,x-1.)) / 255.;
}
vec3 shade(vec3 rgb, vec3 normal, bool surface) {
    vec3 light = normalize(vec3(-.48,.67,.89));
    float diffuse = max(0.,dot(normal,light));
    float highlight = max(0.,dot(normal,normalize(light + vec3(0,0,1))));
    if (surface) return rgb*(.66+.34*diffuse) + .13*pow(highlight,24.);
    return rgb*(.48+.52*diffuse) + .42*pow(highlight,30.);
}
void main() {
    vec2 xy = (gl_FragCoord.xy - origin)/scale;
    float shell = -1e4, front = -1e4;
    vec3 normal = vec3(0), solid = background;
    for (int i=0; i<n; i++) {
        vec4 a = spheres[i];
        vec2 d = xy-a.xy;
        float d2 = dot(d,d), h = a.w*a.w - d2;
        if (h>0.) shell = max(shell, a.z+sqrt(h));
        float r = balls[i].w;
        if (molecule && d2<r*r) {
            float dz = sqrt(r*r-d2);
            if (a.z+dz>front) {
                front = a.z+dz;
                normal = vec3(d,dz)/r;
                solid = balls[i].rgb;
            }
        }
    }
    // A structure-only drawing has no ESP shell. A pixel outside the atom
    // spheres can still lie on a bond between them.
    if (opacity>0. && shell < -1e3) { pixel = vec4(background,1.); return; }
    if (molecule) {
        // Front root of a cylinder along the 3D bond, clipped at the atom centers.
        for (int i=0; i<m; i++) {
            ivec2 pair = i%2==0 ? edges[i/2].xy : edges[i/2].zw;
            vec3 a = spheres[pair.x].xyz, v = spheres[pair.y].xyz-a;
            vec2 w = xy-a.xy;
            float proj = max(1.e-9, dot(v.xy,v.xy));
            float t = dot(w,v.xy)/proj;
            vec2 d = w - t*v.xy;
            float h2 = .0121 - dot(d,d);
            if (h2<=0.) continue;
            float dz = sqrt(h2*dot(v,v)/proj);
            float z = a.z+t*v.z + dz;
            float u = t + dz*v.z/dot(v,v);
            if (u>=0. && u<=1. && z>front) {
                front = z;
                normal = normalize(vec3(xy,z) - (a+u*v));
                solid = vec3(.61,.62,.63);
            }
        }
        if (front > -1e3) solid = shade(solid,normal,false);
    }
    if (opacity>0.) {
        vec3 hit = vec3(xy,shell), grad = vec3(0.);
        float esp = 0.;
        for (int j=0; j<n; j++) {
            vec3 d = hit-spheres[j].xyz;
            float dist = length(d);
            esp += charge[j/4][j%4] / dist;
            // Blend lighting normals near sphere seams, never move the sampled point.
            grad += (1.-smoothstep(.0,.13,dist-spheres[j].w))*d/dist;
        }
        vec3 shellColor = shade(palette(esp*factor),normalize(grad),true);
        solid = mix(solid,shellColor,opacity);
    }
    pixel = vec4(solid,1.);
}`;

const find = selector => element.querySelector(selector);
const root = find('.viewer3d'), frame = find('.gl-frame');
const previewLayer = find('.gl-preview');
const canvas = find('.gl-model'), overlay = find('.gl-notes'), ctx = overlay.getContext('2d');
const linkLayer = find('.gl-link'), highlight = find('.gl-highlight'), chargeFocus = find('.gl-charge-focus');
const status = find('.gl-status'), tip = find('.map-pop');
const fields = root.querySelectorAll('.atom-info strong');
const action = key => find('[data-action="' + key + '"]');
const atomLabels = bindAtomLabels(find('.atom-labels'));
const normalHint = find('.gl-hint').textContent, normalLabel = canvas.getAttribute('aria-label');
// A preview has coordinates and element colors only. Keep it entirely
// outside the charge, ESP and atom-selection paths.
function previewScene(data) {
    const {coords=[],species=[],bonds=[]}=data.geometry || {};
    const center=[0,1,2].map(j=>coords.reduce((s,p)=>s+p[j],0)/(coords.length || 1));
    const colors={H:[232,230,218],C:[75,77,83],N:[57,97,206],O:[211,58,53],F:[117,189,104],
        Cl:[49,167,73],S:[226,180,40],P:[233,131,44],Br:[153,57,35],I:[126,74,167],
        B:[228,155,151],Si:[203,165,115]};
    const atoms=species.map((symbol,i)=>({
        p:coords[i].map((x,j)=>x-center[j]),symbol,type:symbol,color:colors[symbol] || [140,136,130],
        ball:symbol==='H' ? .24 : symbol==='C' ? .38 : .4, r:0
    }));
    return {...data,atoms,bonds,axes:[[1,0,0],[0,1,0],[0,0,1]],molecule:true,limit:1,factor:0};
}
function previewMode(drawing) {
    root.classList.toggle('drawing-only',drawing);
    find('.structure-image').hidden=!drawing;
    action('geometry').setAttribute('aria-pressed',String(!drawing));
    action('drawing').setAttribute('aria-pressed',String(drawing));
    clearHover();
    if(!drawing) redraw();
}
action('geometry').onclick=()=>previewMode(false);
action('drawing').onclick=()=>previewMode(true);
const gl = canvas.getContext('webgl2', {alpha:false, antialias:false, preserveDrawingBuffer:true, depth:false});
const dot = (a,b) => a.reduce((s,v,j)=>s+v*b[j],0);
const plus = (a,b,t) => a.map((v,j)=>v + t*b[j]);
const unit = v => v.map(x=>x/Math.hypot(...v));
const clamp = (v,lo,hi) => Math.max(lo, Math.min(hi,v));
const signed = (q, digits=4) => (q < 0 ? '−' : '+') + Math.abs(q).toFixed(digits);
const rotate = p => basis.map(axis => dot(axis,p));
const screen = p => [cx+p[0]*scale, cy-p[1]*scale];
let model, basis, points, arrow, uniforms, width, height, cx, cy, scale, ratio;
let surface=true, zoom=1, drag=null, request=0, panX=0, panY=0;
// The Atoms tab reuses this camera and canvas. Fit a bare molecule there
// without changing the surface, charge visibility, zoom or pan controls.
const showSurface=()=>surface && !picks.comparing;
const showBalls=()=>picks.comparing || model.molecule;
const selected=picks.selected;
const labelHits=[], chargeLinks=new Map(), occupied=[], offsets=new Map();
let error = '';
function initGL() {
    if (!gl) throw Error('Enable WebGL 2 in your browser to use the 3D viewer.');
    const program = gl.createProgram();
    for (const [kind,code] of [[gl.VERTEX_SHADER, vertex],[gl.FRAGMENT_SHADER,fragment]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, code);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    uniforms = {};
    for (const name of ['origin','scale','background','opacity','factor','molecule','n','m',
                         'spheres','balls','charge','edges']) {
        uniforms[name] = gl.getUniformLocation(program,name);
    }
    error = '';
}
function setup() {
    try { initGL(); }
    catch(e) { error = e.message; }
}
function renderModel() {
    const u = uniforms;
    const bg = model.dark ? [21/255,26/255,32/255] : [1,254/255,250/255];
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(...bg,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3fv(u.background,bg);
    gl.uniform2f(u.origin,cx*ratio,canvas.height-cy*ratio);
    gl.uniform1f(u.scale,scale*ratio);
    gl.uniform1f(u.opacity,showSurface() ? model.opacity : 0);
    gl.uniform1f(u.factor,model.factor/model.limit);
    gl.uniform1i(u.molecule,showBalls());
    gl.uniform1i(u.n,points.length);
    gl.uniform1i(u.m,model.bonds.length);
    gl.uniform4fv(u.spheres,points.flatMap((p,i)=>[...p,model.atoms[i].r]));
    gl.uniform4fv(u.balls,model.atoms.flatMap(a=>[...a.color.map(x=>x/255),a.ball]));
    const q = new Float32Array(64), edges = new Int32Array(192);
    if(!model.preview) q.set(model.atoms.map(a=>a.q));
    edges.set(model.bonds.flat());
    gl.uniform4fv(u.charge,q);
    gl.uniform4iv(u.edges,edges);
    // Limit the shader to the projected bounds, especially for long, thin structures.
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    const r=Math.max(...model.atoms.map(a=>showSurface()?a.r:a.ball))+.05;
    const x=(cx+(Math.min(...xs)-r)*scale)*ratio;
    const y=canvas.height-(cy-(Math.min(...ys)-r)*scale)*ratio;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(Math.floor(x),Math.floor(y),Math.ceil((Math.max(...xs)-Math.min(...xs)+2*r)*scale*ratio)+2,
               Math.ceil((Math.max(...ys)-Math.min(...ys)+2*r)*scale*ratio)+2);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disable(gl.SCISSOR_TEST);
}

// Overlay is drawn at the same resolution as the model and included in PNGs.
function line(a,b,color,w=1,pen=ctx) {
    pen.strokeStyle=color; pen.lineWidth=w; pen.beginPath();
    pen.moveTo(...a); pen.lineTo(...b); pen.stroke();
}
function chip(x,y,text,ink,bg,w,picked=false) {
    ctx.fillStyle=bg; ctx.beginPath(); ctx.roundRect(x-w/2,y-10,w,20,6); ctx.fill();
    if(picked) { ctx.lineWidth=1.3; ctx.strokeStyle='#a47811'; ctx.stroke(); }
    ctx.fillStyle=ink; ctx.fillText(text,x,y+.5);
}
// Test a connector against a label's two axes and the connector's normal.
// Prefer positions where neither label hides the other's line to its atom.
function crossesLabel(ax,ay,bx,by,x,y,w) {
    const dx=bx-ax, dy=by-ay;
    return Math.abs(2*x-ax-bx)<Math.abs(dx)+w && Math.abs(2*y-ay-by)<Math.abs(dy)+20 &&
        Math.abs((x-ax)*dy-(y-ay)*dx)<Math.abs(dy)*w/2+Math.abs(dx)*10;
}
function drawRings(centers) {
    if(!showBalls()) return;
    centers.forEach((p,i)=>{
        const atom=model.atoms[i], r=atom.ball*scale;
        if(atom.flagged) {
            ctx.strokeStyle='#d62a98'; ctx.lineWidth=2; ctx.beginPath();
            ctx.arc(...p,r+2,0,2*Math.PI); ctx.stroke();
        }
        if(selected.has(i)) {
            ctx.beginPath(); ctx.arc(...p,r+(picks.comparing?2:4),0,2*Math.PI);
            ctx.strokeStyle='#735113'; ctx.lineWidth=picks.comparing?3:5; ctx.stroke();
            ctx.strokeStyle='#ffda51'; ctx.lineWidth=picks.comparing?2:3; ctx.stroke();
        }
    });
}
function notes() {
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineCap='round';
    ctx.font='600 12px "Segoe UI",sans-serif';
    const ink=model.dark?'#f3f1e6':'#373627';
    const bg=model.dark?'#222932ed':'#fffef9f5';
    const reserve=surface ? 56 : 0;
    const centers=points.map(screen);
    const tags=[], leaders=[], onBall=[], displaced=new Set();
    labelHits.length=occupied.length=0;
    chargeLinks.clear();
    if(picks.comparing) return drawRings(centers);
    // Keep the dipole arrowhead clear of all labels at any camera angle.
    if(arrow) occupied.push([...screen(rotate(arrow[1])),32]);
    // Project the anchors with the molecule, then draw upright in screen space.
    // Give the front atom its center. Move crowded labels onto short leaders.
    const name=i=>picks.sceneMode==='numbers' ? String(i) : model.atoms[i].symbol;
    if(model.molecule && picks.sceneMode!=='none') {
        const order=points.map((_,i)=>i).sort((a,b)=>points[b][2]-points[a][2]);
        for(const i of order) {
            const [x,y]=centers[i], w=name(i).length===1 ? 15 : 22;
            if(x<0 || x>width || y<0 || y>height) continue;
            if(x<w/2 || x>width-reserve-w/2 || y<10 || y>height-10 ||
               occupied.some(([u,v,b])=>Math.abs(x-u)<(w+b)/2 && Math.abs(y-v)<18)) {
                displaced.add(i);
                continue;
            }
            occupied.push([x,y,w]);
            onBall.push(i);
            labelHits.push([x,y,w,i]);
        }
    }
    // Fit each label in a free space close to its projected atom.
    function callout(pos,r,text,color,fill,w,index=null) {
        const [px,py]=pos;
        if(px<0 || px>width || py<0 || py>height) return;
        let best=Infinity, pair;
        const angle=Math.atan2(py-cy,px-cx);
        const previous=offsets.get(index);
        const overlaps=(x,y)=>occupied.some(([u,v,b])=>Math.abs(x-u)<(w+b)/2+2 && Math.abs(y-v)<23);
        for(let step=0;step<18;step++) {
            for(let j=0;j<16;j++) {
                const a=angle+j*Math.PI/8;
                const x=clamp(px+Math.cos(a)*(r+w/2+6+step*15),w/2+3,width-reserve-w/2-3);
                const y=clamp(py+Math.sin(a)*(r+17+step*15),13,height-13);
                let cost=Math.hypot(x-px,y-py)+9*(1-Math.cos(a-angle));
                // Favor the same side of the atom across consecutive frames.
                if(previous) cost+=.28*Math.hypot(x-px-previous[0],y-py-previous[1]);
                if(Math.abs(x-px)<w/2+5 && Math.abs(y-py)<15) cost+=1000;
                if(cost>=best) continue;
                if(overlaps(x,y)) cost+=2000;
                if(cost>=best) continue;
                if(model.molecule) for(let k=0;k<centers.length;k++) {
                    const rad=scale*model.atoms[k].ball;
                    if(Math.abs(x-centers[k][0])<w/2+rad && Math.abs(y-centers[k][1])<11+rad) cost+=170;
                }
                if(cost>=best) continue;
                for(const [u,v,b] of occupied) {
                    if((u!==px || v!==py) && crossesLabel(px,py,x,y,u,v,b)) cost+=b<26?20:44;
                }
                for(const [u,v,s,t] of leaders) {
                    if(crossesLabel(u,v,s,t,x,y,w)) cost+=44;
                }
                if(cost<best) { best=cost; pair=[x,y]; }
            }
            if(best<step*15+15) break;
        }
        // On narrow screens the closest free space can be outside the radial search.
        if(best>=2000) {
            for(let y=12;y<=height-12;y+=6) for(let x=w/2+3;x<=width-reserve-w/2-3;x+=6) {
                const distance=Math.hypot(x-px,y-py);
                if(distance<best && !overlaps(x,y)) { best=distance; pair=[x,y]; }
            }
        }
        occupied.push([...pair,w]);
        const picked=selected.has(index);
        if(index!==null) {
            labelHits.push([...pair,w,index]);
            offsets.set(index,[pair[0]-px,pair[1]-py]);
            if(picks.visible(index)) chargeLinks.set(index,{pos,pair,w,text});
        }
        const start=index!==null && !displaced.has(index) && Math.hypot(pair[0]-px,pair[1]-py)>r
            ? plus(pos,unit(plus(pair,pos,-1)),Math.max(0,r-1)) : pos;
        leaders.push([...start,...pair]);
        line(start,pair,picked?'#bd8e13':color,picked?2:1);
        tags.push([...pair,text,color,fill,w,picked]);
    }
    if(surface) {
        const x=width-32, y=height/2-78;
        const bar=ctx.createLinearGradient(0,y,0,y+156);
        ['#2166ac','#67a9cf','#f7f7f7','#ef8a62','#b2182b'].forEach((c,i)=>bar.addColorStop(i/4,c));
        ctx.fillStyle=bar; ctx.beginPath(); ctx.roundRect(x-6,y,12,156,6); ctx.fill();
        ctx.fillStyle=ink;
        ctx.fillText(signed(model.limit,1),x,y-12);
        ctx.fillText(signed(-model.limit,1),x,y+168);
        ctx.font='11px "Segoe UI",sans-serif'; ctx.fillText('kcal/mol',x,y+186);
        ctx.font='600 12px "Segoe UI",sans-serif';
        model.extrema.forEach((e,i)=>{
            const p=screen(rotate(e.p)), c=i?'#164e86':'#932336';
            ctx.fillStyle=c; ctx.beginPath(); ctx.arc(...p,4,0,Math.PI*2); ctx.fill();
            ctx.lineWidth=1.5; ctx.strokeStyle='#fff'; ctx.stroke();
            callout(p,16,(i?'Vmax ':'Vmin ')+signed(e.value,1),c,i?'#e0f1ff':'#ffe7e0',93);
        });
    }
    if(arrow) {
        const a=screen(rotate(arrow[0])), b=screen(rotate(arrow[1]));
        const color=model.dark?'#51dfc0':'#007459';
        const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(len>3) {
            const e=unit([b[0]-a[0],b[1]-a[1]]);
            const base=plus(b,e,-Math.min(len*.4,21));
            const perp=[-e[1],e[0]];
            line(a,base,bg,6); line(a,base,color,3.7);
            ctx.beginPath(); ctx.moveTo(...b); ctx.lineTo(...plus(base,perp,8));
            ctx.lineTo(...plus(base,perp,-8)); ctx.closePath(); ctx.fillStyle=color; ctx.fill();
        }
        callout(b,14,'μ '+Math.hypot(...model.dipole).toFixed(2)+' D',color,bg,75);
    } else if(model.dipole) chip(59,20,'μ < 0.005 D',ink,bg,100);
    drawRings(centers);
    // Place the pinned charges first. A crowded atom gets one combined label.
    if(model.molecule) for(const i of new Set([...selected,...centers.keys()])) {
        if(!picks.visible(i) && !displaced.has(i)) continue;
        const a=model.atoms[i], r=a.ball*scale, picked=selected.has(i);
        const id=displaced.has(i)?name(i):'';
        if(!picks.visible(i)) {
            callout(centers[i],r,id,ink,model.dark?'#354153':'#eae7dd',26,i);
        } else {
            const text=(id?id+'  ':'')+signed(a.q,picked?4:3)+(picked?' e':'');
            const color=picked?'#46350e':a.q<0?'#94273a':'#184674';
            const fill=picked?'#ffea96':a.q<0?'#ffebe4':'#e2f1ff';
            // Match actual glyph widths, including a displaced symbol or
            // index, so a dense view wastes as little label space as possible.
            callout(centers[i],r,text,color,fill,Math.ceil(ctx.measureText(text).width)+14,i);
        }
    }
    for(const tag of tags) chip(...tag);
    ctx.font='bold 13px "Segoe UI",sans-serif';
    ctx.lineJoin='round'; ctx.lineWidth=3.5; ctx.strokeStyle='#25251fe6';
    for(const i of onBall) {
        const [x,y]=centers[i];
        ctx.fillStyle=selected.has(i)?'#ffe47c':'#fff';
        ctx.strokeText(name(i),x,y+.5); ctx.fillText(name(i),x,y+.5);
    }
}
function clearHover() {
    root.classList.remove('inspecting');
    highlight.hidden=chargeFocus.hidden=linkLayer.hidden=true;
    chargeFocus.textContent='';
    tip.hidden=true; tip.textContent='';
    for(const field of fields) if(field.textContent) field.textContent='';
}
// Reuse the geometry and displayed text of the last completed frame. Hover
// never repacks labels, rerenders WebGL or changes the two exported canvases.
function highlightPair(atom,px,py,r) {
    highlight.style.left=px+'px'; highlight.style.top=py+'px';
    highlight.style.width=highlight.style.height=(r*2+6)+'px';
    highlight.classList.toggle('pinned',selected.has(atom));
    highlight.hidden=false;
    // A crowded charge can include the displaced element symbol or number.
    // A plain on-ball label is not a charge, even when its atom is pinned.
    const tag=chargeLinks.get(atom);
    chargeFocus.hidden=linkLayer.hidden=!tag;
    if(!tag) return;
    const {pair:[x,y],w,text}=tag;
    chargeFocus.style.left=x+'px'; chargeFocus.style.top=y+'px';
    chargeFocus.style.width=(w+4)+'px';
    chargeFocus.textContent=text;
    if(linkLayer.width!==overlay.width) linkLayer.width=overlay.width;
    if(linkLayer.height!==overlay.height) linkLayer.height=overlay.height;
    const pen=linkLayer.getContext('2d');
    pen.setTransform(ratio,0,0,ratio,0,0);
    pen.clearRect(0,0,width,height);
    pen.lineCap='round';
    const start=plus([px,py],unit([x-px,y-py]),r+2);
    line(start,[x,y],'#a9f0d9',5.5,pen);
    line(start,[x,y],'#087360',3.5,pen);
    // On phones a long connector may pass behind other values or symbols.
    for(const [u,v,b] of occupied) {
        if(crossesLabel(...start,x,y,u,v,b+6)) pen.clearRect(u-b/2,v-10,b,20);
    }
}
// Keep the pair lit while tracing the connector. Drawn atoms and labels
// always win over a crossing line, including in a dense projection.
function connectorAt(x,y) {
    let nearest=-1, distance=2.5;
    for(const [i,{pos:[u,v],pair:[a,b]}] of chargeLinks) {
        const dx=a-u, dy=b-v, t=((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy);
        if(t<0 || t>1) continue;
        const d=Math.hypot(x-u-t*dx,y-v-t*dy);
        if(d<distance) { nearest=i; distance=d; }
    }
    return nearest;
}
function popup(x,y,text) {
    tip.textContent=text; tip.hidden=false;
    tip.style.left=clamp(x-tip.offsetWidth/2,3,width-tip.offsetWidth-3)+'px';
    tip.style.top=clamp(y-tip.offsetHeight-6,3,height-tip.offsetHeight-3)+'px';
}
function showAtom(atom) {
    if(atom===null || error || !model?.atoms[atom] || !points?.[atom] || !frame.clientWidth) return clearHover();
    const a=model.atoms[atom], [px,py]=screen(points[atom]), q=model.preview?'':signed(a.q)+' e';
    fields[0].textContent=a.type; fields[1].textContent=atom; fields[2].textContent=q;
    root.classList.add('inspecting');
    const r=a.ball*scale;
    highlightPair(atom,px,py,r);
    tip.hidden=true;
    if(picks.comparing) {
        tip.textContent=a.symbol+atom+'  '+q;
        tip.hidden=false;
        placeTableCharge(tip,atom,points.map((p,i)=>[...screen(p),model.atoms[i].ball*scale]),true);
    } else if(!chargeLinks.has(atom)) popup(px,py-r<38?py+r+40:py-r,q || a.symbol+atom);
}
function endInspection() {
    picks.leave('3d');
    if(picks.current===null) clearHover();
}
function inspect(e,pick=false) {
    if(!model?.atoms.length || error || drag || request || !points) return;
    const rect=canvas.getBoundingClientRect();
    const x=e.clientX-rect.left, y=e.clientY-rect.top;
    const u=(x-cx)/scale, v=(cy-y)/scale;
    let front=-Infinity, shell=-Infinity, atom=-1;
    // Pick the foremost ball under the cursor even through a visible ESP layer.
    points.forEach(([a,b,c],i)=>{
        const d2=(u-a)**2+(v-b)**2, {r,ball}=model.atoms[i];
        if(d2<=r*r) shell=Math.max(shell,c+Math.sqrt(r*r-d2));
        if(showBalls() && d2<=ball*ball) {
            const z=c+Math.sqrt(ball*ball-d2);
            if(z>front) { front=z; atom=i; }
        }
    });
    // A bond crossing in front of a ball occludes it, just as in the shader.
    if(atom>=0) for(const [i,j] of model.bonds) {
        const [a,b,c]=points[i], [dx,dy,dz]=plus(points[j],points[i],-1);
        const proj=Math.max(1e-9,dx*dx+dy*dy), length2=proj+dz*dz;
        const t=((u-a)*dx+(v-b)*dy)/proj;
        const h2=.11**2-(u-a-t*dx)**2-(v-b-t*dy)**2;
        if(h2<=0) continue;
        const rise=Math.sqrt(h2*length2/proj);
        const along=t+rise*dz/length2;
        if(along>=0 && along<=1 && c+t*dz+rise>front) { atom=-1; break; }
    }
    // An offset label can be used to pick an atom hidden behind another one.
    const label=labelHits.find(([px,py,w])=>Math.abs(px-x)<=w/2 && Math.abs(py-y)<=10);
    if(label) atom=label[3];
    else if(atom<0) atom=connectorAt(x,y);
    if(atom>=0) {
        if(pick && !model.preview && !picks.toggle(atom)) return;
        if(model.preview) showAtom(atom);
        else picks.inspect('3d',atom);
    } else {
        endInspection();
        if(showSurface() && Number.isFinite(shell)) {
            const value=points.reduce((s,[a,b,c],i)=>s+model.atoms[i].q/Math.hypot(u-a,v-b,shell-c),0);
            popup(x,y<40?y+45:y-4,'ESP '+signed(value*model.factor,2)+' kcal/mol');
        }
    }
}

// Keep transient outlines separate from the saved PNG, label placement and
// WebGL rendering. Use the same projected atom centers as the gold pins.
function previewGroup() {
    if (previewLayer.childElementCount) previewLayer.replaceChildren();
    if (!picks.preview.size || !model || !showBalls() || !points || !frame.clientWidth || error) return;
    for (const i of picks.preview) {
        if (!points[i]) continue;
        const [x,y]=screen(points[i]);
        const ring=document.createElement('span');
        const diameter=2*model.atoms[i].ball*scale+(selected.has(i)?21:11);
        ring.style.width=ring.style.height=diameter+'px';
        ring.style.left=x+'px';
        ring.style.top=y+'px';
        previewLayer.append(ring);
    }
}

function draw() {
    request=0;
    width=frame.clientWidth; height=frame.clientHeight;
    if(!width || !height || !model?.atoms.length || error) return;
    // Leave room for densely labelled molecules without shrinking the type.
    const tagCount=picks.sceneAll ? model.atoms.length : selected.size;
    const usableWidth=Math.max(180,width-(surface?56:0));
    // A pinned label has an extra decimal, units and a border. Reserve more
    // room for a full selection on narrow screens without changing the zoom.
    const area=tagCount*3600+selected.size*1750+(picks.sceneMode!=='none'?model.atoms.length*430:0);
    const needed=model.molecule && !picks.comparing ? Math.ceil(area/usableWidth) : 0;
    const minimum=needed>320 ? needed+'px' : '';
    if(frame.style.minHeight!==minimum) {
        frame.style.minHeight=minimum;
        height=frame.clientHeight;
    }
    // Fixed supersampling during rotation and at rest, bounded on high-DPI screens.
    ratio=Math.max(1,Math.min(2,Math.sqrt(2600000/(width*height))));
    for(const c of [canvas,overlay]) {
        if(c.width!==Math.round(width*ratio)) c.width=Math.round(width*ratio);
        if(c.height!==Math.round(height*ratio)) c.height=Math.round(height*ratio);
    }
    points=model.atoms.map(a=>rotate(a.p));
    // Fit a rotation-invariant bounding sphere so the model never pulses during a drag.
    const half=(width-(showSurface()?52:0))/2;
    cx=half+(picks.comparing?0:panX); cy=height/2+(picks.comparing?0:panY);
    const radius=Math.max(...model.atoms.map(a=>Math.hypot(...a.p)+(showSurface()?a.r:a.ball)),
                          ...(picks.comparing?[]:arrow||[]).map(p=>Math.hypot(...p)));
    scale=(picks.comparing?1:zoom)*Math.max(10, Math.min(half,height/2)-(picks.comparing?9:18))/radius;
    renderModel();
    previewGroup();
    notes();
    if(picks.current!==null) showAtom(picks.current);
}
function redraw() {
    endInspection();
    if(!request) request=requestAnimationFrame(draw);
}
function toolbar() {
    const ready=!!model?.atoms.length && !error;
    for(const btn of root.querySelectorAll('button')) btn.disabled=!ready;
    if(model?.preview) {
        find('.structure-modes').hidden=!ready;
        if(!ready) previewMode(true);
    }
    action('surface').textContent=surface?'Hide ESP surface':'Show ESP surface';
    action('labels').textContent=picks.sceneAll?'Hide all charges':'Show all charges';
    atomLabels.value=picks.sceneMode;
    atomLabels.disabled=!ready || !model?.molecule;
    action('select').disabled=!ready || !picks.canSelectAll;
    action('clear').disabled=!ready || !picks.active;
    if(!model?.molecule) action('surface').disabled=action('labels').disabled=true;
    frame.classList.toggle('dark',!!model?.dark);
    status.hidden=ready;
    status.textContent=error || 'Enter a valid SMILES to see the molecule';
    canvas.hidden=overlay.hidden=find('.gl-footer').hidden=!ready;
}
function syncScene(reason) {
    if(reason==='hover') return showAtom(picks.current);
    if (reason==='preview') return previewGroup();
    if (!picks.preview.size && previewLayer.childElementCount) previewLayer.replaceChildren();
    clearHover();
    if(reason==='clear') frame.style.minHeight='';
    if(reason!=='pick' && reason!=='layout') offsets.clear();
    toolbar();
    if(reason==='pick') {
        // Paint immediately so a tap gets its readout after the label is placed.
        if(!request && frame.clientWidth) draw();
    } else if(reason!=='mount') redraw();
}
function reset() {
    basis=model.axes.map(a=>a.slice());
    panX=panY=0;
    zoom=1;
    redraw();
}
function update() {
    let data=JSON.parse(props.value || '{"atoms":[]}');
    const preview=!!data.preview, image=find('.structure-image');
    root.classList.toggle('only-structure',preview);
    find('.structure-header').hidden=!preview;
    image.hidden=!preview;
    find('.gl-hint').textContent=preview?'Drag to rotate · Illustrative RDKit conformer':normalHint;
    canvas.setAttribute('aria-label',preview?'3D structure preview. Drag or use arrow keys to rotate.':normalLabel);
    if(preview) {
        data=previewScene(data);
        find('.structure-title strong').textContent=data.name;
        find('.structure-reason').textContent=data.reason;
        image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(data.svg);
        image.alt='2D structure of '+data.name;
        previewMode(!data.atoms.length || !!error);
    } else {
        image.removeAttribute('src');
        root.classList.remove('drawing-only');
    }
    const changed=data.selectionKey!==model?.selectionKey;
    const pose=changed || !!model?.dipole!==!!data.dipole;
    model=data;
    clearHover(); drag=null;
    if(preview) surface=false;
    else if(changed || !data.molecule) surface=true;
    picks.bind('3d',data.selectionKey || null,syncScene,find('.charge-sum'),preview?[]:data.atoms);
    picks.setSurfaceHidden(!surface && !preview);
    picks.setTable(data.selectionKey || null,data.table || null);
    if(!data.atoms.length || error) return;
    arrow=null;
    if(data.dipole && Math.hypot(...data.dipole)>=.005) {
        const dir=unit(data.dipole);
        const ends=[-1,1].map(sign=>sign*Math.max(...data.atoms.map(a=>sign*dot(a.p,dir)+a.r)));
        arrow=ends.map((d,i)=>dir.map(x=>x*(d+(i?1.55:-.8))));
    }
    if(pose || !basis) reset(); else redraw();
}
function orbit(dx,dy) {
    function turn(i,t) {
        const a=basis[i], b=basis[2], c=Math.cos(t), s=Math.sin(t);
        basis[i]=a.map((v,j)=>v*c+b[j]*s);
        basis[2]=b.map((v,j)=>v*c-a[j]*s);
    }
    turn(0,dx); turn(1,-dy);
    redraw();
}
function magnify(factor) { zoom=clamp(zoom*factor,.45,5); redraw(); }
function save() {
    const out=document.createElement('canvas');
    out.width=canvas.width; out.height=canvas.height;
    const pen=out.getContext('2d');
    pen.drawImage(canvas,0,0); pen.drawImage(overlay,0,0);
    const link=document.createElement('a');
    link.download=model.preview?'CHELSEA-structure.png':'CHELPG-3D.png';
    link.href=out.toDataURL('image/png'); link.click();
}
action('surface').onclick=()=>{
    if(model.preview || !model.molecule) return;
    surface=!surface;
    picks.setSurfaceHidden(!surface);
};
action('labels').onclick=()=>picks.toggleAll();
action('select').onclick=()=>picks.selectAll();
action('clear').onclick=()=>picks.clear();
action('save').onclick=save;
action('fit').onclick=reset;
action('in').onclick=()=>magnify(1.2);
action('out').onclick=()=>magnify(1/1.2);
canvas.addEventListener('wheel',e=>{
    if(picks.comparing) return;
    e.preventDefault(); magnify(Math.exp(-clamp(e.deltaY,-180,180)*.0016));
},{passive:false});
canvas.addEventListener('dblclick',reset);
canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    endInspection(); canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,moved:false,pan:e.shiftKey && !picks.comparing};
});
canvas.addEventListener('pointermove',e=>{
    if(!e.isPrimary) return;
    if(!drag) return inspect(e);
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<4) return;
    drag.x=e.clientX; drag.y=e.clientY; drag.moved=true;
    if(drag.pan) {
        panX=clamp(panX+dx,-width*zoom/2,width*zoom/2);
        panY=clamp(panY+dy,-height*zoom/2,height*zoom/2);
        redraw();
    } else orbit(dx*.009,dy*.009);
});
canvas.addEventListener('pointerup',e=>{
    if(!e.isPrimary) return;
    const tap=drag && !drag.moved && !drag.pan && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4;
    drag=null;
    if(tap) inspect(e,true);
});
canvas.addEventListener('pointercancel',()=>{ drag=null; endInspection(); });
canvas.addEventListener('lostpointercapture',()=>{ drag=null; });
canvas.addEventListener('pointerleave',e=>{ if(e.pointerType!=='touch') endInspection(); });
canvas.addEventListener('blur',endInspection);
canvas.addEventListener('keydown',e=>{
    const keys={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]};
    if(e.key in keys) { e.preventDefault(); orbit(...keys[e.key]); }
    if(e.key==='Escape') picks.leave();
    if(e.key==='Home') reset();
});
canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault(); error='Restoring 3D view…'; endInspection(); toolbar();
});
canvas.addEventListener('webglcontextrestored',()=>{ setup(); update(); });
setup();
watch('value',update);
new ResizeObserver(redraw).observe(frame);
update();
