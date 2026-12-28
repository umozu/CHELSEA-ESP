// Shared by Pages and Gradio. Only submitting the dedicated name box contacts
// PubChem. A POST keeps chemical punctuation and the query out of the URL.
function mountNameSearch(element, onResolve, examples=[]) {
    const input=element.querySelector('#compound-name');
    const button=element.querySelector('.find-compound');
    const status=element.querySelector('.compound-status');
    const choices=element.querySelector('.compound-choices');
    const help=element.querySelector('#compound-help');
    const service='https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/';
    let request=null, locked=false, nextRequest=0;

    function tell(message='',error=false) {
        status.textContent=message;
        status.classList.toggle('lookup-error',error);
        help.hidden=!!message;
    }
    function update() {
        button.disabled=locked || !!request;
        button.textContent=request?'Finding…':'Find & view';
        element.setAttribute('aria-busy',String(!!request));
        for(const btn of choices.querySelectorAll('button')) btn.disabled=locked || !btn.onclick;
    }
    function cancel(clearInput=false) {
        request?.abort();
        request=null;
        choices.replaceChildren();
        if(clearInput) input.value='';
        tell();
        update();
    }
    function sourceLink(cid) {
        const a=document.createElement('a');
        a.textContent='PubChem CID '+cid+' ↗';
        a.href='https://pubchem.ncbi.nlm.nih.gov/compound/'+cid;
        a.target='_blank';
        a.rel='noopener noreferrer';
        return a;
    }
    function select(record) {
        cancel();
        if(record.cid) {
            // Only digits following an element symbol in a simple neutral
            // formula are atom counts, not the magnitude of an ionic charge.
            const formula=/^(?:[A-Z][a-z]?\d*)+$/.test(record.formula)
                ?record.formula.replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]):record.formula;
            tell(formula?formula+'  ·  ':' ');
            status.append(sourceLink(record.cid));
        } else tell('Using a built-in CHELSEA example.');
        onResolve(record);
    }
    function showMatches(rows) {
        const records=new Map();
        for(const row of rows) {
            const cid=row?.CID, smiles=row?.SMILES ?? row?.IsomericSMILES;
            if(!Number.isSafeInteger(cid) || cid<=0 || typeof smiles!=='string' || !smiles ||
               /[^\x21-\x7e]|\|/.test(smiles)) continue;
            const name=typeof row.Title==='string' && row.Title.trim()?row.Title.trim():'CID '+cid;
            const formula=typeof row.MolecularFormula==='string'?row.MolecularFormula:'';
            records.set(cid,{cid,smiles,name,formula});
        }
        if(!records.size) return tell('No usable SMILES found. Try another name or paste a SMILES below.',true);
        if(records.size===1 && rows.length===1) {
            const record=records.values().next().value;
            if(record.smiles.length<=512) return select(record);
        }
        tell(rows.length>1?'Several matches. Choose the intended structure.':'This SMILES exceeds the 512-character limit.',rows.length===1);
        for(const record of records.values()) {
            const item=document.createElement('div'), choose=document.createElement('button');
            const code=document.createElement('code');
            item.append(sourceLink(record.cid));
            choose.type='button';
            choose.textContent=record.name+(record.formula?' · '+record.formula:'');
            code.textContent=record.smiles;
            choose.append(code);
            if(record.smiles.length>512) {
                choose.disabled=true;
                choose.append('Too long to display');
            } else choose.onclick=()=>select(record);
            item.append(choose);
            choices.append(item);
        }
    }
    async function submit() {
        if(locked || request) return;
        cancel();
        const term=input.value.trim().replace(/\s+/g,' ');
        if(!term || term.length>300) {
            tell('Enter a molecule name of up to 300 characters.',true);
            input.focus();
            return;
        }
        const cid=/^CID\s*:?\s*([1-9]\d{0,9})$/i.exec(term);
        const type=cid?'cid':'name';
        const controller=request=new AbortController();
        const timeout=setTimeout(()=>controller.abort(),15000);
        tell('Searching PubChem…');
        update();
        try {
            // Even repeated key submissions stay below the service's rate limit.
            const delay=nextRequest-Date.now();
            if(delay>0) await new Promise(resolve=>setTimeout(resolve,delay));
            if(controller!==request) return;
            nextRequest=Date.now()+300;
            const response=await fetch(service+type+'/property/Title,SMILES,MolecularFormula/JSON',{
                method:'POST',body:new URLSearchParams({[type]:cid?cid[1]:term}),
                signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
            });
            if(controller!==request) return;
            if(response.status===404 || response.status===400) {
                tell('No match. The current molecule is unchanged. Check the name or try a PubChem CID.',true);
                return;
            }
            if(!response.ok) throw Error();
            const rows=(await response.json())?.PropertyTable?.Properties;
            if(controller!==request) return;
            if(!Array.isArray(rows)) throw Error();
            showMatches(rows);
        } catch {
            if(controller!==request) return;
            // Use only an exact built-in name if the service is unreachable.
            const known=examples.find(e=>e.name.split(' (')[0].toLowerCase()===term.toLowerCase());
            if(known) {
                const name=known.name.split(' (')[0];
                select({name:name.charAt(0).toUpperCase()+name.slice(1),smiles:known.smiles});
            } else tell('PubChem is unavailable. Try again, choose an example or paste a SMILES below.',true);
        } finally {
            clearTimeout(timeout);
            if(controller===request) { request=null; update(); }
        }
    }
    button.onclick=submit;
    input.oninput=()=>cancel();
    input.onkeydown=e=>{
        if(e.key==='Enter' && !e.isComposing) {
            e.preventDefault();
            e.stopPropagation();
            if(!e.repeat) submit();
        }
    };
    return {
        cancel,
        get pending() { return !!request || !!choices.childElementCount; },
        interrupt() {
            if(this.pending) cancel();
        },
        setBusy(value) {
            locked=value;
            input.disabled=locked;
            update();
        }
    };
}

function mountLocalSearch(element, trigger, examples) {
    const workspace=element.closest('#workspace') || document;
    const input=element.querySelector('#compound-name');
    const search=mountNameSearch(element,record=>{
        search.setBusy(true);
        workspace.querySelector('#batch-rows [aria-pressed=true]')?.setAttribute('aria-pressed','false');
        trigger('click',{...record,cid:record.cid ?? null});
    },examples);
    input.addEventListener('lookup-finished',()=>{
        search.setBusy(false);
        if(matchMedia('(max-width:850px)').matches)
            workspace.querySelector('#viewer')?.scrollIntoView({block:'start'});
    });
    // Gradio owns the other fields. A manual edit or change of input mode
    // must take precedence over a delayed response from the directory.
    workspace.addEventListener('input',event=>{
        if(event.target.closest('#query')) search.cancel(true);
    });
    workspace.addEventListener('click',event=>{
        if(event.target.closest('#examples,#batch-rows,#batch-actions button')) search.cancel(true);
        if(event.target.closest('#predict,#input-tabs [role=tab]')) search.interrupt();
    });
    workspace.addEventListener('keydown',event=>{
        if(event.key==='Enter' && event.target.closest('#query')) search.interrupt();
        if(event.target.closest('#examples')) search.cancel(true);
    });
}
