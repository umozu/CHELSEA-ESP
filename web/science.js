// Inference and all structure processing run only inside a dedicated Worker.
function unpackReference(buffer, smiles) {
    const [n, n1, n2] = new Uint32Array(buffer, 0, 3);
    let offset = 12;
    function words(count) {
        const view = new Uint32Array(buffer, offset, count);
        offset += count * 4;
        return view;
    }
    const env = [[words(n1), words(n1)], [words(n2), words(n2)]];
    const fps = words(n * 64), pops = new Uint8Array(buffer, offset);
    const strings = new TextDecoder().decode(smiles).trimEnd().split(/\r?\n/);
    if (pops.length !== n || strings.length !== n) throw Error('Invalid training reference.');

    function lookup([ids, counts], value) {
        let a = 0, b = ids.length;
        while (a < b) {
            const mid = (a + b) >>> 1;
            if (ids[mid] < value) a = mid + 1;
            else b = mid;
        }
        return ids[a] === value && a < ids.length ? counts[a] : 0;
    }
    function neighbors(bits) {
        // Original np.packbits layout. Skip query words containing no set bits.
        const packed = new Uint8Array(256);
        for (const bit of bits) packed[bit >>> 3] |= 128 >>> (bit & 7);
        const query = new Uint32Array(packed.buffer);
        const cols = Uint8Array.from(Array.from(query.keys()).filter(i => query[i]));
        const best = [];
        for (let i = 0; i < n; i++) {
            let count = 0;
            for (let j = 0; j < cols.length; j++) {
                const col = cols[j];
                let w = fps[i * 64 + col] & query[col];
                w -= (w >>> 1) & 0x55555555;
                w = (w & 0x33333333) + ((w >>> 2) & 0x33333333);
                count += Math.imul(((w + (w >>> 4)) & 0x0f0f0f0f), 0x01010101) >>> 24;
            }
            const score = count / Math.max(1, bits.length + pops[i] - count);
            if (best.length === 3 && best[2].tanimoto >= score) continue;
            best.push({smiles: strings[i], tanimoto: score});
            best.sort((a,b) => b.tanimoto - a.tanimoto);
            if (best.length > 3) best.pop();
        }
        return best;
    }
    return d => {
        const t = spec.stats.soft_thresholds, messages = [];
        d.neighbors = neighbors(d.bits);
        d.similarity = d.neighbors[0].tanimoto;
        d.counts = d.env.map(row => [lookup(env[0], row[1]), lookup(env[1], row[2])]);
        const labels = {rotatable_bonds:'Rotatable bonds', max_ring_size:'Largest ring size',
            rings:'Ring count', stereocenters:'Stereocenters', logp_crippen:'Crippen logP', tpsa:'TPSA'};
        for (const [key,label] of Object.entries(labels)) {
            const [lo,hi] = spec.stats.descriptor_range_train[key];
            const v = d.desc[key];
            if (v < lo || v > hi) messages.push(label + ' falls outside the training range.');
        }
        if (d.desc.isotope) messages.push('Isotopes affect the molecular mass but are ignored by the model.');
        const missing = r => d.counts.flatMap((row,i) => row[r] ? [] : [d.species[i] + i]);
        const first = missing(0), second = missing(1);
        if (first.length) messages.push('Unseen first-shell environment at ' + first.join(', ') + '. Treat these charges with caution.');
        else if (second.length) messages.push('Unseen radius-2 environment at ' + second.join(', ') + '.');
        if (d.similarity < t.sim_border) messages.push('Low similarity to training molecules. Interpret predictions cautiously.');
        d.level = first.length || d.similarity < t.sim_out ? 'out-of-domain' : messages.length ? 'borderline' : 'in-domain';
        d.warnings = messages;
        delete d.env;
        delete d.bits;
    };
}

const spiral = Array.from({length:200}, (_,i) => {
    const y = 1 - 2*i/199, r = Math.sqrt(Math.max(0,1-y*y)), theta = Math.PI*(3-Math.sqrt(5))*i;
    return [r*Math.cos(theta),y,r*Math.sin(theta)];
});

function potential(x,y,z,d) {
    let sum=0;
    for (let j=0; j<d.q.length; ++j) {
        const p=d.coords[j], a=x-p[0], b=y-p[1], c=z-p[2];
        sum += d.q[j]/Math.sqrt(a*a+b*b+c*c);
    }
    return spec.factor*sum;
}

function pointSurface(d, includePoints) {
    const radii=d.species.map(s => spec.radii[d.radii][s]);
    const points=[], xyz=d.coords;
    let low=null, high=null;
    for (let i=0; i<xyz.length; ++i) {
        const a=xyz[i], r=radii[i];
        next: for (const u of spiral) {
            const x=a[0]+u[0]*r, y=a[1]+u[1]*r, z=a[2]+u[2]*r;
            for (let j=0; j<xyz.length; ++j) {
                const p=xyz[j], dx=p[0]-x, dy=p[1]-y, dz=p[2]-z;
                if (dx*dx+dy*dy+dz*dz < (radii[j]*.99)**2) continue next;
            }
            const v=potential(x,y,z,d);
            if (includePoints) points.push([x,y,z,v,i]);
            if (!low || v<low.value) low={p:[x,y,z],value:v,owner:i};
            if (!high || v>high.value) high={p:[x,y,z],value:v,owner:i};
        }
    }
    if (!low || !high) throw Error('No exposed surface points.');
    if (includePoints) d.points=points;
    d.extrema=[low,high];
    d.dipole=[0,1,2].map(k=>xyz.reduce((s,p,i)=>s+p[k]*d.q[i],0)*spec.debye);
    d.moment=Math.hypot(...d.dipole);
}

