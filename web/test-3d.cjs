// Exercise the actual WebGL viewer on the built site or local Gradio app.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{serveLocal}=require('./test-browser.cjs');
const out=path.resolve(process.env.TEST_OUTPUT);

// Observe what the 3D overlay paints, without exposing application state or
// shipping a testing API. Coordinates below are CSS pixels before scaling.
function recordOverlay() {
    const ctx=CanvasRenderingContext2D.prototype;
    for(const name of ['clearRect','roundRect','fillText']) {
        const draw=ctx[name];
        ctx[name]=function(...args) {
            if(this.canvas.classList.contains('gl-notes')) {
                if(name==='clearRect') this.labels=[];
                if(name==='roundRect') this.rect=args;
                if(name==='fillText') {
                    const [text,x,y]=args;
                    this.labels.push({text,x,y,w:this.measureText(text).width,box:this.rect});
                    this.rect=null;
                }
            }
            return draw.apply(this,args);
        };
    }
}
function inspectLabels(numbers) {
    const overlay=document.querySelector('.gl-notes');
    const labels=overlay.getContext('2d').labels;
    const canvas=document.querySelector('.gl-model'), frame=canvas.getBoundingClientRect();
    const info=document.querySelectorAll('.viewer3d .atom-info strong');
    const rows=document.querySelectorAll('tr[data-atom]');
    const errors=[], names=new Set(), charges=new Set(), boxes=[];
    const check=(yes,msg)=>{if(!yes) errors.push(msg);};
    const decimal=text=>Number(text.replace('−','-'));
    for(const {text,x,y,w,box} of labels) {
        if(text.startsWith('μ')) continue;
        const [left,top,width,height]=box || [x-w/2,y-8,w,16];
        check(left>=0 && top>=0 && left+width<=frame.width+1 && top+height<=frame.height+1,'clipped '+text);
        check(w<=width,'text overflow '+text);
        for(const [u,v,a,b,s] of boxes) {
            check(left>=u+a || left+width<=u || top>=v+b || top+height<=v,'overlap '+text+' / '+s);
        }
        boxes.push([left,top,width,height,text]);
        // Test the displayed labels as pick targets, even for atoms behind others.
        canvas.dispatchEvent(new PointerEvent('pointermove',{isPrimary:true,pointerType:'mouse',
            clientX:frame.left+x,clientY:frame.top+y}));
        const id=info[1].textContent;
        const row=document.querySelector('tr[data-atom="'+id+'"]');
        if(!row) {errors.push('no hit '+text);continue;}
        const symbol=row.cells[1].textContent, q=row.cells[3].textContent;
        const parts=text.split(/\s+/);
        if(!/^[+−]/.test(text)) {
            check(parts[0]===(numbers?id:symbol),'name '+text+' for '+symbol+id);
            names.add(id);
        }
        const value=parts.find(s=>/^[+−]/.test(s));
        if(value) {
            check(Math.abs(decimal(value)-decimal(q))<.00061,'value '+text+' expected '+q);
            check(info[0].textContent.includes(symbol) && info[2].textContent===q+' e','hover '+symbol+id);
            const focus=document.querySelector('.gl-charge-focus');
            check(!focus.hidden && Math.abs(parseFloat(focus.style.left)-x)<1 &&
                Math.abs(parseFloat(focus.style.top)-y)<1,'unlinked hover '+id);
            charges.add(id);
        }
    }
    canvas.dispatchEvent(new PointerEvent('pointerleave',{isPrimary:true,pointerType:'mouse'}));
    check(document.querySelector('.gl-charge-focus').hidden,'lingering hover');
    return {count:rows.length,names:names.size,charges:charges.size,errors,labels:labels.length};
}

