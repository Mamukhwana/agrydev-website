import React,{useEffect,useRef,useState} from 'react';
import ContentEditor from './ContentEditor.jsx';
import AssemblyEditor from './AssemblyEditor.jsx';
import CmsLibrary from './cms/CmsLibrary.jsx';
import VisualPageBuilder from './builder/VisualBuilder.jsx';

const pages={home:'Home & Ecosystem',camps:'Youth Agri-Culture Camps',summit:'Agric Youth Culture Development Summit',corporate:'Corporate & ESD'};
const sourceSections={home:['hero','programmes'],camps:['hero','tracks'],summit:['hero','agenda'],corporate:['hero','enterprise']};
const valid=(v,page)=>v?.page===page&&Number.isSafeInteger(v.revision)&&v.revision>=0&&v.layout?.version===1&&Array.isArray(v.layout.rows);
const auth=e=>e&&(e.status===401||e.status===403||['42501','PGRST301','PGRST302'].includes(e.code));
const clone=v=>structuredClone(v);
const equal=(a,b)=>{
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
};
function LayoutDraft({client,onLock}){
 const [page,setPage]=useState('home'),[retry,setRetry]=useState(0),[saved,setSaved]=useState(null),[draft,setDraft]=useState(null);
 const [busy,setBusy]=useState(true),[problem,setProblem]=useState(''),[note,setNote]=useState(''),[blocked,setBlocked]=useState(false);
 const lease=useRef(null),saveFlight=useRef(false),lock=useRef(onLock);lock.current=onLock;
 const dirty=Boolean(draft&&saved&&!equal(draft,saved.layout));
 useEffect(()=>{
  const ctrl=new AbortController();lease.current=ctrl;saveFlight.current=false;
  setBusy(true);setProblem('');setNote('');setBlocked(false);setSaved(null);setDraft(null);
  const signal=AbortSignal.any([ctrl.signal,AbortSignal.timeout(12000)]);
  (async()=>{
   try{
    const r=await client.rpc('agry_owner_layout_read',{p_page:page}).abortSignal(signal);
    if(ctrl.signal.aborted)return;
    if(auth(r.error)){lock.current('Your owner session ended. Sign in to edit layouts.');return;}
    if(r.error||!valid(r.data,page))throw Error();
    setSaved(r.data);setDraft(clone(r.data.layout));
   }catch{if(!ctrl.signal.aborted)setProblem('The layout could not be loaded. No changes were made.');}
   finally{if(!ctrl.signal.aborted)setBusy(false);}
  })();
  return ()=>ctrl.abort();
 },[page,retry,client]);
 useEffect(()=>{
  if(!dirty)return;
  const warn=e=>{e.preventDefault();e.returnValue='';};
  window.addEventListener('beforeunload',warn);
  return ()=>window.removeEventListener('beforeunload',warn);
 },[dirty]);
 async function startFromSections(){
  if(busy||!draft||draft.rows.length||saveFlight.current)return;
  const ctrl=lease.current;saveFlight.current=true;
  setBusy(true);setProblem('');setNote('');
  const signal=AbortSignal.any([ctrl.signal,AbortSignal.timeout(12000)]);
  try{
   const parts=await Promise.all(sourceSections[page].map(p_section=>client.rpc('agry_owner_content_read',{p_page:page,p_section}).abortSignal(signal)));
   if(ctrl.signal.aborted)return;
   if(parts.some(r=>auth(r.error))){lock.current('Your owner session ended. Sign in to edit layouts.');return;}
   if(parts.some(r=>r.error||typeof r.data?.content?.heading!=='string'))throw Error();
   const make=(type,text)=>({id:crypto.randomUUID(),type,text});
   setDraft({version:1,rows:parts.map(({data:{content:c}})=>({
    id:crypto.randomUUID(),
    columns:[{id:crypto.randomUUID(),span:12,blocks:[
     ...(c.eyebrow?[make('text',c.eyebrow)]:[]), make('heading',c.heading), ...(c.body?[make('text',c.body)]:[])
    ]}]
   }))});
   setNote('Editable section copy added to this draft. Images, links and interactive features remain on the public page.');
  }catch{if(!ctrl.signal.aborted)setProblem('Could not copy the existing sections. Your layout is unchanged.');}
  finally{if(!ctrl.signal.aborted){saveFlight.current=false;setBusy(false);}}
 }
 async function save(){
  if(busy||!dirty||blocked||saveFlight.current)return;
  const bytes=new TextEncoder().encode(JSON.stringify(draft)).length;
  if(bytes>198*1024){setProblem('This layout is too large. Shorten a few blocks and try again.');return;}
  const ctrl=lease.current;saveFlight.current=true;setBusy(true);setProblem('');setNote('');
  const snapshot=clone(draft);
  try{
   const r=await client.rpc('agry_owner_layout_save',{p_page:page,p_expected_revision:saved.revision,p_layout:snapshot})
    .abortSignal(AbortSignal.any([ctrl.signal,AbortSignal.timeout(12000)]));
   if(ctrl.signal.aborted)return;
   if(auth(r.error)){lock.current('Your owner session ended. Sign in to edit layouts.');return;}
   if(r.status===409||r.error?.status===409||r.data?.status==='conflict'){
    setBlocked(true);setProblem('Another session saved this page. Your unsaved layout is still open.');return;
   }
   if(r.error?.code==='22023'||r.status===400||r.error?.status===400){
    setProblem('The layout did not pass validation. Shorten a large block or check the column widths.');return;
   }
   if(!valid(r.data,page)||r.error||r.data.revision!==saved.revision+1||!equal(r.data.layout,snapshot))throw Error();
   setSaved(r.data);setDraft(clone(r.data.layout));setNote('Layout draft saved. The public page is unchanged.');
  }catch{
   if(!ctrl.signal.aborted){setBlocked(true);setProblem('The save could not be confirmed. Your layout is still open.');}
  }finally{if(!ctrl.signal.aborted){saveFlight.current=false;setBusy(false);}}
 }
 return <section className="card layout-panel" aria-labelledby="layout-drafts-heading">
  <header className="card-head"><div><h2 id="layout-drafts-heading">Layout drafts</h2><p>Create a new layout for a page. Existing website sections stay as they are until a separate publishing step is available.</p></div></header>
  <div className="content-desk-body">
   <div className="layout-actions">
    <label>Website page <select value={page} disabled={busy||dirty} onChange={e=>setPage(e.target.value)}>{Object.entries(pages).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    <button type="button" className="primary" disabled={busy||!dirty||blocked} onClick={save}>{busy&&draft?'Saving…':'Save layout draft'}</button>
    {dirty&&!busy&&<button type="button" className="secondary" onClick={()=>{if(window.confirm('Discard the unsaved layout and reload the saved draft?'))setRetry(n=>n+1);}}>Discard unsaved changes</button>}
   </div>
   {problem&&<p className="error" role="alert">{problem}</p>}
   {note&&<p className="message" role="status">{note}</p>}
   {busy&&!draft&&<p role="status">Loading layout…</p>}
   {!busy&&!draft&&<button type="button" className="secondary" onClick={()=>setRetry(n=>n+1)}>Try again</button>}
   {draft?.rows.length===0&&<p><button type="button" className="secondary" disabled={busy} onClick={startFromSections}>Start with existing section copy</button></p>}
   {draft&&<VisualPageBuilder key={page+':'+retry} value={draft} onChange={setDraft} disabled={busy}/>}
  </div>
 </section>;
}
export default function PageEditing(props){
 const enabled=import.meta.env.VITE_AGRY_OWNER_ASSEMBLY_ENABLE==='1';
 const [mode,setMode]=useState(()=>enabled&&props.openLiveEditor?'assembly':props.allowPublish&&props.initialCms?'cms':'copy'),[layoutVisited,setLayoutVisited]=useState(false);
 const [assemblyVisited,setAssemblyVisited]=useState(()=>Boolean(enabled&&props.openLiveEditor));
 const [cmsVisited,setCmsVisited]=useState(()=>Boolean(props.allowPublish&&props.initialCms));
 return <>
  <div className="layout-actions" role="group" aria-label="Page editing modes">
   {enabled&&<button type="button" className="secondary" aria-pressed={mode==='assembly'} onClick={()=>{setMode('assembly');setAssemblyVisited(true);}}>Live page editor</button>}
   <button type="button" className="secondary" aria-pressed={mode==='copy'} onClick={()=>setMode('copy')}>Existing sections</button>
   <button type="button" className="secondary" aria-pressed={mode==='layout'} onClick={()=>{setMode('layout');setLayoutVisited(true);}}>Visual builder</button>
   {props.allowPublish&&<button type="button" className="secondary" aria-pressed={mode==='cms'} onClick={()=>{setMode('cms');setCmsVisited(true);}}>Pages and blog</button>}
  </div>
  {assemblyVisited&&<div hidden={mode!=='assembly'}><AssemblyEditor {...props}/></div>}
  <div hidden={mode!=='copy'}><ContentEditor {...props}/></div>
  {layoutVisited&&<div hidden={mode!=='layout'}><LayoutDraft {...props}/></div>}
  {cmsVisited&&<div hidden={mode!=='cms'}><CmsLibrary client={props.client} onLock={props.onLock}
   initialKind={props.initialCms?.kind} initialSlug={props.initialCms?.slug}/></div>}
 </>;
}
