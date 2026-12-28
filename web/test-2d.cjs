// Regression tests for missing, clipped or stale numbers on the 2D map.
// Use the same environment and arguments as test-browser.cjs.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core'),{serveLocal}=require('./test-browser.cjs');
const examples=require('../assets/examples.json').filter(e=>e.level!=='rejected');
const out=path.resolve(process.env.TEST_OUTPUT);

function inspectMap(numbered) {
    const map=document.querySelector('.charge-map'), frame=map.querySelector('.map-window');
    const bounds=frame.getBoundingClientRect(),svg=frame.querySelector('svg');
    const sites=Array.from(svg.querySelectorAll('.site'));
    const discs=sites.map(s=>s.querySelector('.disc').getBoundingClientRect());
    const boxes=sites.map(s=>s.querySelector('.value rect').getBoundingClientRect());
    const decimal=text=>Number(text.replace('−','-'));
    const errors=[];
    function check(ok,i,msg) { if(!ok) errors.push(i+' '+msg); }
    function inside(box,container) {
        return box.width>0 && box.height>0 && box.left>=container.left-1 && box.top>=container.top-1 &&
            box.right<=container.right+1 && box.bottom<=container.bottom+1;
    }
    sites.forEach((site,i)=>{
        const number=site.querySelector('.number'),symbol=site.querySelector('.symbol');
        const label=numbered?number:symbol;
        check(inside(label.getBoundingClientRect(),discs[i]),i,'atom label missing');
        check(!(numbered?symbol:number).getBoundingClientRect().width,i,'duplicate label');
        check(inside(discs[i],bounds) && inside(boxes[i],bounds),i,'off screen');
        const row=document.querySelector('tr[data-atom="'+i+'"]');
        const charge=site.querySelector(site.classList.contains('pinned')?'.pin-charge':'.short-charge');
        check(inside(charge.getBoundingClientRect(),boxes[i]),i,'charge text missing');
        check(number.textContent===String(i) && site.dataset.atom===String(i),i,'index');
        check(symbol.textContent===row?.cells[1].textContent,i,'symbol');
        check(row && Math.abs(decimal(charge.textContent)-decimal(row.cells[3].textContent))<.00061,i,'charge mismatch');
        const b=boxes[i];
        for(const a of discs){
            const x=(a.left+a.right)/2, y=(a.top+a.bottom)/2;
            const gap=Math.hypot(Math.max(0,b.left-x,x-b.right),Math.max(0,b.top-y,y-b.bottom));
            check(gap>=a.width/2-.1,i,'overlap with atom');
        }
        for(const a of boxes.slice(0,i)) check(a.top>=b.bottom || a.bottom<=b.top ||
            a.left>=b.right || a.right<=b.left,i,'overlap with charge');
    });
    return {count:sites.length,errors,viewBox:svg.getAttribute('viewBox')};
}

async function run() {
    const server=process.env.CHELSEA_URL?null:await serveLocal();
    const url=process.env.CHELSEA_URL || 'http://127.0.0.1:'+server.address().port+'/';
    const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
    try {
        const p=await browser.newPage({viewport:{width:1024,height:768}}), errors=[];
        p.setDefaultTimeout(15000);
        p.on('pageerror',e=>errors.push(e.stack || e.message));
        const l=s=>p.locator(s).first();
        const tab=name=>p.getByRole('tab',{name,exact:true}).click();
        const press=mode=>l('.charge-map [data-mode='+mode+']').click();
        const shot=label=>l('.charge-map').screenshot({path:path.join(out,label+'.png')});
        const verify=async (numbered,stage)=>{
            const state=await p.evaluate(inspectMap,numbered);
            assert(state.count>0);
            if(state.errors.length){
                console.log(stage,errors.slice(0,3),await l('.charge-map').getAttribute('class'));
                await shot('failed-labels');
            }
            assert.equal(state.errors.length,0,stage+' '+JSON.stringify(state.errors.slice(0,5)));
            return state;
        };
        await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
        await l('.result-name').waitFor({timeout:90000});
        assert.equal(await l('.viewer3d [data-action=labels]').innerText(),'Show all charges');
        await tab('Atoms');
        await l('tr[data-atom]').waitFor();
        await tab('2D charges');
        const first=await verify(false,'default');
        assert.equal(first.count,33);
        assert.equal(await l('.charge-map .charge-sum').textContent(),'');
        assert.equal(await p.locator('.site.pinned').count(),0);
        await shot('default');
        await press('charges');
        assert.equal(await p.locator('.map-window .value:visible').count(),0);
        const target=l('.site[data-atom="5"] .target');
        await target.hover();
        assert.match(await l('.charge-map .map-pop').innerText(),/ e$/);
        await target.click();
        assert.equal(await p.locator('.map-window .value:visible').count(),1);
        await l('.charge-map [data-zoom=in]').click();
        await press('charges');
        await press('numbers');
        await verify(true,'show after zoom');
        await tab('3D surface');
        await tab('2D charges');
        await verify(true,'return from 3D');
        await press('select');
        await verify(true,'selected');
        await press('clear');
        assert.equal(await p.locator('.map-window .value:visible').count(),0);
        assert.equal(await l('.charge-map .charge-sum').textContent(),'');
        await press('charges');
        await press('numbers');
        let total=0;
        for(const [i,example] of examples.entries()) {
            if(i) {
                await l('#query textarea,#smiles').fill(example.smiles);
                await l('#predict').click();
                await p.waitForFunction(name=>document.querySelector('.result-name')?.textContent.toLowerCase()===name,example.name);
            }
            await p.setViewportSize({width:390,height:844});
            await p.waitForTimeout(160);
            const phone=await verify(true,example.name+' phone');
            const [, ,w,h]=phone.viewBox.split(' ').map(Number);
            assert(h>w,example.name+' failed portrait placement');
            await shot('phone-'+i);
            await p.setViewportSize({width:1024,height:768});
            await p.waitForTimeout(140);
            const wide=await verify(true,example.name+' desktop');
            assert.equal(phone.count,wide.count);
            assert.equal(await p.locator('.site.pinned').count(),0);
            total+=wide.count;
            console.log(example.name,wide.count,phone.viewBox);
            // Also exercise prediction replacement without changing back to
            // landscape first. Gradio can reuse the same section element.
            if (i%2===0) {
                await p.setViewportSize({width:390,height:844});
                await p.waitForTimeout(100);
            }
        }
        assert.deepEqual(errors,[]);
        console.log('2D labels verified against the atom table for',total,'atoms in both orientations.');
    } finally { await browser.close(); if(server)server.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
