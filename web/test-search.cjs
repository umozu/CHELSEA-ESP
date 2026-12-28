// Run against the packed site, GitHub Pages or the local Gradio app.
// Only CHELSEA_LIVE_NAMES=1 sends the four public test queries to PubChem.
const {chromium}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {serveLocal}=require('./test-browser.cjs');
const output=path.resolve(process.env.TEST_OUTPUT);
const live=process.env.CHELSEA_LIVE_NAMES==='1';
const host='https://pubchem.ncbi.nlm.nih.gov';
// Test records identified by their PubChem compound identifiers.
const records={
    lorazepam:{CID:3958,Title:'Lorazepam',MolecularFormula:'C15H10Cl2N2O2',
        SMILES:'C1=CC=C(C(=C1)C2=NC(C(=O)NC3=C2C=C(C=C3)Cl)O)Cl'},
    caffeine:{CID:2519,Title:'Caffeine',MolecularFormula:'C8H10N4O2',SMILES:'CN1C=NC2=C1C(=O)N(C(=O)N2C)C'},
    'sodium chloride':{CID:5234,Title:'Sodium Chloride',MolecularFormula:'ClNa',SMILES:'[Na+].[Cl-]'},
    '(S)-propranolol':{CID:91536,Title:'Levopropranolol',MolecularFormula:'C16H21NO2',
        SMILES:'CC(C)NC[C@@H](COC1=CC=CC2=CC=CC=C21)O'}
};

