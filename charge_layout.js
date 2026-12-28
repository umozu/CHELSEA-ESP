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

// On a phone, fit the same bond drawing to a tall frame. Rotate and scale
// the coordinates together, then place the atom text and charges upright.
// This transforms only the SVG. Atom indices, bonds and charges never change.
function portraitLayout(original,radii,bonds) {
    const aspect=1.65;
    let best=null;
    for(let degrees=0; degrees<180; degrees+=5) {
        const angle=degrees*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
        const points=original.map(([x,y])=>[x*c-y*s,x*s+y*c]);
        const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
        const l=Math.min(...xs), r=Math.max(...xs), t=Math.min(...ys), b=Math.max(...ys);
        const span=Math.max(r-l,(b-t)/aspect);
        if(!best || span<best.span) best={span,c,s,x:(l+r)/2,y:(t+b)/2,points,w:r-l,h:b-t};
    }
    for(const w of [400,440,484,532,584,644,708]) {
        const h=Math.round(w*aspect), scale=Math.min((w-76)/best.w,(h-96)/best.h);
        const dx=w/2-best.x*scale, dy=h/2-best.y*scale;
        const xy=best.points.map(([x,y])=>[x*scale+dx,y*scale+dy]);
        // Keep even the outer rings of adjacent selected atoms apart.
        if(xy.some(([x,y],i)=>xy.some(([a,b],j)=>j<i && Math.hypot(a-x,b-y)<radii[i]+radii[j]+10))) continue;
        const labels=placeLabels(xy,radii,bonds,w,h,w>=644);
        if(!labels) continue;
        const c=best.c*scale, s=best.s*scale;
        return {xy,labels,viewBox:[0,0,w,h].join(' '),matrix:'matrix('+[c,s,-s,c,dx,dy].join(' ')+') '};
    }
    return null;
}
