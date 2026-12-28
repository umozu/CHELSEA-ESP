// Inspect the same molecule from all three directions, on the site or Gradio.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{serveLocal}=require('./test-browser.cjs');

function checkRows() {
    const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
    const canvas=one('.gl-model'), gl=canvas.getContext('webgl2');
    const program=gl.getParameter(gl.CURRENT_PROGRAM);
    const uniform=name=>gl.getUniform(program,gl.getUniformLocation(program,name));
    const [ox,oy]=uniform('origin'), scale=uniform('scale');
    const ratio=one('.gl-notes').getContext('2d').getTransform().a;
    const rows=all('tr[data-atom]'), ring=one('.gl-highlight:not(.gl-charge-focus)');
    const cards=all('.group-card');
    const pinned=()=>all('tr.pinned,.charge-sum,.group-card').map(el=>
        el.dataset.atom??el.getAttribute('aria-pressed')??el.textContent).join('|');
    const snapshot=pinned(), errors=[];
    const box=one('.row-scroll').getBoundingClientRect();
    for(const row of rows) {
        const id=row.dataset.atom, name=row.cells[1].textContent+id, q=row.cells[3].textContent;
        const check=(ok,msg)=>{if(!ok) errors.push(name+' '+msg);};
        row.cells[3].dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse'}));
        check(row.classList.contains('current') && all('tr.current').length===1,'row');
        check(cards.every(b=>b.classList.contains('atom-match')===b.title.split(', ').includes(name)),'functional groups');
        check(!one('tr.preview,.site.preview,.gl-preview span'),'group preview replaced single atom');
        check(one('.site.current')?.dataset.atom===id && all('.site.current').length===1,'2D atom');
        check(one('.leaders line.current')?.dataset.atom===id,'2D connector');
        const [x,y]=uniform('spheres['+id+']');
        check(!ring.hidden && Math.abs(parseFloat(ring.style.left)-(ox+x*scale)/ratio)<1 &&
            Math.abs(parseFloat(ring.style.top)-(canvas.height-oy-y*scale)/ratio)<1,'3D projection');
        check(all('.viewer3d .atom-info strong')[1].textContent===id,'3D index');
        for(const panel of ['#depict','#surface']) {
            const tag=one(panel+' .map-pop'), r=tag.getBoundingClientRect(), f=one(panel).getBoundingClientRect();
            check(tag.textContent===name+'  '+q+' e',panel+' '+tag.textContent+' expected '+q);
            check(r.width>0 && r.left>=f.left-1 && r.right<=f.right+1 && r.top>=f.top-1 && r.bottom<=f.bottom+1,
                panel+' clipped');
        }
        check(row.cells[3].getBoundingClientRect().right<box.right+1,'charge column clipped');
        check(snapshot===pinned(),'selection changed');
    }
    one('.atom-browser tbody').dispatchEvent(new PointerEvent('pointerleave'));
    if(one('tr.current,.site.current,.viewer3d.inspecting,.map-pop:not([hidden]),.atom-match,.group-trace')) errors.push('stale hover');
    return {errors,n:rows.length};
}

