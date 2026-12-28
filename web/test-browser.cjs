// Playwright Core, Node 24. Supply CHROME_PATH and TEST_OUTPUT.
// With no CHELSEA_URL, serve the specified local Pages directory on loopback.
const {chromium}=require('playwright-core');
const path=require('node:path'),assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs');
async function serveLocal(){
 const dir=path.resolve(process.argv[2]);
 const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!/^[\w.-]+$/.test(file)||!fs.existsSync(path.join(dir,file))||!fs.statSync(path.join(dir,file)).isFile()){res.writeHead(404);res.end();return;}
 const type=({js:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml'})[file.split('.').pop()]||'application/octet-stream';
 res.setHeader('Content-Type',type);fs.createReadStream(path.join(dir,file)).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return server;
}

const output=path.resolve(process.env.TEST_OUTPUT);
fs.mkdirSync(output,{recursive:true});
async function main(){
    const server=process.env.CHELSEA_URL?null:await serveLocal();
    const url=process.env.CHELSEA_URL||'http://127.0.0.1:'+server.address().port+'/';
    const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
    try {
        const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
        const errors=[],requests=[];
        page.setDefaultTimeout(12000);
        page.on('pageerror',e=>errors.push(e.message));
        page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,200));});
        page.on('request',r=>{
            if(/^https?:/.test(r.url())) requests.push([r.method(),r.url()]);
        });
        page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url());});
        const l=s=>page.locator(s);
        const shot=name=>page.screenshot({path:path.join(output,name+'.png')});
        const delay=()=>page.waitForTimeout(180);
        const click=s=>l(s).click();
        const visible=s=>l(s).first().waitFor({state:'visible',timeout:90000});
        const sum=async text=>{
            const totals=await l('output.charge-sum').allTextContents();
            assert.deepEqual(totals,[text,text,text]);
        };
        const download=async selector=>{
            const [d]=await Promise.all([page.waitForEvent('download'),click(selector)]);
            const file=path.join(output,d.suggestedFilename());
            await d.saveAs(file);
            assert(fs.statSync(file).size>100);
            return file;
        };
        const start=Date.now();
        const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
        assert.equal(response.status(),200);
        await visible('#summary h2, #retry:not([hidden])');
        assert.equal(await l('#summary h2').textContent(),'Diazepam');
        console.log('Loaded',page.url(),'in',Date.now()-start,'ms. Build',await l('html').getAttribute('data-build'));
        assert.deepEqual(await l('#summary strong').allTextContents().then(a=>a.slice(0,3)),['−41.3','+24.1','3.02']);
        await visible('#gl canvas.gl-model');
        await page.waitForTimeout(500);
        await shot('surface');
        assert(await l('.gl-model').evaluate(c=>c.width>0 && c.height>0 && !!c.getContext('webgl2')));
        const loaded=requests.length;
        const imine=l('[aria-label="Imine"]');
        await imine.hover();
        assert.equal(await l('.gl-preview span').count(),2);
        assert.equal(await l('tr.preview').count(),2);
        assert.equal(await l('.site.preview').count(),2);
        await sum('');
        await imine.click();
        await sum('−0.1892 e');
        assert.equal(await l('tr.pinned').count(),2);
        await click('#dipole');
        await l('#gl .atom-labels').selectOption('numbers');
        await sum('−0.1892 e');
        await delay();
        await shot('dipole');
        const box=await l('.gl-model').boundingBox(), x=box.x+box.width/2,y=box.y+box.height/2;
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x+100,y+50,{steps:5});
        await page.mouse.up();
        await delay();
        await sum('−0.1892 e');
        await download('#gl [data-action=save]');
        await click('#gl [data-action=surface]');
        assert.equal(await l('#gl [data-action=surface]').textContent(),'Show ESP surface');
        await click('#tab-depict');
        await sum('−0.1892 e');
        assert.equal(await l('#map .atom-labels').inputValue(),'numbers');
        await l('#map .atom-labels').selectOption('none');
        assert.equal(await l('#gl .atom-labels').inputValue(),'none');
        assert.equal(await l('.site .number:visible,.site .symbol:visible').count(),0);
        assert.equal(await l('.site .value:visible').count(),33);
        await sum('−0.1892 e');
        await l('#map .atom-labels').selectOption('types');
        await shot('charges');
        assert.equal(await l('.site.pinned').count(),2);
        await click('#map [data-mode=clear]');
        await sum('');
        const site=l('#map .site[data-atom="5"] .target');
        await site.hover();
        assert.match(await l('#map .map-pop').textContent(),/ e$/);
        assert.equal(await l('[data-field=atom]').textContent(),'5');
        await site.click();
        assert.equal(await l('tr.pinned').count(),1);
        await click('#tab-atoms');
        await click('tr[data-atom="6"] .row-pick');
        await sum('−0.1892 e');
        await shot('atoms');
        await click('#table [data-mode=select]');
        await sum('0.0000 e');
        assert.equal(await l('tr.pinned').count(),33);
        await click('#table [data-mode=clear]');
        await sum('');
        await imine.hover();
        assert.equal(await l('tr.preview').count(),2);
        await imine.click();
        await sum('−0.1892 e');
        await click('#tab-surface');
        await click('#gl [data-action=clear]');
        await sum('');
        await click('#gl [data-action=fit]');
        await delay();
        // Click a physical 3D atom by hovering over the projected molecule.
        const rect=await l('.gl-model').boundingBox();
        let found=false;
        for(let k=0;k<80 && !found;k++) {
            const px=rect.x+rect.width/2-22+((k%10)-4.5)*18;
            const py=rect.y+rect.height/2+(Math.floor(k/10)-3.5)*18;
            await page.mouse.move(px,py);
            const number=await l('#gl .atom-info strong').nth(1).textContent();
            if(!/^\d+$/.test(number)) continue;
            await page.mouse.click(px,py);
            assert.equal(await l('.site.pinned').getAttribute('data-atom'),number);
            assert.equal(await l('tr.pinned').getAttribute('data-atom'),number);
            found=true;
        }
        assert(found,'No pickable 3D atom');
        await click('#gl [data-action=clear]');
        await click('.nearest summary');
        assert.match(await l('.nearest strong').textContent(),/0\.750/);
        await delay();
        assert(await l('.nearest img, .group-card img').evaluateAll(imgs=>imgs.length>=7 && imgs.every(i=>i.naturalWidth>1)));
        await click('#tab-stats');
        assert.equal(await l('#stats rect').count(),48);
        await shot('stats');
        await click('#tab-files');
        for(const k of ['sdf','xyz','pqr','atoms','points','ply','json']) await download('[data-file="'+k+'"]');
        const json=JSON.parse(fs.readFileSync(path.join(output,'Diazepam_summary.json'),'utf8'));
        assert.equal(json.paper_doi,'10.1038/s41597-026-08831-7');
        assert.equal(json.chelpg_charges_e.length,33);
        assert.equal(json.software_author,'Umut Ozuguzel');
        await click('#tab-surface');
        await click('#tab-batch');
        await click('#load-examples');
        await click('#run');
        await visible('#batch-sdf:enabled');
        assert.equal(await l('#rows button').count(),14);
        assert.equal(await l('#progress').textContent(),'10 of 14 predicted');
        await download('#batch-csv');
        await download('#batch-sdf');
        await l('#rows button').nth(2).click();
        await page.waitForFunction(()=>document.querySelector('#summary h2')?.textContent==='Trimethoprim');
        await shot('batch');
        await l('#rows button').nth(10).click();
        await visible('#message.error');
        assert.equal(await l('#views').isVisible(),false);
        await l('#rows button').nth(1).click();
        await page.waitForFunction(()=>document.querySelector('#summary h2')?.textContent==='Sulfamethoxazole');
        const csvIn='id,smiles\n"Sample, one",CN1C2=CC=C(Cl)C=C2C(=NCC1=O)C1=CC=CC=C1\n=1+1,CCO\n';
        await l('#file').setInputFiles({name:'inputs.csv',mimeType:'text/csv',buffer:Buffer.from(csvIn)});
        await page.waitForFunction(()=>document.querySelector('#list').value.startsWith('id,smiles'));
        await click('#run');
        await page.waitForFunction(()=>document.querySelector('#progress').textContent==='1 of 2 predicted');
        assert.equal(await l('#summary h2').textContent(),'Sample, one');
        await click('#tab-single');
        await l('#smiles').fill('CCO');
        await click('#predict');
        await visible('#message.error');
        assert.match(await l('#message').textContent(),/250/);
        const custom='COc1ccc2c(c1)-c1onc(C(=O)NCc3cccs3)c1CC2';
        await l('#smiles').fill(custom);
        await click('#single summary');
        await l('#nconf').fill('3');
        await l('#radii').selectOption('bondi');
        await click('#predict');
        await visible('#summary h2');
        assert.equal(await l('#summary h2').textContent(),'Prediction');
        assert.match(await l('#summary').textContent(),/Lowest-energy/);
        const file=await downloadAfterTab();
        async function downloadAfterTab() {
            await click('#tab-files');
            return await download('[data-file=json]');
        }
        const result=JSON.parse(fs.readFileSync(file,'utf8'));
        assert.equal(result.input_smiles,custom);
        assert.equal(result.surface_radii,'bondi');
        assert(result.n_conformers>=1 && result.n_conformers<=3);
        assert.deepEqual(requests.slice(loaded),[],'Input processing made an HTTP request');
        assert(requests.every(([method,u])=>method==='GET' && u.startsWith(url)));
        await click('#tab-surface');
        await click('#single summary');
        for(const width of [320,390,768,1024,1366]) {
            await page.setViewportSize({width,height:844});
            await delay();
            assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Page overflow at '+width);
            if(width===390) {
                await l('#viewer').evaluate(el=>el.scrollIntoView());
                await shot('mobile');
            }
        }
        assert.deepEqual(errors,[]);
        console.log('Passed 3D, 2D, table, groups, sums, rotation, files, batch, custom SMILES, rejection, privacy and width checks.');
    } finally { await browser.close(); if(server) server.close(); }
}
module.exports={serveLocal};
if(require.main===module) main().catch(e=>{console.error(e); process.exitCode=1;});
