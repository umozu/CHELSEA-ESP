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