async function run() {
    const server=process.env.CHELSEA_URL?null:await serveLocal();
    const url=process.env.CHELSEA_URL||'http://127.0.0.1:'+server.address().port+'/';
    const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
        args:['--enable-unsafe-swiftshader']});
    try {
        const page=await browser.newPage({viewport:{width:1360,height:960},hasTouch:true});
        page.setDefaultTimeout(15000);
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        const l=s=>page.locator(s).first(), row=i=>l('tr[data-atom="'+i+'"]');
        const site=i=>l('.site[data-atom="'+i+'"] .target'), canvas=l('.gl-model');
        const table=l('.row-scroll'), sum=l('.atom-browser .charge-sum');
        const settle=()=>page.evaluate(async()=>{for(let i=0;i<4;i++) await new Promise(requestAnimationFrame);});
        const tab=async name=>{await page.getByRole('tab',{name,exact:true}).click();await settle();};
        const matches=()=>page.locator('.group-card.atom-match strong').allTextContents();
        const check=async id=>{
            assert.equal(await l('tr.current').getAttribute('data-atom'),String(id));
            assert.equal(await l('.site.current').getAttribute('data-atom'),String(id));
            const q=await row(id).locator('td:nth-child(4)').textContent();
            for(const panel of ['#depict','#surface']) {
                const tag=l(panel+' .map-pop');
                assert(await tag.isVisible() && (await tag.textContent()).endsWith(id+'  '+q+' e'));
            }
            assert(await l('.gl-highlight:not(.gl-charge-focus)').isVisible());
        };
        const leave=async()=>{
            await l('.row-count').hover();
            assert.equal(await page.locator('tr.current,.site.current,.viewer3d.inspecting,.map-pop:not([hidden]),.atom-match,.group-trace').count(),0);
        };
        const verify=async label=>{
            await settle();
            const result=await page.evaluate(checkRows);
            assert.deepEqual(result.errors,[],label+' '+result.errors.slice(0,4).join(', '));
            assert(result.n>0);
            return result.n;
        };
        await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
        await l('.result-name').waitFor({timeout:90000});
        // Open Atoms first, without visiting 2D to initialize it.
        await tab('Atoms');
        await l('#views.atom-compare').waitFor();
        assert(await site(0).isVisible() && await canvas.isVisible());
        await row(5).locator('td:nth-child(4)').hover();
        await check(5);
        assert.deepEqual(await matches(),['Imine']);
        const center=await l('.gl-highlight').evaluate(el=>({x:parseFloat(el.style.left),y:parseFloat(el.style.top)}));
        await leave();
        await canvas.hover({position:center});
        await check(5);
        assert.deepEqual(await matches(),['Imine']);
        await leave();
        await site(31).hover();
        await check(31);
        assert.deepEqual(await matches(),['Benzene 2']);
        assert(await table.evaluate(el=>el.scrollTop>0));
        await leave();
        assert.equal(await table.evaluate(el=>el.scrollTop),0);
        assert.equal(await sum.textContent(),'');
        // On a touchscreen laptop an automatic scroll can bring another
        // row under a stationary mouse. Keep the tapped atom in control.
        await page.setViewportSize({width:320,height:712});
        await l('#views').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
        await settle();
        await row(1).locator('td:nth-child(2)').hover();
        await settle();
        const tableTop=()=>table.evaluate(el=>el.getBoundingClientRect().top);
        const top=await tableTop();
        await site(31).tap();
        await settle();
        await check(31);
        assert.deepEqual(await matches(),['Benzene 2']);
        assert.deepEqual(await page.locator('.group-trace strong').allTextContents(),await matches());
        assert.equal(await tableTop(),top);
        assert(await table.evaluate(el=>el.scrollTop>0));
        await row(29).locator('td:nth-child(2)').hover();
        await check(29);
        await leave();
        await l('.atom-browser [data-mode=clear]').click();
        await page.setViewportSize({width:1360,height:960});
        await settle();
        await row(5).click();
        const total=await sum.textContent();
        assert(total);
        await l('.atom-browser [data-action=filter]').click();
        await site(3).hover();
        await check(3);
        assert.deepEqual(await matches(),['Lactam']);
        assert.equal(await l('.group-card[aria-label="Imine"]').getAttribute('aria-pressed'),'mixed');
        assert.equal(await sum.textContent(),total);
        assert.equal(await page.locator('tr.pinned').count(),1);
        await leave();
        assert(!(await row(3).isVisible()));
        await l('.atom-browser [data-action=filter]').click();
        await l('th:nth-child(4) button').click();
        await verify('sorted');
        await l('.atom-browser th:last-child button').focus();
        await page.keyboard.press('Tab');
        await check(await l('tr[data-atom]').getAttribute('data-atom'));
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('tr.current').count(),0);
        await l('.atom-browser [data-mode=clear]').click();
        assert.equal(await sum.textContent(),'');
        await tab('2D charges');
        for(let i=0;i<3;i++) await l('.charge-map [data-zoom=in]').click();
        const window2d=l('.map-window');
        await window2d.evaluate(el=>el.scrollTo(90,90));
        await settle();
        const readPan=()=>window2d.evaluate(el=>[el.scrollLeft,el.scrollTop,el.scrollWidth]);
        const before=await readPan();
        assert(before[0] && before[1]);
        await tab('Atoms');
        await tab('2D charges');
        assert.deepEqual(await readPan(),before);
        await l('.charge-map [data-zoom=fit]').click();
        await tab('3D surface');
        assert.equal(await l('.viewer3d [data-action=surface]').innerText(),'Hide ESP surface');
        await l('.viewer3d [data-action=surface]').click();
        await tab('Atoms');
        await verify('bare model');
        await tab('3D surface');
        assert.equal(await l('.viewer3d [data-action=surface]').innerText(),'Show ESP surface');
        await l('.viewer3d [data-action=surface]').click();
        await tab('Atoms');
        let totalAtoms=0;
        const examples=require('../assets/examples.json').filter(e=>e.level!=='rejected');
        for(const [i,item] of examples.entries()) {
            if(i) {
                await l('#query textarea,#smiles').fill(item.smiles);
                await l('#predict').click();
                await page.waitForFunction(n=>document.querySelector('.result-name')?.textContent.toLowerCase()===n,item.name);
                await tab('Atoms');
            }
            totalAtoms+=await verify(item.name);
            if(item.name==='propranolol') {
                // Two carbons belong to both fused rings. Verify the two
                // thumbnails, plus cleanup on a direct move to a nonmember.
                await page.setViewportSize({width:1360,height:1440});
                await settle();
                const grid=l('.group-grid');
                await grid.evaluate(el=>{el.scrollTop=0;});
                const start=await page.evaluate(()=>scrollY);
                await site(13).hover();
                await settle();
                assert.deepEqual(await matches(),['Benzene 1','Benzene 2']);
                assert.equal(await page.evaluate(()=>scrollY),start);
                assert(await grid.evaluate(el=>el.scrollTop>0));
                assert.equal(await page.locator('.group-trace').count(),0);
                await site(0).hover();
                assert.deepEqual(await matches(),[]);
                assert.equal(await grid.evaluate(el=>el.scrollTop),0);
                await page.setViewportSize({width:1360,height:740});
                await settle();
                await site(18).hover();
                await settle();
                assert.deepEqual(await matches(),['Benzene 1','Benzene 2']);
                assert.deepEqual(await page.locator('.group-trace strong').allTextContents(),await matches());
                await leave();
                await page.setViewportSize({width:1360,height:960});
            }
            await canvas.press('ArrowRight');
            await verify(item.name+' rotated');
            for(const width of [390,320]) {
                await page.setViewportSize({width,height:844});
                await verify(item.name+' '+width);
            }
            await page.setViewportSize({width:1360,height:960});
        }
        await row(0).locator('td:nth-child(2)').tap();
        assert.equal(await page.locator('tr.pinned').count(),1);
        assert.equal(await page.locator('tr.current').count(),0);
        assert.deepEqual(errors,[]);
        console.log('Linked table, thumbnails, 2D and 3D hover passed for',examples.length,'molecules and',totalAtoms,'atoms.');
    } finally {await browser.close();if(server) server.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