// Ball-and-stick images of a connected molecule should be connected at
// every angle. This catches a clipping bug even when WebGL reports success.
function connectedFraction(canvas) {
    const c=document.createElement('canvas'),w=c.width=600,h=c.height=Math.round(600*canvas.height/canvas.width);
    const ctx=c.getContext('2d');
    ctx.drawImage(canvas,0,0,w,h);
    const pix=ctx.getImageData(0,0,w,h).data;
    const mask=new Uint8Array(w*h),queue=new Int32Array(w*h);
    let total=0,largest=0;
    for(let i=0;i<mask.length;i++) {
        if(Math.min(pix[4*i],pix[4*i+1],pix[4*i+2])<238) { mask[i]=1; total++; }
    }
    for(let i=0;i<mask.length;i++) if(mask[i]) {
        let head=0,tail=1;
        queue[0]=i;mask[i]=0;
        while(head<tail) {
            const j=queue[head++];
            for(const k of [j-1,j+1,j-w,j+w]) if(mask[k]) { mask[k]=0;queue[tail++]=k; }
        }
        largest=Math.max(largest,tail);
    }
    return total>1000 ? largest/total : 0;
}
async function main(){
    const server=process.env.CHELSEA_URL?null:await serveLocal();
    const url=process.env.CHELSEA_URL || 'http://127.0.0.1:'+server.address().port+'/';
    const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
        args:['--enable-unsafe-swiftshader']});
    let page;
    try {
        page=await browser.newPage({viewport:{width:1340,height:940}});
        page.setDefaultTimeout(20000);
        const l=s=>page.locator(s).first(), name=l('#compound-name'), button=l('.find-compound');
        const shot=id=>page.screenshot({path:path.join(output,id+'.png')});
        const errors=[],calls=[];
        page.on('pageerror',e=>errors.push(e.message));
        let delayed;
        const started=Promise.withResolvers();
        const headers={'access-control-allow-origin':'*'};
        await page.route(host+'/**',async route=>{
            const req=route.request(), body=[...new URLSearchParams(req.postData())];
            const [[type,term]]=body;
            calls.push({type,term});
            assert.equal(body.length,1);
            assert.equal(req.method(),'POST');
            assert.equal(req.url(),host+'/rest/pug/compound/'+type+'/property/Title,SMILES,MolecularFormula/JSON');
            assert(!req.headers().referer && !req.headers().cookie);
            if(live && Object.hasOwn(records,term)) return route.continue();
            if(term==='absent') return route.fulfill({status:404,headers,body:'Not found'});
            if(['offline','aspirin'].includes(term)) return route.fulfill({status:503,headers,body:'Busy'});
            if(term==='delayed') await new Promise(resolve=>{delayed=resolve;started.resolve();});
            const rows=term==='choose'?[records.caffeine,records.lorazepam]:
                term==='oversize'?[{...records.caffeine,SMILES:'C'.repeat(513)}]:
                term==='incomplete'?[{CID:1,ConnectivitySMILES:'CCO'}]:
                term==='delayed'?[records.caffeine]:[records[term] || Object.values(records).find(r=>r.CID===+term)];
            await route.fulfill({headers,json:{PropertyTable:{Properties:rows}}}).catch(e=>{
                if(term!=='delayed') throw e;
            });
        });
        await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
        await l('.result-name').waitFor({timeout:90000});
        const native=await l('#query').count()>0;
        const smiles=l(native?'#query textarea':'#smiles');
        async function search(term,enter=true) {
            await name.fill(term);
            if(enter) await name.press('Enter'); else await button.click();
        }
        async function result(term,preview=false) {
            const record=records[term];
            await page.locator(preview?'.structure-title strong:visible':'.result-name:visible')
                .filter({hasText:record.Title}).first().waitFor();
            await page.locator('#compound-name:enabled').waitFor();
            await page.waitForFunction(s=>document.querySelector('#query textarea,#smiles').value===s,record.SMILES);
            assert.equal(await l('.compound-status a').getAttribute('href'),host+'/compound/'+record.CID);
            assert.equal(await l('.viewer3d [data-action=labels]').isVisible(),!preview);
            assert.equal(await l('#views [role=tab]').isVisible(),!preview);
            assert.equal(await l('.viewer3d .charge-sum').textContent(),'');
            await page.waitForTimeout(200);
        }
        assert.equal(calls.length,0);
        await name.fill('lorazepam');
        await page.waitForTimeout(350);
        assert.equal(calls.length,0,'typing alone sent a query');
        await button.click();
        await result('lorazepam');
        await shot('lookup');
        await page.getByRole('tab',{name:'2D charges',exact:true}).click();
        await l('.site .short-charge').waitFor();
        const atoms=await page.locator('.site').count();
        assert(atoms>0);
        assert.equal(await page.locator('.site .symbol:visible').count(),atoms);
        assert.equal(await page.locator('.site .short-charge:visible').count(),atoms);
        assert.equal(await page.locator('.site.pinned').count(),0);
        await page.getByRole('tab',{name:'3D surface',exact:true}).click();
        await l('.viewer3d [data-action=select]').click();
        assert.match(await l('.viewer3d .charge-sum').textContent(),/ e/);
        await page.getByRole('tab',{name:'Atoms',exact:true}).click();
        await search('caffeine');
        await result('caffeine',true);
        assert.match(await l('.structure-reason').textContent(),/250/);
        assert.equal(await l('#tools').isVisible(),false);
        const canvas=l('.gl-model');
        const fractions=[];
        await shot('preview');
        for(const key of ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft']){
            for(let k=0;k<5;k++) await canvas.press(key);
            await page.waitForTimeout(180);
            fractions.push(await canvas.evaluate(connectedFraction));
        }
        console.log('Connected fraction at four angles',fractions);
        assert(Math.min(...fractions)>.98);
        await l('[data-action=drawing]').click();
        await l('.structure-image').waitFor();
        assert(await l('.structure-image').evaluate(i=>i.complete && i.naturalWidth>0));
        assert(!(await canvas.isVisible()));
        await shot('drawing');
        await l('[data-action=geometry]').click();
        await canvas.waitFor();
        await search('sodium chloride');
        await result('sodium chloride',true);
        assert(!(await canvas.isVisible()));
        assert(await l('.structure-image').isVisible());
        await search('(S)-propranolol');
        await result('(S)-propranolol');
        assert((await smiles.inputValue()).includes('@@'));
        if(!native) {
            await l('#tab-files').click();
            for(const type of ['json','sdf']){
                const [download]=await Promise.all([page.waitForEvent('download'),
                    l('[data-file='+type+']').click()]);
                const file=path.join(output,'lookup.'+type);
                await download.saveAs(file);
                const content=fs.readFileSync(file,'utf8');
                if(type==='json'){
                    const data=JSON.parse(content);
                    assert.equal(data.pubchem_cid,91536);
                    assert.equal(data.input_smiles,records['(S)-propranolol'].SMILES);
                    assert(data.canonical_smiles.includes('@'));
                } else assert(content.includes('<pubchem_cid>\n91536'));
            }
        }
        console.log('Resolved four compounds via',live?'PubChem':'fixtures');
        await search('absent');
        await l('.lookup-error').waitFor();
        assert.match(await l('.compound-status').innerText(),/No match/);
        assert.equal(await smiles.inputValue(),records['(S)-propranolol'].SMILES);
        await search('offline');
        await l('.lookup-error').waitFor();
        assert.match(await l('.compound-status').innerText(),/unavailable/);
        await search('incomplete');
        await l('.lookup-error').waitFor();
        assert.match(await l('.compound-status').innerText(),/No usable SMILES/);
        await search('oversize');
        await l('.compound-choices button:disabled').waitFor();
        await search('choose');
        await l('.compound-choices button:enabled').waitFor();
        assert.equal(await page.locator('.compound-choices button').count(),2);
        assert.equal(await smiles.inputValue(),records['(S)-propranolol'].SMILES);
        await page.setViewportSize({width:390,height:844});
        await shot('choices');
        await l('.compound-choices button').click();
        await result('caffeine',true);
        await shot('mobile-preview');
        for(const width of [320,390,768,1366]){
            await page.setViewportSize({width,height:850});
            await page.waitForTimeout(120);
            assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow at '+width);
        }
        await search('aspirin');
        await page.locator('.structure-title strong:visible').filter({hasText:'Aspirin'}).waitFor();
        assert.match(await l('.compound-status').innerText(),/built-in/);
        await search('CID 3958');
        await result('lorazepam');
        assert.deepEqual(calls.at(-1),{type:'cid',term:'3958'});
        await search('delayed');
        await Promise.race([started.promise,new Promise((_,reject)=>{
            setTimeout(()=>reject(Error('No delayed lookup received')),5000).unref();
        })]);
        const n=calls.length;
        await smiles.fill('CCO');
        delayed();
        await page.waitForTimeout(450);
        assert.equal(await smiles.inputValue(),'CCO');
        assert.equal(await name.inputValue(),'');
        assert.equal(await l('.compound-status').innerText(),'');
        assert.equal(calls.length,n);
        assert.deepEqual(errors,[]);
        console.log('Passed preview, stereo, ID, recovery, ambiguous matches, mobile, cancellation and request checks.');
    } catch(e) {
        if(page) await page.screenshot({path:path.join(output,'lookup-error.png')});
        throw e;
    } finally { await browser.close(); if(server) server.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
