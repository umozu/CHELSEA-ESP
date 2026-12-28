'use strict';
const spec={"blobs":{"engine":{"length":4757922,"sha256":"e384e643ae5eca3f2657fccfe0a45db7137370859f0a8537fa7fc557e46a51ca"},"weights":{"length":6800080,"sha256":"5e047883981aef9ef25655e4b5eaf4e0a38ce1c518b40975be9eabe19d2ba8ad"},"reference":{"length":31562538,"sha256":"4290bfa36b7f7e2beea08e959b814b3887e8781f5a12a6ef96f3c7065d4b4e8b"},"smiles":{"length":4595554,"sha256":"6d9b6211b008e2ff08fbfce9c5d04976c05711ca08ee3314ee47ae42fbb58358"}},"stats":{"source":"DrugESP-149k training split (MOSES train minus 10% validation, seed 42), 120,742 molecules","hard_limits":{"mw_min":250.0,"mw_max":350.0,"heavy_min":13,"heavy_max":26,"atoms_min":15,"atoms_max":61,"elements":["H","C","N","O","F","S","Cl"],"formal_charges_allowed":false},"descriptor_range_train":{"mw":[250.106,349.88700000000017],"n_heavy":[13.0,26.0],"n_atoms_with_H":[15.0,61.0],"rotatable_bonds":[0.0,7.0],"rings":[0.0,7.0],"aromatic_rings":[0.0,5.0],"max_ring_size":[0.0,7.0],"hbd":[0.0,7.0],"hba":[1.0,11.0],"logp_crippen":[-3.851399999999997,5.5533000000000055],"tpsa":[3.24,179.48],"fraction_csp3":[0.0,1.0],"stereocenters":[0.0,12.0]},"soft_thresholds":{"sim_out":0.4,"sim_border":0.46,"sim_out_pct_test":1.0323791647114031,"sim_border_pct_test":4.565261111483542,"rare_env_count":5},"calibration":{"note":"SchNet errors vs DFT CHELPG on the held-out MOSES test split (14,917 molecules) using the dataset MMFF94 geometries","by_max_tanimoto":[{"lo":0,"hi":0.3,"n_test_mol":11,"mol_mae_mean":0.03984307482678613,"mol_mae_p90":0.07447429204273226},{"lo":0.3,"hi":0.35,"n_test_mol":34,"mol_mae_mean":0.033795146326375376,"mol_mae_p90":0.04129328844752389},{"lo":0.35,"hi":0.4,"n_test_mol":109,"mol_mae_mean":0.024336737157728897,"mol_mae_p90":0.031428014028970816},{"lo":0.4,"hi":0.45,"n_test_mol":401,"mol_mae_mean":0.021152286909962348,"mol_mae_p90":0.02907309830461608},{"lo":0.45,"hi":0.5,"n_test_mol":904,"mol_mae_mean":0.015970435137260933,"mol_mae_p90":0.026013453734865497},{"lo":0.5,"hi":0.6,"n_test_mol":4863,"mol_mae_mean":0.013603344394290529,"mol_mae_p90":0.022890156544893864},{"lo":0.6,"hi":0.7,"n_test_mol":5567,"mol_mae_mean":0.011321152720086372,"mol_mae_p90":0.019689738119222998},{"lo":0.7,"hi":1.0,"n_test_mol":3028,"mol_mae_mean":0.010876619887180703,"mol_mae_p90":0.019632054883202504}],"by_atom_r2_env_count":[{"label":"unseen","count_lo_exclusive":-1,"count_hi_inclusive":0,"n_test_atoms":2550,"atom_mae":0.056272144151884716},{"label":"1-4","count_lo_exclusive":0,"count_hi_inclusive":4,"n_test_atoms":6709,"atom_mae":0.03981139109395488},{"label":"5-20","count_lo_exclusive":4,"count_hi_inclusive":20,"n_test_atoms":17317,"atom_mae":0.030274871539899023},{"label":"21-100","count_lo_exclusive":20,"count_hi_inclusive":100,"n_test_atoms":44008,"atom_mae":0.023690184453485943},{"label":">100","count_lo_exclusive":100,"count_hi_inclusive":null,"n_test_atoms":525796,"atom_mae":0.010613978636514343}],"atom_unseen_r1_mae":0.08179161719030492,"n_atoms_unseen_r1":68},"test_metrics_dataset_geometry":{"split":"test (MOSES test, held out)","n_mol":14917,"n_atoms":596380,"MAE_e":0.012673469414612806,"RMSE_e":0.0278549619766216,"R":0.9960114256411775,"max_abs_err_e":2.866883984472275,"cpu_seconds":57.9,"MAE_H":0.005954032297892389,"MAE_C":0.020151306952044427,"MAE_N":0.01867339029515415,"MAE_O":0.008067048244227036,"MAE_F":0.005289577265923749,"MAE_S":0.01278030691684924,"MAE_Cl":0.005204759666248851,"mol_MAE_median_e":0.010517604340749631,"mol_MAE_p95_e":0.02668435110586122,"dipole_mag_MAE_D":0.2684229019718352,"dipole_vec_RMSE_D":0.6010160069896744,"dipole_mag_MAE_D_DFTchelpg_vs_DFT":1.791636828988526e-05},"rdkit_selfcheck":{"rdkit_version":"2026.09.1","molecules":[{"smiles":"O=C(NCc1ccncc1)N(Cc1ccccc1)Cc1ccco1","fp_hex":"00004000000000000000800010000000000000000000000044000000002000010000000000000000000000000000002104000000000000000000002000040010000000000000004000100000000000020020800000000000000000000000000000001000010000000000000000004000000000000000000000002000000000000000000000200000800000000000001080000000000100800000400000000000000000000000000000000000080000000000000000000020000000000002000000000000040000001000000000000000000000000000000000000220000000000000000000000000002040000000000402020000000000000000000000800000","env_r2":[2951068830,1079545422,3203606855,2693014400,2734943537,2841955068,2098097768,784585256,2098097768,2841955068,998315549,3083310321,378783258,548386637,62162552,3434436707,62162552,548386637,350380515,3597038059,4144129768,2367084896,773593461,1357125064,400044717,2756880952,2756880952,2448859217,3597353386,3597353386,2448859217,723759212,723759212,2448859217,46483999,46483999,46483999,2448859217,723759212,723759212,2448859217,46483999,2581762792]},{"smiles":"CN1C2=CC=C(Cl)C=C2C(=NCC1=O)C1=CC=CC=C1","fp_hex":"00000000000000000000000000000000010000000400000000000080000000000000000000000020020000008000002004000000000000000000000000000000000000000000400000000000000080000020000000000000000008088000000400000002000080400010000000104000000000020100000000000010000000000000000040002000800000000000004000800000000100000000000000000000000100000000000000000000080000000000000000000001000000000000000000000000100000000000000000000000000010000000000000000200000000000000000000000000000040000000001000000000000000000000000000000000","env_r2":[1894057299,3060960549,1643603180,221153925,4045721290,186868645,1832316515,379586349,2507733238,4135705401,1964841439,3233187006,3782709195,1833500145,3523652359,583503149,62162552,3434436707,62162552,583503149,3688482231,3688482231,3688482231,2448859217,2448859217,2449133478,1690632014,1690632014,2448859217,46483999,46483999,46483999,2448859217]},{"smiles":"CC1=CC(NS(=O)(=O)C2=CC=C(N)C=C2)=NO1","fp_hex":"08000000000000000000000000000000000000000000000000000000000000800000000000000001000000020000002000000000000000000000000000000200000000000000000000000000000000000020800000000000001000000000000000000000000000000000000000101080000000000000008000000000000000000000000040000000001000000000000080009000800000000000000000000200000000000000000000000000080002000000000000004000080000000000008002000000000000000000000000000000001000000000002000020200000000000008000000000000000040000000000000000000000000000000000000000000","env_r2":[3882077462,689015101,3014227422,3834212775,2502752127,4289046755,1075446706,1075446706,1385455926,4039337685,1481346858,3889067902,965536355,1481346858,4039337685,2895999632,503074166,3493631859,3493631859,3493631859,2449133478,3736410568,2448859217,2448859217,1568358125,1568358125,2448859217,2448859217]}]}},"patterns":[["Anhydride","O=C-O-C=O"],["Imide","O=[#6]~[#7]~[#6]=O"],["Urea","[#7]~[#6](=O)~[#7]"],["Thiourea","[#7]~[#6](=S)~[#7]"],["Carbamate","[#7]~[#6](=O)~[#8;X2;H0]"],["Carbonate","[OX2H0]-C(=O)-[OX2H0]"],["Guanidine","N-C(=N)-N"],["Amidine","N-C=N"],["Carboxylic acid","C(=O)-[OX2H1]"],["Lactam","O=[#6]@[#7]"],["Lactone","O=[#6]@[#8;X2;H0]"],["Amide","O=C-[#7]"],["Thioamide","S=C-N"],["Ester","O=C-[OX2H0]"],["Thioester","O=C-[SX2H0]"],["Acyl halide","O=C-[F,Cl]"],["Aldehyde","[CH1]=O"],["Ketone","[$([C](-[#6])-[#6])]=O"],["Isocyanate","N=C=O"],["Isothiocyanate","N=C=S"],["Sulfonamide","N-S(=O)(=O)"],["Sulfonic acid","[OX2H1]-S(=O)(=O)"],["Sulfonyl halide","[F,Cl]-S(=O)(=O)"],["Sulfonate ester","[OX2H0]-S(=O)(=O)"],["Sulfone","[$(S(-[#6])-[#6])](=O)(=O)"],["Sulfoxide","[$([SX3](-[#6])-[#6])]=O"],["Disulfide","[SX2]-[SX2]"],["Thiol","[SX2H1]"],["Thioether","[$([SX2](-[#6])-[#6])]"],["Nitrile","C#N"],["Oxime","C=N-[OX2H1]"],["Hydrazone","C=N-N"],["Imine","C=N"],["Azo","N=N"],["Primary amine","[NX3H2;$([N]-[#6])]"],["Secondary amine","[NX3H1;$([N](-[#6])-[#6])]"],["Tertiary amine","[$([NX3](-[#6])(-[#6])-[#6])]"],["Phenol","[OX2H1;$([O]-c)]"],["Alcohol","[OX2H1;$([O]-[CX4])]"],["Enol","[OX2H1]-C=C"],["Epoxide","O1CC1"],["Methoxy","[OX2;$([O]-[#6;!H3]);!$([O]-C=[O,S])]-[CH3]"],["Ether","[$([OX2](-[#6])-[#6])]"],["Peroxide","[OX2]-[OX2]"],["Trifluoromethyl","F-C(-F)(-F)"],["Difluoromethyl","F-[CH1]-F"],["Fluoro","[F]"],["Chloro","[Cl]"],["Alkyne","C#C"],["Alkene","C=C"]],"rings":[["Benzene","c1ccccc1"],["Pyridine","n1ccccc1"],["Pyridazine","n1ncccc1"],["Pyrimidine","n1cnccc1"],["Pyrazine","n1ccncc1"],["Pyrrole","n1cccc1"],["Furan","o1cccc1"],["Thiophene","s1cccc1"],["Imidazole","n1cncc1"],["Pyrazole","n1nccc1"],["Oxazole","o1cncc1"],["Isoxazole","o1nccc1"],["Thiazole","s1cncc1"],["Isothiazole","s1nccc1"],["Triazole","n1nncc1"],["Triazole","n1ncnc1"]],"examples":[{"name":"diazepam","smiles":"CN1C2=CC=C(Cl)C=C2C(=NCC1=O)C1=CC=CC=C1","level":"in-domain","max_sim":0.75},{"name":"sulfamethoxazole","smiles":"CC1=CC(NS(=O)(=O)C2=CC=C(N)C=C2)=NO1","level":"in-domain","max_sim":0.551},{"name":"trimethoprim","smiles":"COC1=CC(CC2=CN=C(N)N=C2N)=CC(OC)=C1OC","level":"in-domain","max_sim":0.725},{"name":"flumazenil","smiles":"CCOC(=O)C1=C2CN(C)C(=O)C3=CC(F)=CC=C3N2C=N1","level":"in-domain","max_sim":0.796},{"name":"leflunomide","smiles":"CC1=C(C=NO1)C(=O)NC1=CC=C(C=C1)C(F)(F)F","level":"in-domain","max_sim":0.651},{"name":"mirtazapine","smiles":"CN1CCN2C(C1)C1=C(CC3=C2N=CC=C3)C=CC=C1","level":"in-domain","max_sim":0.604},{"name":"oxcarbazepine","smiles":"NC(=O)N1C2=CC=CC=C2C(=O)CC2=C1C=CC=C2","level":"in-domain","max_sim":1.0},{"name":"propranolol","smiles":"CC(C)NCC(O)COC1=C2C=CC=CC2=CC=C1","level":"borderline","max_sim":0.531},{"name":"letrozole","smiles":"N#CC1=CC=C(C=C1)C(N1C=NC=N1)C1=CC=C(C=C1)C#N","level":"borderline","max_sim":0.758},{"name":"fentanyl","smiles":"CCC(=O)N(C1CCN(CCC2=CC=CC=C2)CC1)C1=CC=CC=C1","level":"in-domain","max_sim":0.462},{"name":"aspirin (too small)","smiles":"CC(=O)Oc1ccccc1C(=O)O","level":"rejected","max_sim":null,"first_error":"Molecular weight 180.2 Da is outside the training range 250-350 Da."},{"name":"nifedipine (nitro group = charged atoms)","smiles":"COC(=O)C1=C(C)NC(C)=C(C1C1=C(C=CC=C1)[N+]([O-])=O)C(=O)OC","level":"rejected","max_sim":null,"first_error":"Formally charged atoms (N22(+1), O24(-1)). The training set has no charged atoms at all (n"},{"name":"bromazepam (Br not in training set)","smiles":"O=C1CN=C(c2ccccn2)c2cc(Br)ccc2N1","level":"rejected","max_sim":null,"first_error":"Element(s) Br not in the training set (allowed: H, C, N, O, F, S, Cl)."},{"name":"sodium salicylate (salt)","smiles":"O=C([O-])c1ccccc1O.[Na+]","level":"rejected","max_sim":null,"first_error":"2 disconnected fragments (salt or mixture). The training set has single molecules only; th"}],"radii":{"cosmo":{"H":1.3,"C":2.0,"N":1.83,"O":1.72,"F":1.72,"S":2.16,"Cl":2.05},"bondi":{"H":1.2,"C":1.7,"N":1.55,"O":1.52,"F":1.47,"S":1.8,"Cl":1.75}},"ball":{"H":0.22,"C":0.34,"N":0.33,"O":0.32,"F":0.3,"S":0.42,"Cl":0.4},"cpk":{"H":"#EDEDED","C":"#5A5A5A","N":"#2F55E6","O":"#E8342A","F":"#7BD148","S":"#E6C229","Cl":"#25C26E"},"factor":332.063330093,"debye":4.80320427,"provenance":{"software":"CHELSEA 0.1.0","software_author":"Umut Ozuguzel","model_revision":"b73c53986bb93233c28db603ab814e4d5f0161ed","paper_doi":"10.1038/s41597-026-08831-7","dataset_doi":"10.5281/zenodo.21709579"}};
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
            data-sites="${JSON.stringify(g.sites)}" aria-label="${escapeText(title)}" title="${escapeText(atoms)}" disabled>
            <span class="group-figure"><img alt="" src="${thumbnail(g.svg)}"></span><strong>${escapeText(title)}</strong>
            <span>${g.atoms.length} atom${g.atoms.length===1?'':'s'} · ${signed(total)} e</span></button>`;
    }).join('');
    return `<details class="group-picker" data-selection-key="${d.key}" open><summary>Functional groups</summary>
        <p>Hover to preview. Click to select the group and its hydrogens.</p>
        <div class="group-grid">${cards}</div></details>`;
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
    return `<section class="charge-map" data-selection-key="${d.key}" data-bonds="${JSON.stringify(d.bonds)}">
        <div class="map-tools">
          <button data-mode="charges" aria-pressed="false">Show all charges</button>
          <select class="atom-labels" aria-label="Atom labels" title="Atom labels"></select>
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
// All files are created locally and URLs are short-lived.
function download(name, content, mime='text/plain') {
    const url=URL.createObjectURL(new Blob([content],{type:mime+';charset=utf-8'}));
    const link=document.createElement('a');
    link.download=name;
    link.href=url;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function csv(rows) {
    function field(x) {
        // Prevent spreadsheet evaluation of untrusted text fields.
        let text=String(x??'');
        if(typeof x==='string' && /^\s*[=+\-@]/.test(text)) text="'"+text;
        return /[",\n\r]/.test(text)?'"'+text.replaceAll('"','""')+'"':text;
    }
    return rows.map(row=>row.map(field).join(',')).join('\r\n')+'\r\n';
}
function sdf(d) {
    const name=(d.name || d.canonical).replace(/[\x00-\x1F]/g,' ').replaceAll('$$$$','').slice(0,160);
    const props={...spec.provenance,canonical_smiles:d.canonical,domain_level:d.level,
        ...(d.cid?{pubchem_cid:d.cid}:{}),
        model:'DrugESP-149k SchNet CHELPG (B3LYP/6-31G* target)',
        geometry:'RDKit ETKDGv3 (seed 42) + MMFF94',surface_radii:d.radii,
        Vmin_kcal_mol:d.extrema[0].value.toFixed(3),Vmax_kcal_mol:d.extrema[1].value.toFixed(3),
        dipole_debye:d.moment.toFixed(3),PartialCharges_CHELPG_e:d.q.map(x=>x.toFixed(5)).join(' '),
        'atom.dprop.CHELPG_charge':d.q.map(q=>q.toFixed(10)).join(' ').replace(/(.{1,175}) /g,'$1\n')};
    let out=name+d.molblock.slice(d.molblock.indexOf('\n')).trimEnd()+'\n';
    for(const [k,v] of Object.entries(props)) out+='>  <'+k+'>\n'+String(v).trim()+'\n\n';
    return out+'$$$$\n';
}
function summary(d) {
    return {...spec.provenance,input_smiles:d.smiles,canonical_smiles:d.canonical,domain_level:d.level,
        ...(d.cid?{pubchem_cid:d.cid,compound_name:d.name}:{}),
        domain_errors:[],domain_warnings:d.warnings,geometry_notes:d.notes,max_tanimoto_to_training:d.similarity,
        nearest_training_molecules:d.neighbors,species:d.species,coords_A:d.coords,chelpg_charges_e:d.q,
        n_conformers:d.chargesAll.length,display_conformer_index:d.best,mmff_energies_kcal_mol:d.energies,
        vmin_kcal_mol:d.extrema[0].value,vmax_kcal_mol:d.extrema[1].value,
        vmin_xyz_A:d.extrema[0].p,vmax_xyz_A:d.extrema[1].p,dipole_debye:d.moment,surface_radii:d.radii,
        surface_statistics:d.stats,mesh_spacing_A:d.spacing,mesh_algorithm:'classic marching cubes',
        device:'CPU (WebAssembly)',rdkit:'2026.09.1',build:document.documentElement.dataset.build};
}
function pqr(d) {
    const counters={};
    const lines=['REMARK   '+spec.provenance.software+' | DrugESP-149k SchNet CHELPG charges',
        'REMARK   radius column = '+d.radii+' radii used for the ESP surface (Angstrom)'];
    d.coords.forEach((p,i)=>{
        const s=d.species[i], count=counters[s]=(counters[s]||0)+1;
        lines.push('ATOM  '+String(i+1).padStart(5)+' '+(s+count).padEnd(4)+' LIG A   1    '+
            p.map(v=>v.toFixed(3).padStart(8)).join('')+' '+d.q[i].toFixed(4).padStart(7)+
            ' '+spec.radii[d.radii][s].toFixed(3).padStart(6));
    });
    return lines.join('\n')+'\nEND\n';
}
function ply(d) {
    const {vertices,faces,values}=d.mesh;
    const lines=['ply','format ascii 1.0','comment CHELSEA ESP in kcal/mol','element vertex '+vertices.length,
        'property float x','property float y','property float z','property uchar red','property uchar green',
        'property uchar blue','property float esp','element face '+faces.length,
        'property list uchar int vertex_indices','end_header'];
    vertices.forEach((p,i)=>lines.push([...p.map(x=>x.toFixed(5)),...palette(values[i]/d.limit),values[i].toFixed(5)].join(' ')));
    for(const f of faces) lines.push('3 '+f.join(' '));
    return lines.join('\n')+'\n';
}
function saveMolecule(d,type) {
    const stem=(d.name || 'chelsea').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,60);
    if(type==='sdf') download(stem+'_charges.sdf',sdf(d),'chemical/x-mdl-sdfile');
    if(type==='pqr') download(stem+'.pqr',pqr(d));
    if(type==='json') download(stem+'_summary.json',JSON.stringify(summary(d),null,2)+'\n','application/json');
    if(type==='xyz') download(stem+'_charges.xyz',[d.q.length,d.canonical+'  CHELSEA  columns: element x y z q_CHELPG(e)',
        ...d.coords.map((p,i)=>[d.species[i],...p.map(x=>x.toFixed(6)),d.q[i].toFixed(7)].join(' '))].join('\n')+'\n');
    if(type==='atoms') download(stem+'_atoms.csv',csv([d.table.columns,...d.table.data]),'text/csv');
    if(type==='points') download(stem+'_esp_surface_points.csv',csv([['x_A','y_A','z_A','ESP_kcal_mol','nearest_atom_index'],
        ...d.points.map(row=>row.map((v,i)=>i===4?v:Number(v.toFixed(6))))]),'text/csv');
    if(type==='ply') download(stem+'_esp_mesh.ply',ply(d),'application/octet-stream');
}
function saveBatch(rows,type) {
    if(type==='sdf') download('batch_charges.sdf',rows.filter(d=>!d.error).map(sdf).join(''),'chemical/x-mdl-sdfile');
    else download('batch_results.csv',csv([['name','input','canonical_smiles','domain','max_tanimoto','dipole_D',
        'Vmin_kcal_mol','Vmax_kcal_mol','messages'],
        ...rows.map(d=>[d.name,d.smiles,d.canonical,d.level,d.similarity,d.moment,d.extrema?.[0].value,
            d.extrema?.[1].value,d.error || [...d.warnings,...d.notes].join(' | ')])]),'text/csv');
}

// Support quoted CSV/TSV cells, escaped quotes, and ordinary SMILES lists.
function parseBatch(text) {
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
    if(!text) throw Error('Paste a list or choose a file first.');
    if(text.length>1000000) throw Error('Choose a file or list smaller than 1 MB.');
    const first=text.split('\n',1)[0];
    const sep=first.includes('\t')?'\t':first.includes(',')?',':'';
    let items=[];
    if(sep) {
        const rows=[];
        let row=[],value='',quoted=false;
        for(let j=0;j<=text.length;j++) {
            const c=text[j]??'\n';
            if(c==='"') {
                if(quoted && text[j+1]==='"') {value+='"';j++;}
                else quoted=!quoted;
            } else if(!quoted && (c===sep || c==='\n')) {
                row.push(value.trim()); value='';
                if(c==='\n') {if(row.some(Boolean)) rows.push(row);row=[];}
            } else value+=c;
        }
        if(quoted) throw Error('Close all quoted fields in the batch file.');
        const columns=(rows[0]||[]).map(s=>s.toLowerCase());
        let structure=columns.indexOf('smiles'), title=columns.findIndex(s=>['name','id'].includes(s));
        if(structure>=0) rows.shift();
        else {structure=0;title=1;}
        items=rows.map(r=>({smiles:r[structure] || '',name:r[title] || ''}));
    } else {
        for(const line of text.split('\n')) {
            const value=line.trim();
            if(!value || /^smiles(\s+(name|id))?$/i.test(value)) continue;
            const [smiles,...rest]=value.split(/\s+/);
            items.push({smiles,name:rest.join(' ')});
        }
    }
    if(!items.length) throw Error('No molecules were found in the list.');
    if(items.length>500) throw Error('Split your list into batches of up to 500 molecules.');
    return items;
}
// Shared by Pages and Gradio. Only submitting the dedicated name box contacts
// PubChem. A POST keeps chemical punctuation and the query out of the URL.
function mountNameSearch(element, onResolve, examples=[]) {
    const input=element.querySelector('#compound-name');
    const button=element.querySelector('.find-compound');
    const status=element.querySelector('.compound-status');
    const choices=element.querySelector('.compound-choices');
    const help=element.querySelector('#compound-help');
    const service='https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/';
    let request=null, locked=false, nextRequest=0;

    function tell(message='',error=false) {
        status.textContent=message;
        status.classList.toggle('lookup-error',error);
        help.hidden=!!message;
    }
    function update() {
        button.disabled=locked || !!request;
        button.textContent=request?'Finding…':'Find & view';
        element.setAttribute('aria-busy',String(!!request));
        for(const btn of choices.querySelectorAll('button')) btn.disabled=locked || !btn.onclick;
    }
    function cancel(clearInput=false) {
        request?.abort();
        request=null;
        choices.replaceChildren();
        if(clearInput) input.value='';
        tell();
        update();
    }
    function sourceLink(cid) {
        const a=document.createElement('a');
        a.textContent='PubChem CID '+cid+' ↗';
        a.href='https://pubchem.ncbi.nlm.nih.gov/compound/'+cid;
        a.target='_blank';
        a.rel='noopener noreferrer';
        return a;
    }
    function select(record) {
        cancel();
        if(record.cid) {
            // Only digits following an element symbol in a simple neutral
            // formula are atom counts, not the magnitude of an ionic charge.
            const formula=/^(?:[A-Z][a-z]?\d*)+$/.test(record.formula)
                ?record.formula.replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]):record.formula;
            tell(formula?formula+'  ·  ':' ');
            status.append(sourceLink(record.cid));
        } else tell('Using a built-in CHELSEA example.');
        onResolve(record);
    }
    function showMatches(rows) {
        const records=new Map();
        for(const row of rows) {
            const cid=row?.CID, smiles=row?.SMILES ?? row?.IsomericSMILES;
            if(!Number.isSafeInteger(cid) || cid<=0 || typeof smiles!=='string' || !smiles ||
               /[^\x21-\x7e]|\|/.test(smiles)) continue;
            const name=typeof row.Title==='string' && row.Title.trim()?row.Title.trim():'CID '+cid;
            const formula=typeof row.MolecularFormula==='string'?row.MolecularFormula:'';
            records.set(cid,{cid,smiles,name,formula});
        }
        if(!records.size) return tell('No usable SMILES found. Try another name or paste a SMILES below.',true);
        if(records.size===1 && rows.length===1) {
            const record=records.values().next().value;
            if(record.smiles.length<=512) return select(record);
        }
        tell(rows.length>1?'Several matches. Choose the intended structure.':'This SMILES exceeds the 512-character limit.',rows.length===1);
        for(const record of records.values()) {
            const item=document.createElement('div'), choose=document.createElement('button');
            const code=document.createElement('code');
            item.append(sourceLink(record.cid));
            choose.type='button';
            choose.textContent=record.name+(record.formula?' · '+record.formula:'');
            code.textContent=record.smiles;
            choose.append(code);
            if(record.smiles.length>512) {
                choose.disabled=true;
                choose.append('Too long to display');
            } else choose.onclick=()=>select(record);
            item.append(choose);
            choices.append(item);
        }
    }
    async function submit() {
        if(locked || request) return;
        cancel();
        const term=input.value.trim().replace(/\s+/g,' ');
        if(!term || term.length>300) {
            tell('Enter a molecule name of up to 300 characters.',true);
            input.focus();
            return;
        }
        const cid=/^CID\s*:?\s*([1-9]\d{0,9})$/i.exec(term);
        const type=cid?'cid':'name';
        const controller=request=new AbortController();
        const timeout=setTimeout(()=>controller.abort(),15000);
        tell('Searching PubChem…');
        update();
        try {
            // Even repeated key submissions stay below the service's rate limit.
            const delay=nextRequest-Date.now();
            if(delay>0) await new Promise(resolve=>setTimeout(resolve,delay));
            if(controller!==request) return;
            nextRequest=Date.now()+300;
            const response=await fetch(service+type+'/property/Title,SMILES,MolecularFormula/JSON',{
                method:'POST',body:new URLSearchParams({[type]:cid?cid[1]:term}),
                signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
            });
            if(controller!==request) return;
            if(response.status===404 || response.status===400) {
                tell('No match. The current molecule is unchanged. Check the name or try a PubChem CID.',true);
                return;
            }
            if(!response.ok) throw Error();
            const rows=(await response.json())?.PropertyTable?.Properties;
            if(controller!==request) return;
            if(!Array.isArray(rows)) throw Error();
            showMatches(rows);
        } catch {
            if(controller!==request) return;
            // Use only an exact built-in name if the service is unreachable.
            const known=examples.find(e=>e.name.split(' (')[0].toLowerCase()===term.toLowerCase());
            if(known) {
                const name=known.name.split(' (')[0];
                select({name:name.charAt(0).toUpperCase()+name.slice(1),smiles:known.smiles});
            } else tell('PubChem is unavailable. Try again, choose an example or paste a SMILES below.',true);
        } finally {
            clearTimeout(timeout);
            if(controller===request) { request=null; update(); }
        }
    }
    button.onclick=submit;
    input.oninput=()=>cancel();
    input.onkeydown=e=>{
        if(e.key==='Enter' && !e.isComposing) {
            e.preventDefault();
            e.stopPropagation();
            if(!e.repeat) submit();
        }
    };
    return {
        cancel,
        get pending() { return !!request || !!choices.childElementCount; },
        interrupt() {
            if(this.pending) cancel();
        },
        setBusy(value) {
            locked=value;
            input.disabled=locked;
            update();
        }
    };
}

