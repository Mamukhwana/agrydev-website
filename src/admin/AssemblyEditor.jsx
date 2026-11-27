import React,{useEffect,useRef,useState} from 'react';
import SectionStructure from './structure/SectionStructure.jsx';
import {sectionOrder,sectionLabels,defaultRows,normalizeAssembly} from '../page-assembly.mjs';

const pages={home:'Home & Ecosystem',camps:'Youth Agri-Culture Camps',summit:'Agric Youth Culture Development Summit',corporate:'Corporate & ESD'};
const editable={home:{hero:'hero',programmes:'programmes'},camps:{hero:'hero',tracks:'tracks'},summit:{hero:'hero',agenda:'agenda'},corporate:{hero:'hero',services:'enterprise'}};
const methods={read:'assembly_read',save:'assembly_save',release:'assembly_release',content:'content_read',write:'content_save',publish:'section_release'};
const auth=e=>[401,403].includes(e?.status)||['42501','PGRST301','PGRST302'].includes(e?.code);
const timeout=signal=>signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000);
const same=(a,b)=>JSON.stringify(a,(_,value)=>value&&typeof value==='object'&&!Array.isArray(value)
 ?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value)===
 JSON.stringify(b,(_,value)=>value&&typeof value==='object'&&!Array.isArray(value)
 ?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value);
