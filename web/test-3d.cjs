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
    const cards=[...document.querySelectorAll('.group-card')];
    const errors=[], names=new Set(), charges=new Set(), boxes=[];
    const check=(yes,msg)=>{if(!yes) errors.push(msg);};
    const decimal=text=>Number(text.replace('−','-'));
    const ring=document.querySelector('.viewer3d .gl-highlight:not(.gl-charge-focus)');
    const focus=document.querySelector('.gl-charge-focus'), link=document.querySelector('.gl-link');
    const tip=document.querySelector('.viewer3d .map-pop');
    const selection=()=>[...document.querySelectorAll('tr.pinned,.charge-sum')].map(el=>el.dataset.atom??el.textContent).join('|');
    const before=selection(), tags=new Map();
    // Read the projected ball centers from WebGL independently of the hit list.
    const gl=canvas.getContext('webgl2'), program=gl.getParameter(gl.CURRENT_PROGRAM);
    const uniform=name=>gl.getUniform(program,gl.getUniformLocation(program,name));
    const [ox,oy]=uniform('origin'), scale=uniform('scale'), ratio=overlay.getContext('2d').getTransform().a;
    const centers=Array.from(rows,(_,i)=>{
        const [x,y]=uniform('spheres['+i+']');
        return [(ox+x*scale)/ratio,(canvas.height-oy-y*scale)/ratio];
    });
    const move=(x,y)=>{
        canvas.dispatchEvent(new PointerEvent('pointermove',{isPrimary:true,pointerType:'mouse',
            clientX:frame.left+x,clientY:frame.top+y}));
        const id=info[1].textContent;
        check(cards.every(c=>c.classList.contains('atom-match')===c.dataset.atoms.split(',').includes(id)),
            'wrong functional groups for '+id);
        check(cards.every(c=>c.querySelector('.group-spot')?.dataset.atom===
            (c.classList.contains('atom-match')?id:undefined)), 'wrong thumbnail atom for '+id);
    };
    const at=(el,x,y)=>!el.hidden && Math.abs(parseFloat(el.style.left)-x)<1 && Math.abs(parseFloat(el.style.top)-y)<1;
    function checkPair(id,tag) {
        check(document.querySelector('tr.current')?.dataset.atom===String(id),'wrong table row '+id);
        check(at(ring,...centers[id]),'ring off atom '+id);
        check(ring.classList.contains('pinned')===document.querySelector('tr[data-atom="'+id+'"]').classList.contains('pinned'),
            'incorrect gold pin '+id);
        check(at(focus,tag.x,tag.y) && focus.textContent===tag.text && !link.hidden && tip.hidden,'unlinked pair '+id);
        check(getComputedStyle(ring).borderColor==='rgb(8, 103, 86)' &&
            getComputedStyle(focus).backgroundColor==='rgb(195, 244, 228)','hover styling '+id);
    }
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
        move(x,y);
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
            tags.set(id,{x,y,text});
            checkPair(id,tags.get(id));
            charges.add(id);
        }
    }
    // Check the other direction, including bare atoms in No label mode.
    // Some centers are hidden behind another atom or bond in a 3D projection.
    let hit=0;
    for(const [i,[x,y]] of centers.entries()) {
        move(x,y);
        const id=info[1].textContent;
        if(id!==String(i)) continue;
        hit++;
        if(tags.has(id)) checkPair(id,tags.get(id));
        else check(at(ring,x,y) && focus.hidden && link.hidden && !tip.hidden &&
            tip.textContent===info[2].textContent,'hidden charge hover '+id);
    }
    check(hit>rows.length/3,'too few projected atoms responded');
    check(before===selection(),'hover changed selections or charge sums');
    canvas.dispatchEvent(new PointerEvent('pointerleave',{isPrimary:true,pointerType:'mouse'}));
    check(!document.querySelector('tr.current'),'lingering table row');
    check(!document.querySelector('.group-card.atom-match,.group-spot,.group-trace'),'lingering group');
    check(focus.hidden && ring.hidden && link.hidden && tip.hidden && !info[1].textContent,'lingering hover');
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
        // Use real mouse movement on both targets. A trip to empty space
        // between them ensures each target activates the highlight by itself.
        const hoverPair=async (position,name)=>{
            await canvas.hover({position});
            const ring=l('.gl-highlight:not(.gl-charge-focus)'), focus=l('.gl-charge-focus');
            const read=()=>l('.viewer3d .atom-info').innerText();
            const fields=await read(), text=await focus.textContent();
            assert.match(text,/[−+]\d\.\d{3}/);
            assert(await ring.isVisible() && await focus.isVisible());
            const center=await ring.evaluate(el=>({x:parseFloat(el.style.left),y:parseFloat(el.style.top)}));
            const fromCharge=await shot(name+'-charge');
            // The middle of the first example's connector is clear of other
            // atoms. The highlight should stay lit when tracing that line.
            if(name==='hover') {
                const middle={x:(center.x+position.x)/2,y:(center.y+position.y)/2};
                await canvas.hover({position:middle});
                assert.equal(await focus.textContent(),text);
                const color=await l('.gl-link').evaluate((c,{x,y})=>{
                    const pen=c.getContext('2d'), ratio=pen.getTransform().a;
                    return [...pen.getImageData(x*ratio,y*ratio,1,1).data];
                },middle);
                assert.deepEqual(color,[8,115,96,255]);
            }
            await canvas.hover({position:{x:8,y:8}});
            assert(await ring.isHidden() && await focus.isHidden());
            await canvas.hover({position:center});
            assert.equal(await read(),fields);
            assert.equal(await focus.textContent(),text);
            assert(await ring.isVisible() && await focus.isVisible());
            const fromAtom=await shot(name+'-atom');
            assert(fromAtom.equals(fromCharge),'Different highlights from the two ends of '+name);
        };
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
        await hoverPair(first,'hover');
        await sums('');
        await canvas.click({position:first});
        await settle();
        const id=await l('tr.pinned').getAttribute('data-atom');
        const q=await l('tr.pinned td:nth-child(4)').textContent();
        await sums(q+' e');
        await press('surface');
        await settle();
        const pinned=await l('.gl-notes').evaluate(c=>{
            const tag=c.getContext('2d').labels.find(t=>t.text.endsWith(' e'));
            return {x:tag.x,y:tag.y};
        });
        await hoverPair(pinned,'hover-pinned-surface');
        assert(await l('.gl-highlight.pinned').isVisible());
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
