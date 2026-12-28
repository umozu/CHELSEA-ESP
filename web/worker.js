// All downloads are static, same-origin and independent of the submitted molecule.
const version = self.location.search;
importScripts('engine.js' + version);

async function load(name) {
    const response=await fetch(name+'.bin'+version);
    if(!response.ok) throw Error('Unable to load '+name+' (HTTP '+response.status+').');
    const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    if (bytes.byteLength!==spec.blobs[name].length || hex!==spec.blobs[name].sha256)
        throw Error('Unexpected '+name+' contents. Reload the page.');
    return bytes;
}

let evaluate, depict, preview, domain, weights;
let batch=[], stopped=false;
const rules=JSON.stringify({patterns:spec.patterns,rings:spec.rings});

async function initialize() {
    const [engine,model,ref,smiles]=await Promise.all([
        load('engine').then(bytes=>WebAssembly.compile(bytes)).then(module=>initCHELSEA({
            instantiateWasm(imports,receive) {
                const instance=new WebAssembly.Instance(module,imports);
                receive(instance,module);
                return instance.exports;
            },
            printErr:()=>{}
        })),
        load('weights'),load('reference'),load('smiles')
    ]);
    weights=engine._malloc(model.byteLength);
    engine.HEAPU8.set(new Uint8Array(model),weights);
    evaluate=engine.cwrap('evaluate','string',['string','number','number']);
    depict=engine.cwrap('depict','string',['string','string','string']);
    preview=engine.cwrap('preview','string',['string']);
    domain=unpackReference(ref,smiles);
    postMessage({type:'ready'});
}

function predict(item,settings) {
    const d=JSON.parse(evaluate(item.smiles,settings.nconf,weights));
    if(d.error) throw Error(d.error);
    Object.assign(d,item,settings);
    domain(d);
    pointSurface(d,false);
    return d;
}

function display(prediction,index=null) {
    const d={...prediction};
    d.art=JSON.parse(depict(d.canonical,d.neighbors[0].smiles,rules));
    if(d.art.error) throw Error(d.art.error);
    pointSurface(d,true);
    buildMesh(d);
    postMessage({type:'result',d,index});
}

async function runBatch(items,settings) {
    stopped=false;
    batch=[];
    for(const item of items) {
        if(stopped) break;
        let row;
        try { row=predict(item,{...settings,nconf:1}); }
        catch(e) { row={...item,error:e.message,level:'rejected'}; }
        batch.push(row);
        postMessage({type:'row',row});
        // Yield between molecules so Stop remains responsive.
        await new Promise(resolve=>setTimeout(resolve,0));
    }
    const first=batch.findIndex(row=>!row.error);
    if(first>=0) display(batch[first],first);
    postMessage({type:'complete',stopped});
}

self.onmessage=async ({data})=>{
    try {
        if(data.type==='predict') display(predict(data.item,data.settings));
        if(data.type==='batch') await runBatch(data.items,data.settings);
        if(data.type==='show') display(batch[data.index],data.index);
        if(data.type==='stop') stopped=true;
    } catch(e) {
        if(data.type==='predict' && data.item.lookup) {
            const drawing=JSON.parse(preview(data.item.smiles));
            if(drawing.svg) {
                postMessage({type:'preview',drawing,name:data.item.name,reason:e.message});
                return;
            }
        }
        postMessage({type:'error',message:e.message || 'Could not compute this molecule.'});
    }
};
initialize().catch(e=>postMessage({type:'fatal',message:e.message || 'The browser engine could not start.'}));