async function call(client,kind,input,signal){
 const r=await client.rpc('agry_owner_'+methods[kind],input).abortSignal(timeout(signal));
 if(auth(r.error))throw Object.assign(new Error('Please sign in again to continue editing.'),{auth:true});
 if(r.error?.status===409||r.status===409||r.data?.status==='conflict')throw Error('Another edit was saved first. Your changes are still here. Reload the saved version before trying again.');
 if(r.error||!r.data)throw Error('The editor could not confirm that operation. Your unsaved changes are still here.');
 return r.data;
}
function Frame({page,rows,copy,selectedId,onSelect}){
 const frame=useRef(null),ready=useRef(false),payload=useRef(null),selection=useRef(onSelect);
 payload.current={type:'agry.assembly.preview',page,rows,copy,selectedId};
 selection.current=onSelect;
 const [size,setSize]=useState('desktop');
 const send=()=>{if(ready.current)frame.current?.contentWindow?.postMessage(payload.current,'*');};
 useEffect(()=>{
  const event=e=>{
   if(e.source!==frame.current?.contentWindow||e.origin!=='null')return;
   if(e.data?.type==='agry.assembly.ready'){ready.current=true;send();}
   if(e.data?.type==='agry.assembly.select'&&payload.current.rows.some(r=>r.id===e.data.id))selection.current(e.data.id);
  };
  window.addEventListener('message',event);
  return ()=>window.removeEventListener('message',event);
 },[]);
 useEffect(send,[page,rows,copy,selectedId]);
 return <div className="assembly-preview-wrap">
   <div className="assembly-preview-tools"><strong>Private live preview</strong><div role="group" aria-label="Viewport">
    <button type="button" className="secondary" aria-pressed={size==='desktop'} onClick={()=>setSize('desktop')}>Desktop</button>
    <button type="button" className="secondary" aria-pressed={size==='phone'} onClick={()=>setSize('phone')}>Phone</button></div></div>
   <iframe ref={frame} title="AGRYDEV live page preview" sandbox="allow-scripts" src="/page-preview/" referrerPolicy="no-referrer" className={'assembly-preview-frame '+size}/>
 </div>;
}
export default function AssemblyEditor({client,onLock,initialPage='home'}){
 const [page,setPage]=useState(()=>Object.hasOwn(pages,initialPage)?initialPage:'home');
 const [record,setRecord]=useState(null),[rows,setRows]=useState(null),[sections,setSections]=useState({}),[copy,setCopy]=useState({});
 const [selected,setSelected]=useState(null),[busy,setBusy]=useState(true),[problem,setProblem]=useState(''),[notice,setNotice]=useState(''),[retry,setRetry]=useState(0);
 const [pending,setPending]=useState(null),flight=useRef(null),lock=useRef(onLock);lock.current=onLock;
 const dirty=Boolean(rows&&record&&!same(rows,record.draft??record.published??defaultRows(page)));
 const dirtyCopy=Object.keys(copy).some(id=>sections[id]&&!same(sections[id].content,copy[id]));
 const choose=id=>{setSelected(id);setPending(null);};
 useEffect(()=>{
  const controller=new AbortController();flight.current=controller;
  setRecord(null);setRows(null);setCopy({});setSections({});setSelected(null);setBusy(true);setPending(null);setNotice('');setProblem('');
  (async()=>{
   try{
    const [r,content]=await Promise.all([call(client,'read',{p_page:page},controller.signal),
    Promise.all(Object.entries(editable[page]).map(async([id,section])=>[id,await call(client,'content',{p_page:page,p_section:section},controller.signal)]))]);
    if(controller.signal.aborted)return;
    if(r.page!==page||!Number.isInteger(r.revision))throw Error('Could not read this page.');
    const initial=normalizeAssembly(page,r.draft??r.published??defaultRows(page));
    if(!initial)throw Error('The saved layout is not supported.');
    setRecord(r);setRows(initial);setSelected(initial[0].id);setSections(Object.fromEntries(content));setCopy(Object.fromEntries(content.map(([id,v])=>[id,v.content])));
   }catch(e){if(!controller.signal.aborted){setProblem(e.message);if(e.auth)lock.current?.(e.message);}}
   finally{if(!controller.signal.aborted)setBusy(false);}
  })();
  return ()=>controller.abort();
 },[client,page,retry]);
 useEffect(()=>{
   if(!dirty&&!dirtyCopy)return;
   const warn=e=>{e.preventDefault();e.returnValue='';};
   window.addEventListener('beforeunload',warn);return ()=>window.removeEventListener('beforeunload',warn);
 },[dirty,dirtyCopy]);
 async function operation(kind,payload,sectionId=null){
  if(busy||!record)return;
  const controller=flight.current;
  setBusy(true);setProblem('');setNotice('');setPending(null);
  try{
   const saved=await call(client,kind,{p_page:page,...payload},controller.signal);
   if(controller.signal.aborted)return;
   if(sectionId){
    if(saved.page!==page||saved.section!==editable[page][sectionId])throw Error('The copy receipt did not match this section.');
    setSections(s=>({...s,[sectionId]:saved}));setCopy(s=>({...s,[sectionId]:saved.content}));
    setNotice(kind==='publish'?'Section copy published.':'Section copy saved privately.');
   }else{
    if(saved.page!==page||!Number.isInteger(saved.revision))throw Error('The layout receipt did not match this page.');
    setRecord(saved);setNotice(kind==='save'?'Layout saved privately.':payload.p_action==='reset'?'The site now uses its original section order. Your draft is kept.':'The saved layout was published.');
   }
  }catch(e){if(!controller.signal.aborted){setProblem(e.message);if(e.auth)lock.current?.(e.message);}}
  finally{if(!controller.signal.aborted)setBusy(false);}
 }
 const release=(action)=>operation('release',{p_action:action,p_expected_revision:record.revision});
 function renderInspector(id){
  const section=sections[id],value=copy[id];
  if(!section||!value)return <p>This section can be moved. Its interactive settings are not editable here yet.</p>;
  const changed=!same(section.content,value);
  const keyLabel={eyebrow:'Section label',heading:'Heading',body:'Body',linkLabel:'Button label'};
  return <div className="assembly-copy-inspector">
   {Object.entries(keyLabel).filter(([k])=>k!=='body'||section.hasBody).filter(([k])=>k!=='linkLabel'||section.hasLink).map(([field,label])=>
    <label key={field}>{label}<textarea aria-label={label} maxLength={{eyebrow:140,heading:160,body:900,linkLabel:80}[field]} rows={field==='body'?4:1} disabled={busy} value={value[field]} onChange={e=>{setPending(null);setCopy(prev=>({...prev,[id]:{...prev[id],[field]:e.target.value.replace(/[<>\x00-\x1f\x7f]/g,' ')}}));}}/></label>)}
   {section.hasLink&&<label>Button destination<select value={value.linkPath} disabled={busy} onChange={e=>{setPending(null);setCopy(prev=>({...prev,[id]:{...prev[id],linkPath:e.target.value}}));}}>{Object.entries(pages).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>}
   <div className="layout-actions"><button type="button" className="secondary" disabled={busy||!changed||!value.heading.trim()||(section.hasLink&&!value.linkLabel.trim())} onClick={()=>operation('write',{p_section:section.section,p_expected_revision:section.revision,p_content:value},id)}>Save section copy</button>
    <button type="button" className="secondary" disabled={busy||changed||section.revision<1} onClick={()=>setPending({type:'copy',id})}>Publish saved copy…</button>
   </div>
  </div>;
 }
 return <section className="assembly-workspace">
  <header className="card-head"><div><h2>Live page editor</h2><p>Rearrange the website’s actual sections and watch your draft change in the private preview.</p></div></header>
  <div className="content-desk-body">
  <div className="layout-actions">
   <label>Existing page<select aria-label="Existing page" value={page} disabled={busy||dirty||dirtyCopy} onChange={e=>setPage(e.target.value)}>{Object.entries(pages).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <button type="button" className="primary" disabled={busy||!dirty} onClick={()=>operation('save',{p_expected_revision:record.revision,p_draft:rows})}>Save page layout</button>
   <button type="button" className="secondary" disabled={busy||dirty||dirtyCopy||record?.draft==null} onClick={()=>setPending({type:'publish'})}>Publish saved layout…</button>
   {record?.published!=null&&<button type="button" className="secondary" disabled={busy||dirty||dirtyCopy} onClick={()=>setPending({type:'reset'})}>Restore original layout…</button>}
   {(dirty||dirtyCopy)&&<button type="button" className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Discard unsaved layout and copy changes?'))setRetry(x=>x+1);}}>Discard unsaved edits</button>}
  </div>
  {pending&&<div className="assembly-confirm" role="group" aria-label="Confirm public change"><p>{pending.type==='reset'?'Restore the original order on the public site?':pending.type==='copy'?'Publish this saved section copy?':'Publish the saved layout and added sections for this page?'}</p>
   <button type="button" className="secondary" onClick={()=>setPending(null)}>Cancel</button>{' '}
   <button type="button" className="primary" onClick={()=>{
    if(pending.type==='copy'){const id=pending.id; const r=sections[id];void operation('publish',{p_section:r.section,p_expected_revision:r.revision,p_action:'publish'},id);}
    else void release(pending.type);
   }}>Confirm public change</button>
  </div>}
  {problem&&<p className="error" role="alert">{problem}</p>}{notice&&<p className="message" role="status">{notice}</p>}
  {!rows&&(busy?<p role="status">Loading the current website page…</p>:<button type="button" className="secondary" onClick={()=>setRetry(x=>x+1)}>Retry loading page</button>)}
  {rows&&<SectionStructure rows={rows} disabled={busy} sectionLabels={sectionLabels}
   selectedId={selected} onSelect={choose} onChange={next=>{if(normalizeAssembly(page,next)){setRows(next);setPending(null);}}}
   renderExistingInspector={renderInspector} preview={<Frame page={page} rows={rows} copy={copy} selectedId={selected} onSelect={choose}/>}/>}
  </div>
 </section>;
}
