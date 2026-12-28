// Regression tests for missing, clipped or stale numbers on the 2D map.
// Use the same environment and arguments as test-browser.cjs.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core'),{serveLocal}=require('./test-browser.cjs');
const examples=require('../assets/examples.json').filter(e=>e.level!=='rejected');
const out=path.resolve(process.env.TEST_OUTPUT);

function inspectMap(mode) {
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
        for(const [kind,node] of [['numbers',number],['types',symbol]]) {
            const rect=node.getBoundingClientRect();
            check(mode===kind ? inside(rect,discs[i]) : !rect.width,i,'incorrect '+kind+' visibility');
        }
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

// Check actual SVG hit targets after fitting the map on each screen.
// Use one browser round trip for all pairs, plus real mouse checks below.
function checkPairs() {
    const map=document.querySelector('.charge-map'), svg=map.querySelector('svg');
    const output=map.querySelector('.charge-sum'), total=output.textContent;
    const current=()=>map.querySelector('.site.current');
    const cards=[...document.querySelectorAll('.group-card')];
    const picked=()=>[...map.querySelectorAll('.site.pinned')].map(s=>s.dataset.atom).join(',');
    const before=picked(), errors=[];
    const move=node=>node.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse'}));
    move(svg);
    for(const site of map.querySelectorAll('.site')) {
        const id=site.dataset.atom;
        const atom=site.querySelector('.target'), charge=site.querySelector('.value rect');
        const line=map.querySelector('.leaders line[data-atom="'+id+'"]');
        const stroke=node=>getComputedStyle(node).stroke;
        const normal=[atom,charge,line].map(stroke);
        for(const node of [charge,atom]) {
            const r=node.getBoundingClientRect(), hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
            const side=id+(node===charge?' charge':' atom');
            if(!site.contains(hit)) { errors.push(side+' hit test'); continue; }
            move(hit);
            if(cards.some(c=>c.classList.contains('atom-match')!==c.dataset.atoms.split(',').includes(id)))
                errors.push(side+' functional groups');
            if(cards.some(c=>c.querySelector('.group-spot')?.dataset.atom!==
                (c.classList.contains('atom-match')?id:undefined))) errors.push(side+' thumbnail atom');
            if(current()!==site || document.querySelector('tr.current')?.dataset.atom!==id ||
                map.querySelectorAll('.site.current').length!==1 ||
                !line.classList.contains('current') || map.querySelectorAll('.leaders .current').length!==1)
                errors.push(side+' pair');
            if([atom,charge,line].some((n,i)=>stroke(n)===normal[i])) errors.push(side+' styling');
            for(const name of ['type','atom','q']) {
                const value=site.dataset[name]+(name==='q'?' e':'');
                if(map.querySelector('[data-field='+name+']').textContent!==value) errors.push(side+' '+name);
            }
            if(output.textContent!==total || picked()!==before) errors.push(side+' changed selection');
            move(svg);
            if(current() || document.querySelector('tr.current,.group-card.atom-match,.group-spot,.group-trace') || line.classList.contains('current') ||
                [atom,charge,line].some((n,i)=>stroke(n)!==normal[i]))
                errors.push(side+' did not clear');
        }
    }
    return errors;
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
        const labels=l('.charge-map .atom-labels');
        const focusPair=async (id,side)=>{
            const s='.site[data-atom="'+id+'"]';
            await l(s+' '+side).hover();
            assert.equal(await l('.site.current').getAttribute('data-atom'),id);
            assert.equal(await l('.leaders line.current').getAttribute('data-atom'),id);
            assert.equal(await l('.charge-map [data-field=atom]').textContent(),id);
            assert.equal(await l('.charge-map [data-field=q]').textContent(),await l(s).getAttribute('data-q')+' e');
        };
        const shot=label=>l('.charge-map').screenshot({path:path.join(out,label+'.png')});
        const verify=async (mode,stage)=>{
            assert.equal(await labels.inputValue(),mode,stage);
            const state=await p.evaluate(inspectMap,mode);
            assert(state.count>0);
            if(state.errors.length){
                console.log(stage,errors.slice(0,3),await l('.charge-map').getAttribute('class'));
                await shot('failed-labels');
            }
            assert.equal(state.errors.length,0,stage+' '+JSON.stringify(state.errors.slice(0,5)));
            await l('.map-window').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
            const pairs=await p.evaluate(checkPairs);
            assert.equal(pairs.length,0,stage+' '+JSON.stringify(pairs.slice(0,6)));
            return state;
        };
        await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
        await l('.result-name').waitFor({timeout:90000});
        assert.equal(await l('.viewer3d [data-action=labels]').innerText(),'Show all charges');
        await tab('Atoms');
        await l('tr[data-atom]').waitFor();
        await tab('2D charges');
        const first=await verify('types','default');
        assert.equal(first.count,33);
        assert.equal(await l('.charge-map .charge-sum').textContent(),'');
        assert.equal(await p.locator('.site.pinned').count(),0);
        await shot('default');
        assert.equal(await labels.inputValue(),'types');
        assert.deepEqual(await labels.locator('option').allTextContents(),['Atom numbers','Atom type','No label']);
        await focusPair('5','.value');
        await shot('hover-charge');
        await focusPair('6','.target');
        await shot('hover-atom');
        assert.equal(await p.locator('.site.pinned').count(),0);
        assert.equal(await l('.charge-map .charge-sum').textContent(),'');
        await labels.selectOption('none');
        assert.equal(await p.locator('.site .symbol:visible,.site .number:visible').count(),0);
        assert.equal(await p.locator('.site .short-charge:visible').count(),33);
        await focusPair('5','.value');
        await l('.site[data-atom="5"] .value').click();
        assert.equal(await l('tr.pinned').getAttribute('data-atom'),'5');
        const sum=await l('.charge-map .charge-sum').textContent();
        await focusPair('5','.target');
        await focusPair('6','.value');
        assert.equal(await l('.charge-map .charge-sum').textContent(),sum);
        await labels.selectOption('types');
        await verify('types','pinned pair');
        // Move keyboard focus from a different site. The preceding pointer
        // click may already have focused atom 5, even after pointer exit.
        await l('.site[data-atom="4"]').focus();
        await p.keyboard.press('Tab');
        assert.equal(await p.evaluate(()=>document.activeElement.dataset.atom),'5');
        assert.equal(await l('.site.current').getAttribute('data-atom',{timeout:1500}),'5');
        await p.keyboard.press('Escape');
        assert.equal(await p.locator('.site.current,.leaders .current').count(),0);
        await press('charges');
        assert.equal(await p.locator('.map-window .value:visible').count(),0);
        const target=l('.site[data-atom="5"] .target');
        await target.hover();
        assert.match(await l('.charge-map .map-pop').innerText(),/ e$/);
        await target.click();
        assert.equal(await p.locator('.map-window .value:visible').count(),1);
        await l('.charge-map [data-zoom=in]').click();
        await press('charges');
        await labels.selectOption('numbers');
        await verify('numbers','show after zoom');
        await tab('3D surface');
        await tab('2D charges');
        await verify('numbers','return from 3D');
        await press('select');
        await verify('numbers','selected');
        await press('clear');
        assert.equal(await p.locator('.map-window .value:visible').count(),0);
        assert.equal(await l('.charge-map .charge-sum').textContent(),'');
        await press('charges');
        assert.equal(await labels.inputValue(),'types');
        await labels.selectOption('numbers');
        async function allModes(stage) {
            // A replacement molecule must preserve the previous explicit mode.
            const state=await verify('numbers',stage+' numbers');
            for(const mode of ['none','types']) {
                await labels.selectOption(mode);
                await verify(mode,stage+' '+mode);
            }
            await labels.selectOption('numbers');
            return state;
        }
        let total=0;
        for(const [i,example] of examples.entries()) {
            if(i) {
                await l('#query textarea,#smiles').fill(example.smiles);
                await l('#predict').click();
                await p.waitForFunction(name=>document.querySelector('.result-name')?.textContent.toLowerCase()===name,example.name);
            }
            await p.setViewportSize({width:390,height:844});
            await p.waitForTimeout(160);
            const phone=await allModes(example.name+' phone');
            const [, ,w,h]=phone.viewBox.split(' ').map(Number);
            assert(h>w,example.name+' failed portrait placement');
            await shot('phone-'+i);
            await p.setViewportSize({width:1024,height:768});
            await p.waitForTimeout(140);
            const wide=await allModes(example.name+' desktop');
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
        console.log('Verified 2D labels and hover in both directions for',total,'atoms at desktop and phone widths.');
    } finally { await browser.close(); if(server)server.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