// Classic marching cubes on the same union-of-spheres signed distance as the
// Python app. The table is from scikit-image, see RUNTIME-LICENSES.txt.
// Only the mesh, histogram and auto scale use this grid. The analytic WebGL
// surface and the scientific extrema above are independent of triangulation.
const cases = Int8Array.from(atob(triangleCases), c=>c.charCodeAt(0));
const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const ends=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];

function buildMesh(d) {
    const h=d.spacing, r=d.species.map(s=>spec.radii[d.radii][s]), pad=Math.max(...r)+2*h+.1;
    const lo=[0,1,2].map(k=>Math.min(...d.coords.map(p=>p[k]))-pad);
    const dims=lo.map((v,k)=>Math.ceil((Math.max(...d.coords.map(p=>p[k]))+pad-v)/h)+1);
    const [nx,ny,nz]=dims, yz=ny*nz, volume=new Float32Array(nx*yz).fill(Infinity);
    // Vertices of cubes crossing a sphere are within sqrt(3)*h of it.
    d.coords.forEach((p,i)=>{
        const extent=r[i]+2*h;
        const lower=lo.map((a,k)=>Math.max(0,Math.floor((p[k]-extent-a)/h)));
        const upper=lo.map((a,k)=>Math.min(dims[k]-1,Math.ceil((p[k]+extent-a)/h)));
        for(let x=lower[0];x<=upper[0];x++) {
            const dx=(x*h+lo[0]-p[0])**2;
            for(let y=lower[1];y<=upper[1];y++) {
                const dxy=dx+(y*h+lo[1]-p[1])**2;
                for(let z=lower[2];z<=upper[2];z++) {
                    const k=x*yz+y*nz+z;
                    volume[k]=Math.min(volume[k],Math.sqrt(dxy+(z*h+lo[2]-p[2])**2)-r[i]);
                }
            }
        }
    });
    const offsets=corners.map(([x,y,z])=>x*yz+y*nz+z);
    const vertices=[], faces=[], values=[], indices=new Map();
    function vertex(edge,base,x,y,z) {
        const [a,b]=ends[edge], ia=base+offsets[a], ib=base+offsets[b];
        const key=Math.min(ia,ib)*3+(edge>=8?2:edge%2);
        if (indices.has(key)) return indices.get(key);
        const t=volume[ia]/(volume[ia]-volume[ib]);
        const p=[x,y,z].map((v,k)=>lo[k]+h*(v+corners[a][k]+t*(corners[b][k]-corners[a][k])));
        const index=vertices.length;
        vertices.push(p);
        values.push(potential(...p,d));
        indices.set(key,index);
        return index;
    }
    for(let x=0;x<nx-1;x++) for(let y=0;y<ny-1;y++) for(let z=0;z<nz-1;z++) {
        const base=x*yz+y*nz+z;
        let mask=0;
        for(let j=0;j<8;j++) if(volume[base+offsets[j]]<0) mask|=1<<j;
        if(!mask || mask===255) continue;
        for(let j=mask*16;cases[j]>=0;j+=3) {
            const a=vertex(cases[j],base,x,y,z), b=vertex(cases[j+1],base,x,y,z);
            const c=vertex(cases[j+2],base,x,y,z);
            faces.push([a,c,b]);
        }
    }
    if(!faces.length) throw Error('Could not triangulate the molecular surface.');
    const abs=Float64Array.from(values,Math.abs).sort(), q=.995*(abs.length-1), k=Math.floor(q);
    d.limit=Math.max(1,abs[k]+(q-k)*(abs[Math.ceil(q)]-abs[k]));
    d.mesh={vertices,faces,values};
    const samples=[],areas=[0,0],sums=[0,0];
    const bins=Array(48).fill(0), range=Math.max(1,Math.ceil(abs[abs.length-1]/5)*5);
    let total=0;
    for(const [i,j,k] of faces) {
        const a=vertices[i],b=vertices[j],c=vertices[k];
        const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
        const u=c[0]-a[0], v=c[1]-a[1], w=c[2]-a[2];
        const area=.5*Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u);
        const val=(values[i]+values[j]+values[k])/3, side=val>0?1:0;
        samples.push([area,val,side]);
        total+=area;
        areas[side]+=area;
        sums[side]+=area*val;
        bins[Math.min(47,Math.max(0,Math.floor((val/range+1)*24)))]+=area;
    }
    const means=sums.map((s,i)=>areas[i]?s/areas[i]:0), mean=(sums[0]+sums[1])/total;
    const vars=[0,0];
    let pi=0;
    for(const [area,val,side] of samples) {
        if(areas[side]) vars[side]+=area*(val-means[side])**2/areas[side];
        pi+=area*Math.abs(val-mean)/total;
    }
    const variance=vars[0]+vars[1];
    d.stats={area_A2:total,area_pos_A2:areas[1],area_neg_A2:areas[0],V_mean:mean,V_pos_mean:means[1],
        V_neg_mean:means[0],sigma2_pos:vars[1],sigma2_neg:vars[0],sigma2_tot:variance,
        nu_balance:variance?vars[0]*vars[1]/variance**2:0,Pi_avg_dev:pi};
    d.histogram={range,bins};
}
