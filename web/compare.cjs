// Execute the generated worker with an isolated local asset reader, using Node 24.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const site = process.argv[2];
const read = name=>fs.readFileSync(path.join(site,name));
const input = JSON.parse(fs.readFileSync(0,'utf8'));
const context = vm.createContext({
    self:{location:{search:''}}, crypto, DecompressionStream, Response, TextDecoder, atob,
    fetch:async name=>new Response(read(name)),
    importScripts(name) {
        const create = require(path.join(site, name));
        context.initCHELSEA = async opts => (context.initModule=await create(opts));
    },
    postMessage(msg) {
        if (msg.type !== 'ready') throw Error(msg.message);
        context.input=input;
        const result=vm.runInContext('compare(input)',context);
        process.stdout.write(JSON.stringify(result));
    }
});

function compare({items,reference}) {
    const f=initModule.cwrap('fixedGeometry','string',['string','number']);
    const fixed=reference.molecules.map(m=>{
        const z=m.species.map(s=>({H:1,C:6,N:7,O:8,F:9,S:16,Cl:17})[s]);
        const q=JSON.parse(f(JSON.stringify({z,coords:m.coords}),weights));
        const d={...m,q,radii:'cosmo'};
        pointSurface(d,false);
        return {q,extrema:d.extrema.map(e=>e.value)};
    });
    const results=items.map(item=>{
        try {
            const d=predict(item,{radii:item.radii || 'cosmo',nconf:1,spacing:.25});
            const art=JSON.parse(depict(d.canonical,d.neighbors[0].smiles,rules));
            if(art.error) throw Error(art.error);
            d.groups=art.groups.map(({name,atoms})=>({name,atoms}));
            buildMesh(d);
            d.area=d.stats.area_A2;
            delete d.mesh;
            delete d.molblock;
            return d;
        } catch(e) {return {error:e.message};}
    });
    return {fixed,results};
}
vm.runInContext(read('worker.js').toString()+'\n'+compare.toString(),context);