function mountLocalSearch(element, trigger, examples) {
    const workspace=element.closest('#workspace') || document;
    const input=element.querySelector('#compound-name');
    const search=mountNameSearch(element,record=>{
        search.setBusy(true);
        workspace.querySelector('#batch-rows [aria-pressed=true]')?.setAttribute('aria-pressed','false');
        trigger('click',{...record,cid:record.cid ?? null});
    },examples);
    input.addEventListener('lookup-finished',()=>{
        search.setBusy(false);
        if(matchMedia('(max-width:850px)').matches)
            workspace.querySelector('#viewer')?.scrollIntoView({block:'start'});
    });
    // Gradio owns the other fields. A manual edit or change of input mode
    // must take precedence over a delayed response from the directory.
    workspace.addEventListener('input',event=>{
        if(event.target.closest('#query')) search.cancel(true);
    });
    workspace.addEventListener('click',event=>{
        if(event.target.closest('#examples,#batch-rows,#batch-actions button')) search.cancel(true);
        if(event.target.closest('#predict,#input-tabs [role=tab]')) search.interrupt();
    });
    workspace.addEventListener('keydown',event=>{
        if(event.key==='Enter' && event.target.closest('#query')) search.interrupt();
        if(event.target.closest('#examples')) search.cancel(true);
    });
}
mount('gl',function(element,props,watch){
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
});
mount('table',function(element,props,watch){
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
});
mount('map',function(element,props,watch){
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
// Gradio replaces the map after each prediction. Delegate events on its stable root.
// Fitting the map above the table temporarily removes the scrollbars. Put a
// zoomed drawing back at its original position when its full tab is visible.
let pan = null;
const mapObserver = new ResizeObserver(entries => {
    for (const {target: map, contentRect} of entries) {
        if (contentRect.width && pan?.restore && !picks.comparing) {
            map.querySelector('.map-window').scrollTo(pan.x, pan.y);
            pan.restore = false;
        }
        const site = map.querySelector('.site.current');
        if (site && contentRect.width && contentRect.height) positionCharge(map, site);
    }
});

// A site's disc and charge share one SVG group. Its connector is painted
// underneath the atoms, so pair it explicitly by atom index.
function siteFor(node) {
    const line = node?.closest?.('.leaders line.visible-charge');
    return line ? line.closest('svg').querySelector('.site[data-atom="'+line.dataset.atom+'"]')
                : node?.closest?.('.site');
}

function clearAtom(map) {
    const site = map.querySelector('.site.current');
    map.querySelector('.leaders line.current')?.classList.remove('current');
    if (!site) return;
    site.classList.remove('current');
    const pop = map.querySelector('.map-pop');
    pop.hidden = true;
    pop.textContent = '';
    for (const field of map.querySelectorAll('[data-field]')) field.textContent = '—';
}

// Keep the single charge legible at any zoom and inside the visible scroll area.
function positionCharge(map, site) {
    const pop = map.querySelector('.map-pop');
    if (pop.hidden || !map.clientWidth) return;
    const frame = map.querySelector('.map-window');
    const bounds = frame.getBoundingClientRect();
    const origin = map.getBoundingClientRect();
    if (picks.comparing) {
        const discs = Array.from(map.querySelectorAll('.site .target'), node => {
            const a = node.getBoundingClientRect();
            return [a.left+a.width/2-origin.left, a.top+a.height/2-origin.top, a.width/2];
        });
        return placeTableCharge(pop, Number(site.dataset.atom), discs);
    }
    const atom = site.querySelector('.target').getBoundingClientRect();
    const right = bounds.left + frame.clientWidth;
    const bottom = bounds.top + frame.clientHeight;
    if (atom.right < bounds.left || atom.left > right || atom.bottom < bounds.top || atom.top > bottom) {
        return picks.leave('2d');
    }
    const x = atom.left + (atom.width - pop.offsetWidth) / 2;
    const above = atom.top - pop.offsetHeight - 5;
    const y = above >= bounds.top ? above : atom.bottom + 5;
    pop.style.left = Math.max(bounds.left, Math.min(x, right - pop.offsetWidth)) - origin.left + 'px';
    pop.style.top = Math.min(y, bottom - pop.offsetHeight) - origin.top + 'px';
}

function inspectAtom(site) {
    if (!site) return;
    const map = site.closest('.charge-map');
    const old = map.querySelector('.site.current');
    if (old === site) return;
    old?.classList.remove('current');
    map.querySelector('.leaders line.current')?.classList.remove('current');
    site.classList.add('current');
    map.querySelector('.leaders line[data-atom="'+site.dataset.atom+'"]')?.classList.add('current');
    for (const field of map.querySelectorAll('[data-field]')) {
        const key = field.dataset.field;
        field.textContent = site.dataset[key] + (key === 'q' ? ' e' : '');
    }
    const pop = map.querySelector('.map-pop');
    const id = site.querySelector('.symbol').textContent + site.dataset.atom;
    pop.textContent = (picks.comparing ? id + '  ' : '') + site.dataset.q + ' e';
    pop.hidden = !picks.comparing && site.classList.contains('visible-charge');
    positionCharge(map, site);
}

// Keep the original landscape SVG for wider windows and cache a single
// upright portrait arrangement per molecule. Swap geometry in place so all
// existing selection handlers, focus and keyboard navigation still apply.
const phoneMap = matchMedia('(max-width: 570px) and (orientation: portrait)');
const layouts = new WeakMap();
function fitOrientation(map) {
    if (!map) return;
    // Gradio can patch a new molecule into the same section. Never reuse the
    // previous molecule's coordinates even when the atom count is identical.
    const key = map.dataset.selectionKey;
    if (layouts.get(map)?.key !== key) layouts.delete(map);
    if (!phoneMap.matches && !layouts.has(map)) return;
    const svg = map.querySelector('.map-window svg'), bonds = svg.firstElementChild;
    const sites = [...svg.querySelectorAll('.site')], leaders = svg.querySelectorAll('.leaders line');
    if (!layouts.has(map)) {
        const point = g => {
            const m = g.transform.baseVal.getItem(0).matrix;
            return [m.e,m.f];
        };
        const xy = sites.map(s => point(s.firstElementChild));
        const radii = sites.map(s => Number(s.querySelector('.disc').getAttribute('r')));
        const wide = {xy, labels:sites.map(s=>point(s.querySelector('.value'))),
            viewBox:svg.getAttribute('viewBox'), matrix:''};
        layouts.set(map, {key, wide, tall:portraitLayout(xy,radii,JSON.parse(map.dataset.bonds)),
            base:bonds.getAttribute('transform')});
    }
    const {wide,tall,base} = layouts.get(map);
    const target = phoneMap.matches && tall ? tall : wide;
    if (svg.getAttribute('viewBox') === target.viewBox) return;
    picks.leave('2d');
    zoom(map,'fit');
    svg.setAttribute('viewBox',target.viewBox);
    bonds.setAttribute('transform',target.matrix+base);
    sites.forEach((site,i)=>{
        const [x,y] = target.xy[i], [u,v] = target.labels[i];
        site.firstElementChild.setAttribute('transform','translate('+x+' '+y+')');
        site.querySelector('.value').setAttribute('transform','translate('+u+' '+v+')');
        const line = leaders[i];
        line.setAttribute('x1',x); line.setAttribute('y1',y);
        line.setAttribute('x2',u); line.setAttribute('y2',v);
    });
}
phoneMap.addEventListener('change',()=>fitOrientation(element.querySelector('.charge-map')));

// The map can mount after the first 3D pick. Reapply the current selection both
// on mount and when Gradio replaces the SVG for a different prediction.
function bindMap() {
    mapObserver.disconnect();
    pan = null;
    const map = element.querySelector('.charge-map');
    if (!map) return;
    mapObserver.observe(map);
    fitOrientation(map);
    const sites = map.querySelectorAll('.site, .leaders line');
    const charges = map.querySelector('[data-mode="charges"]');
    const atomLabels = bindAtomLabels(map.querySelector('.atom-labels'));
    const select = map.querySelector('[data-mode="select"]');
    const clear = map.querySelector('[data-mode="clear"]');
    const atoms = map.querySelectorAll('.site');
    picks.bind('2d', map.dataset.selectionKey, reason => {
        if (reason === 'layout' && picks.comparing && pan) pan.restore = true;
        if (reason === 'hover') {
            if (picks.current === null) clearAtom(map);
            else inspectAtom(map.querySelector('.site[data-atom="'+picks.current+'"]'));
            return;
        }
        for (const atom of atoms) {
            atom.classList.toggle('preview', picks.preview.has(Number(atom.dataset.atom)));
        }
        if (reason === 'preview') return;
        clearAtom(map);
        map.dataset.labels = atomLabels.value = picks.mapMode;
        charges.setAttribute('aria-pressed', String(picks.mapAll));
        charges.textContent = picks.mapAll ? 'Hide all charges' : 'Show all charges';
        if (picks.mapAll && (reason === 'charges' || reason === 'select')) zoom(map, 'fit');
        select.disabled = !picks.canSelectAll;
        clear.disabled = !picks.active;
        for (const node of sites) {
            const index = Number(node.dataset.atom);
            const pinned = picks.selected.has(index);
            node.classList.toggle('pinned', pinned);
            node.classList.toggle('visible-charge', picks.visible(index, '2d'));
            if (node.classList.contains('site')) node.setAttribute('aria-pressed', String(pinned));
        }
        if (picks.current !== null) inspectAtom(map.querySelector('.site[data-atom="'+picks.current+'"]'));
    }, map.querySelector('.charge-sum'));
}
watch('value', bindMap);
bindMap();

function pickSite(site) {
    const id = Number(site.dataset.atom);
    if (picks.toggle(id)) picks.inspect('2d', id);
}

function trackPointer(e) {
    if (e.pointerType === 'touch') return;
    const site = siteFor(e.target);
    if (site) return picks.inspect('2d', Number(site.dataset.atom));
    picks.leave('2d');
}
element.addEventListener('pointerover', trackPointer);
element.addEventListener('pointermove', trackPointer);
element.addEventListener('focusin', trackPointer);
for (const event of ['pointerout', 'focusout']) {
    element.addEventListener(event, e => {
        if (e.pointerType === 'touch') return;
        const site = siteFor(e.target);
        if (site?.classList.contains('current') && site !== siteFor(e.relatedTarget)) {
            picks.leave('2d');
        }
    });
}
element.addEventListener('scroll', e => {
    if (e.target.matches('.map-window') && e.target.clientWidth && !picks.comparing && !pan?.restore) {
        pan = {x:e.target.scrollLeft, y:e.target.scrollTop};
    }
    const site = e.target.querySelector('.site.current');
    if (site) positionCharge(site.closest('.charge-map'), site);
}, true);
element.addEventListener('keydown', e => {
    const site = e.target.closest('.site');
    if (site && e.key === 'Escape') picks.leave('2d');
    if (site && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (!e.repeat) pickSite(site);
    }
});

function zoom(map, action) {
    const frame = map.querySelector('.map-window');
    const svg = frame.querySelector('svg');
    // Fit the entire drawing, including the outer charge boxes. Force no
    // minimum zoom when the map is narrow or mounted on a hidden tab.
    if (action === 'fit') {
        pan = null;
        svg.style.removeProperty('width');
        svg.style.removeProperty('max-height');
        frame.scrollLeft = frame.scrollTop = 0;
        return;
    }
    const current = svg.getBoundingClientRect();
    const view = svg.viewBox.baseVal;
    const ratio = view.width / view.height;
    const width = Math.min(current.width, current.height * ratio);
    const fit = Math.min(frame.offsetWidth, parseFloat(getComputedStyle(frame).maxHeight) * ratio);
    const target = Math.min(2400, width * (action === 'in' ? 1.25 : 0.8));
    if (target <= fit + 1) return zoom(map, 'fit');
    const centerX = (frame.scrollLeft + frame.clientWidth / 2) / current.width;
    const centerY = (frame.scrollTop + frame.clientHeight / 2) / current.height;
    svg.style.width = target + 'px';
    svg.style.maxHeight = 'none';
    frame.scrollLeft = centerX * svg.clientWidth - frame.clientWidth / 2;
    frame.scrollTop = centerY * svg.clientHeight - frame.clientHeight / 2;
}

element.addEventListener('click', e => {
    const map = e.target.closest('.charge-map');
    if (!map) return;
    const site = siteFor(e.target);
    if (site) return pickSite(site);
    picks.leave('2d');
    const button = e.target.closest('.map-tools button');
    if (!button) return;
    const mode = button.dataset.mode;
    if (!mode) return zoom(map, button.dataset.zoom);
    if (mode === 'select') picks.selectAll();
    if (mode === 'clear') picks.clear();
    if (mode === 'charges') picks.toggleAll('2d');
});
});
mount('groups',function(element,props,watch){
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
// Each card describes a set of original atom indices, including attached H.
// Derive its check mark from the same selection used by the drawing and table.
let groupMolecule = null;
let stopTracking;
function bindGroups() {
    // A replacement result can remove the hovered card without pointerleave.
    stopTracking?.();
    stopTracking = null;
    picks.previewGroup();
    const panel = element.querySelector('.group-picker');
    if (!panel) {
        picks.observeGroups(null);
        groupMolecule = null;
        return;
    }
    const grid = panel.querySelector('.group-grid');
    // Gradio can reuse the grid's scroll offset when replacing a result.
    const nextMolecule = panel.dataset.selectionKey;
    if (nextMolecule && nextMolecule !== groupMolecule) {
        grid.scrollTop = 0;
    }
    groupMolecule = nextMolecule;
    const cards = Array.from(grid.querySelectorAll('.group-card'), button => ({
        button, indices: button.dataset.atoms.split(',').map(Number),
        sites: JSON.parse(button.dataset.sites), labels: button.title.split(', ')
    }));
    // Several cards can contain the same atom, e.g. two fused rings.
    // Keep the gold check marks independent of the temporary teal matches.
    let active = null, matches = [], originalTop = null, pending = 0;
    const trace = document.createElement('div');
    trace.className = 'group-trace';
    trace.setAttribute('aria-hidden','true');
    const thumbnails = new Map();
    function thumbnail(button) {
        if (!thumbnails.has(button)) {
            const tile = document.createElement('div');
            tile.append(button.querySelector('.group-figure').cloneNode(true), button.querySelector('strong').cloneNode(true));
            thumbnails.set(button, tile);
        }
        return thumbnails.get(button);
    }
    // The image and its overlay share RDKit's 320 by 156 coordinate frame.
    // A compact preview can stay mounted while the atom changes in one group.
    function markAtom(tile, index, point, label) {
        const figure = tile.querySelector('.group-figure');
        const name = tile.querySelector('strong');
        let dot = figure.querySelector('.group-spot');
        if (!point) {
            dot?.remove();
            delete name.dataset.site;
            return;
        }
        if (!dot) {
            dot = document.createElement('i');
            dot.className = 'group-spot';
            dot.setAttribute('aria-hidden', 'true');
            figure.append(dot);
        }
        dot.dataset.atom = index;
        dot.style.left = point[0]/320*100+'%';
        dot.style.top = point[1]/156*100+'%';
        name.dataset.site = label;
    }
    function resetTrace() {
        cancelAnimationFrame(pending);
        pending = 0;
        trace.remove();
        if (originalTop !== null) grid.scrollTop = originalTop;
        originalTop = null;
    }
    function revealMatches() {
        pending = 0;
        const views = selectionHost.querySelector('#views');
        if (!views || !matches.length || !grid.isConnected) return;
        const first = matches[0], last = matches.at(-1);
        const box = grid.getBoundingClientRect();
        const top = Math.max(0, box.top), bottom = Math.min(innerHeight, box.bottom);
        if (panel.open && !document.fullscreenElement && bottom > top) {
            const start = first.getBoundingClientRect().top, end = last.getBoundingClientRect().bottom;
            const label = last.querySelector('strong');
            // Scroll only the thumbnail list, never the page under the pointer.
            if (bottom-top >= label.getBoundingClientRect().bottom-start && (start < top || end > bottom)) {
                if (originalTop === null) originalTop = grid.scrollTop;
                grid.scrollTop += start - top - Math.max(0, bottom-top-(end-start))/2;
            }
            if (first.getBoundingClientRect().top >= top-1 && label.getBoundingClientRect().bottom <= bottom+1) {
                trace.remove();
                return;
            }
        }
        // On short screens the sidebar can be entirely below the fold. Show
        // the same thumbnails without moving the molecule or opening details.
        if (!trace.isConnected) {
            trace.replaceChildren(...matches.map(thumbnail));
            views.append(trace);
        }
        // A tap can leave the readout visible. On phones keep the thumbnails
        // in the layout, below the object being inspected, clear of controls.
        if (innerWidth <= 850) {
            trace.classList.add('inline');
            trace.style.removeProperty('max-width');
            const anchor = picks.comparing
                ? views.querySelector('.atom-browser .row-hint')
                : views.querySelector(picks.source === '2d' ? '.charge-map .atom-info' : '.viewer3d .atom-info');
            if (anchor && anchor.nextElementSibling !== trace) anchor.after(trace);
            return;
        }
        trace.classList.remove('inline');
        if (trace.parentElement !== views) views.append(trace);
        const mast = selectionHost.closest('.gradio-container')?.querySelector('.mast');
        const left = mast?.firstElementChild.getBoundingClientRect().right;
        const right = mast?.lastElementChild.getBoundingClientRect().left;
        const mastVisible = !document.fullscreenElement && mast?.getBoundingClientRect().bottom >= 70;
        const header = mastVisible && right-left > matches.length*125+16;
        trace.style.left = (header ? (left+right)/2 : innerWidth/2)+'px';
        trace.style.maxWidth = (header ? right-left-16 : innerWidth-20)+'px';
        // Prefer the empty space between the wordmark and navigation.
        // With the header offscreen keep the inspected atom and its readout free.
        const anchor = {atoms:'tr.current', '2d':'.site.current .target', '3d':'.gl-highlight:not(.gl-charge-focus)'}[picks.source];
        const y = views.querySelector(anchor)?.getBoundingClientRect().top ?? innerHeight;
        trace.classList.toggle('at-bottom', !header && (y < 100 || mastVisible));
    }
    function follow() {
        if (matches.length && !pending) pending = requestAnimationFrame(revealMatches);
    }
    const events = new AbortController();
    const options = {signal:events.signal, passive:true};
    window.addEventListener('resize', follow, options);
    document.addEventListener('fullscreenchange', follow, options);
    document.addEventListener('scroll', e => { if (e.target !== grid) follow(); }, {...options,capture:true});
    stopTracking = () => { events.abort(); resetTrace(); };
    picks.observeGroups((key, reason) => {
        const ready = panel.dataset.selectionKey === key;
        const current = ready ? picks.current : null;
        const next = [];
        for (const {button, indices, sites, labels} of cards) {
            const pos = indices.indexOf(current);
            const match = pos >= 0;
            if (match || button.classList.contains('atom-match')) {
                markAtom(button, current, sites[pos], labels[pos]);
                if (thumbnails.has(button)) markAtom(thumbnails.get(button), current, sites[pos], labels[pos]);
            }
            button.classList.toggle('atom-match', match);
            if (match) next.push(button);
            if (reason === 'hover') continue;
            const n = ready ? indices.filter(i => picks.selected.has(i)).length : 0;
            button.disabled = !ready;
            button.setAttribute('aria-pressed', n === 0 ? 'false' : n === indices.length ? 'true' : 'mixed');
        }
        if (current !== null) active = null;
        if (!next.length) {
            matches = [];
            resetTrace();
            return;
        }
        if (next.length !== matches.length || next.some((b,i) => b !== matches[i])) trace.remove();
        matches = next;
        follow();
    });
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
});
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