async function run() {
    const server=process.env.CHELSEA_URL?null:await serveLocal();
    const url=process.env.CHELSEA_URL || 'http://127.0.0.1:'+server.address().port+'/';
    const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
        args:['--enable-unsafe-swiftshader']});
    try {
        const page=await browser.newPage({viewport:{width:1360,height:980}});
        page.setDefaultTimeout(20000);
        await page.addInitScript(recordOverlay);
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        const l=s=>page.locator(s).first();
        const tab=name=>page.getByRole('tab',{name,exact:true}).click();
        const btn=key=>l('.viewer3d [data-action='+key+']');
        const labels=l('.viewer3d .atom-labels');
        const press=key=>btn(key).click();
        const shot=name=>l('.gl-frame').screenshot({path:path.join(out,name+'.png')});
        const canvas=l('.gl-model');
        const settle=()=>page.evaluate(()=>new Promise(resolve=>{
            // ResizeObserver can schedule a second paint when a dense view grows.
            let n=4;
            function tick(){if(--n) requestAnimationFrame(tick);else resolve();}
            requestAnimationFrame(tick);
        }));
        const verify=async (name,numbers=false)=>{
            await settle();
            const state=await page.evaluate(inspectLabels,numbers);
            if(!state.count || state.names!==state.count || state.charges!==state.count || state.errors.length) {
                await shot('failed-'+name);
                assert.fail(name+' '+JSON.stringify(state));
            }
            assert.equal(await btn('labels').innerText(),'Hide all charges');
            assert.equal(await labels.inputValue(),numbers?'numbers':'types');
            return state.count;
        };
        const checkCounts=async (names,charges)=>{
            await settle();
            const state=await page.evaluate(inspectLabels,false);
            assert.deepEqual(state.errors,[]);
            assert.deepEqual([state.names,state.charges],[names,charges]);
        };
        const sums=async expected=>{
            for(const s of await page.locator('output.charge-sum').allTextContents()) assert.equal(s,expected);
        };
        await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
        await l('.result-name').waitFor({timeout:90000});
        // Mount lazy table and map components on the Gradio version.
        await tab('Atoms');
        await l('tr[data-atom]').waitFor();
        await tab('2D charges');
        await l('.site .short-charge').waitFor();
        await tab('3D surface');
        assert.equal(await btn('surface').innerText(),'Hide ESP surface');
        assert.equal(await btn('labels').innerText(),'Show all charges');
        assert.equal(await labels.inputValue(),'none');
        await press('surface');
        assert.equal(await btn('surface').innerText(),'Show ESP surface');
        assert.equal(await verify('default'),33);
        await sums('');
        assert.equal(await page.locator('tr.pinned').count(),0);
        await shot('default');
        await labels.selectOption('numbers');
        await verify('indices',true);
        await labels.selectOption('none');
        await checkCounts(0,33);
        await canvas.press('ArrowRight');
        await checkCounts(0,33);
        await tab('2D charges');
        assert.equal(await l('.charge-map .atom-labels').inputValue(),'none');
        assert.equal(await page.locator('.site .number:visible,.site .symbol:visible').count(),0);
        await l('.charge-map .atom-labels').selectOption('types');
        await tab('3D surface');
        await verify('symbols');
        await press('labels');
        await checkCounts(33,0);
        await press('labels');
        await verify('shown');
        await press('clear');
        await checkCounts(0,0);
        await press('surface');
        await press('surface');
        await verify('reopened');
        // Pin an actual charge chip. Its highlight and sum must survive
        // showing the surface again, changing tabs and hiding the surface.
        const first=await l('.gl-notes').evaluate(c=>{
            const tag=c.getContext('2d').labels.find(t=>/[−+]\d\.\d{3}/.test(t.text));
            return {x:tag.x,y:tag.y};
        });
        await canvas.click({position:first});
        await settle();
        const id=await l('tr.pinned').getAttribute('data-atom');
        const q=await l('tr.pinned td:nth-child(4)').textContent();
        await sums(q+' e');
        await press('surface');
        await sums(q+' e');
        assert.equal(await btn('labels').innerText(),'Show all charges');
        await tab('2D charges');
        assert.equal(await l('.site.pinned').getAttribute('data-atom'),id);
        assert.equal(await page.locator('.site .symbol:visible').count(),33);
        await tab('3D surface');
        await press('surface');
        await verify('pinned');
        await sums(q+' e');
        await tab('Atoms');
        await l('[data-mode=clear]:visible').click();
        await tab('3D surface');
        await checkCounts(0,0);
        await sums('');
        await press('surface');
        let total=0;
        const examples=require('../assets/examples.json').filter(e=>e.level!=='rejected');
        for(const [i,item] of examples.entries()) {
            if(i) {
                await l('#query textarea,#smiles').fill(item.smiles);
                await l('#predict').click();
                await page.waitForFunction(n=>document.querySelector('.result-name')?.textContent.toLowerCase()===n,item.name);
            }
            assert.equal(await btn('surface').innerText(),'Hide ESP surface');
            assert.equal(await btn('labels').innerText(),'Show all charges');
            await press('surface');
            const n=await verify(item.name);
            await labels.selectOption('none');
            await checkCounts(0,n);
            await labels.selectOption('numbers');
            await verify(item.name+'-indices',true);
            await labels.selectOption('types');
            await sums('');
            for(const key of ['ArrowUp','ArrowRight','ArrowRight']) await canvas.press(key);
            await verify(item.name+'-rotated');
            await page.setViewportSize({width:390,height:844});
            await verify(item.name+'-phone');
            await labels.selectOption('none');
            await checkCounts(0,n);
            await labels.selectOption('numbers');
            await verify(item.name+'-phone-indices',true);
            await labels.selectOption('types');
            await settle();
            if(i===0 || i===examples.length-1) await shot('phone-'+item.name);
            await press('select');
            await verify(item.name+'-selected');
            assert.equal(await page.locator('tr.pinned').count(),n);
            await page.setViewportSize({width:320,height:844});
            await verify(item.name+'-narrow');
            await press('clear');
            await press('surface');
            await press('surface');
            await verify(item.name+'-narrow-default');
            await page.setViewportSize({width:1360,height:980});
            total+=n;
        }
        assert.deepEqual(errors,[]);
        console.log('Checked 3D element and CHELPG labels for',total,'atoms across',examples.length,
            'examples at desktop and phone widths, rotation, full selection, hover, toggles and pinning.');
    } finally { await browser.close(); if(server)server.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
