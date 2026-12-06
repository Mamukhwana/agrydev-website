import React,{useCallback,useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArchiveRestore,BookOpen,Eye,FilePlus2,FileText,Globe2,RefreshCw,Save,X} from 'lucide-react';
import {cmsCommand,cmsEditable,cmsKind,cmsLimits,markdownSegments,validSlug} from './cms-model.mjs';
import './cms.css';

const initialForm={title:'',slug:''};
const dateFmt=new Intl.DateTimeFormat('en-ZA',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Johannesburg'});
const dateText=d=>dateFmt.format(new Date(d))+' SAST';
const fieldNames=['title','excerpt','body'];
const actionTexts={
 publish:{name:'Publish',heading:'Publish this saved revision?',message:'The saved revision becomes public. Check the title, slug and preview before confirming.',button:'Publish saved revision',done:'The saved revision was published.'},
 unpublish:{name:'Unpublish',heading:'Unpublish this entry?',message:'The public entry will be removed. This draft stays available in the CMS.',button:'Unpublish this entry',done:'The entry was unpublished. Its draft was kept.'},
 restore:{name:'Restore previous',heading:'Restore the previous published revision?',message:'Restore the previous published release. Your unsaved work is never included; if no earlier release is available, nothing changes.',button:'Restore previous release',done:'The previous release was restored.'},
};
function StateTag({entry}){
 if(entry.publishedRevision===null)return <span className="cms-tag">Draft</span>;
 return <span className="cms-tag cms-live">Published · revision {entry.publishedRevision}</span>;
}
function GenericDialog({title,children,close,trigger,busy=false}){
 const dialog=useRef(null);
 useEffect(()=>{const el=dialog.current;el?.showModal();return ()=>{el?.close();requestAnimationFrame(()=>trigger?.current?.focus());};},[trigger]);
 return <dialog ref={dialog} className="cms-dialog" aria-labelledby="cms-dialog-title" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
  <header><h2 id="cms-dialog-title">{title}</h2><button className="cms-icon" type="button" aria-label="Close dialog" onClick={close} disabled={busy}><X size={18}/></button></header>{children}
 </dialog>;
}
function PreviewBody({source}){
 const blocks=markdownSegments(source);
 return blocks.length?blocks.map((b,i)=>{
  if(b.type==='heading'){const H='h'+Math.min(6,b.level+2);return <H key={i}>{b.text}</H>;}
  if(b.type==='code')return <pre key={i}><code>{b.text}</code></pre>;
  if(b.type==='list'){const L=b.ordered?'ol':'ul';return <L key={i}>{b.items.map((item,j)=><li key={j}>{item}</li>)}</L>;}
  return <p key={i}>{b.text}</p>;
 }):<p>No body content yet.</p>;
}
export default function CmsLibrary({client,onLock,initialKind='page',initialSlug,role='owner'}){
 const canRelease=role==='owner';
 const canEdit=canRelease||role==='editor';
 const chosen=cmsKind(initialKind)?initialKind:'page';
 const [kind,setKind]=useState(chosen),[records,setRecords]=useState(null),[listError,setListError]=useState(''),[refresh,setRefresh]=useState(0);
 const [detail,setDetail]=useState(null),[entry,setEntry]=useState(null),[edit,setEdit]=useState(null),[create,setCreate]=useState(null);
 const [detailTick,setDetailTick]=useState(0),[detailStatus,setDetailStatus]=useState(''),[busy,setBusy]=useState(false);
 const [notice,setNotice]=useState(''),[error,setError]=useState(''),[conflict,setConflict]=useState(false),[modal,setModal]=useState(null);
 const mutation=useRef(false),mounted=useRef(true),trigger=useRef(null),focusHeading=useRef(null),initialOpened=useRef(false);
 const draftRef=useRef(false),lockHandler=useRef(onLock);
 lockHandler.current=onLock;
 const dirty=Boolean(entry&&edit&&fieldNames.some(field=>edit[field]!==entry[field]));
 draftRef.current=dirty||Boolean(create?.title||create?.slug);
 const singular=kind==='page'?'page':'post';
 const title=kind==='page'?'Pages':'Blog posts';
 const lock=useCallback(()=>lockHandler.current?.('Your workspace access changed. Sign in again to continue.'),[]);
 const allowLose=()=>!draftRef.current||window.confirm('Discard your unsaved edits?');
 const clear=()=>{setDetail(null);setEntry(null);setEdit(null);setCreate(null);setDetailStatus('');setError('');setConflict(false);setNotice('');setModal(null);};
 const switchKind=next=>{if(next!==kind&&!mutation.current&&allowLose()){clear();setRecords(null);setKind(next);}};
 // A scoped parent can re-open the component on a different initial kind.
 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
 useEffect(()=>{
  const controller=new AbortController();
  setListError('');
  void cmsCommand(client,'list',{p_kind:kind},{kind,signal:controller.signal}).then(r=>{
   if(controller.signal.aborted)return;
   if(r.auth){lock();return;}
   if(r.data){
    setRecords(r.data);
    if(!initialOpened.current&&initialSlug&&kind===chosen){
     initialOpened.current=true;
     const match=r.data.find(item=>item.slug===initialSlug);
     if(match)setDetail(match.id);
    }
    return;
   }
   setRecords(null);setListError('Could not load this list. Check the connection and retry.');
  }).catch(()=>{if(!controller.signal.aborted){setRecords(null);setListError('Could not load this list. Check the connection and retry.');}});
  return ()=>controller.abort();
 },[client,kind,refresh,lock,initialSlug,chosen]);
 useEffect(()=>{
  if(!detail)return;
  const controller=new AbortController();
  setDetailStatus('loading');setError('');
  void cmsCommand(client,'read',{p_id:detail},{kind,signal:controller.signal}).then(r=>{
   if(controller.signal.aborted)return;
   if(r.auth){lock();return;}
   if(!r.data){setDetailStatus('failed');return;}
   setEntry(r.data);setEdit(r.data);setConflict(false);setDetailStatus('ready');
   requestAnimationFrame(()=>focusHeading.current?.focus());
  }).catch(()=>{if(!controller.signal.aborted)setDetailStatus('failed');});
  return ()=>controller.abort();
 },[client,detail,detailTick,kind,lock]);
 const open=id=>{if(mutation.current||!allowLose())return;clear();setDetail(id);setDetailTick(x=>x+1);};
 const begin=()=>{if(!canEdit||mutation.current||!allowLose())return;clear();setCreate({...initialForm});requestAnimationFrame(()=>focusHeading.current?.focus());};
 const reload=()=>{if(mutation.current||!allowLose())return;setNotice('');setDetailTick(x=>x+1);};
 const save=async(op,params)=>{
  if(!canEdit||(op==='release'&&!canRelease)||mutation.current)return;
  mutation.current=true;setBusy(true);setError('');setNotice('');
  try{
   const r=await cmsCommand(client,op,params,{kind});
   if(!mounted.current)return;
   if(r.auth){lock();return;}
   if(r.conflict){
    setModal(null);
    if(op==='create')setError('This slug is already in use, or the draft could not be created. Use a different slug or refresh the list.');
    else {setConflict(true);setError('Another update changed this entry. Your edits are still here. Copy anything you want to keep, then reload the saved draft before changing it again.');}
    return;
   }
   if(!r.data){
    setModal(null);
    if(op!=='create')setConflict(true);
    setError(op==='release'?'The release could not be confirmed. Reload the saved draft and check its status before trying again. There might not be a previous release to restore.':'The change could not be confirmed. Your input is still here; check the saved draft or refresh the list before trying again.');
    return;
   }
   setConflict(false);setModal(null);setEntry(r.data);setEdit(r.data);
   if(op==='create'){setCreate(null);setDetail(r.data.id);setDetailStatus('ready');}
   setNotice(op==='release'?actionTexts[params.p_action].done:op==='create'?'Draft created. Nothing was published.':'Draft saved. The public version was not changed.');
   setRefresh(i=>i+1);
  }catch{
   if(mounted.current){setModal(null);if(op!=='create')setConflict(true);setError('Could not confirm the change. Your input is still here. Check the saved revision before trying again.');}
  }finally{mutation.current=false;if(mounted.current)setBusy(false);}
 };
 const showModal=(name,event)=>{trigger.current=event.currentTarget;setModal(name);};
 const dropChanges=()=>{if(!mutation.current&&allowLose()){clear();requestAnimationFrame(()=>focusHeading.current?.focus());}};
 const hasPendingDraft=draftRef.current;
 useEffect(()=>{
  if(!hasPendingDraft)return;
  const warn=e=>{if(draftRef.current){e.preventDefault();e.returnValue='';}};
  window.addEventListener('beforeunload',warn);return ()=>window.removeEventListener('beforeunload',warn);
 },[hasPendingDraft]);
 return <section className="cms" aria-labelledby="cms-library-title">
  <header className="cms-top"><div><p className="cms-kicker">PRIVATE CONTENT LIBRARY</p><h2 id="cms-library-title">{title}</h2><p>{canRelease?'Write and preview drafts. A public change requires a separate release action.':canEdit?'Create and save drafts for the owner to publish.':'Read saved drafts and published content.'}</p></div>
   <div className="cms-controls"><div className="cms-switch" role="group" aria-label="Content type"><button type="button" aria-pressed={kind==='page'} disabled={busy} onClick={()=>switchKind('page')}>Pages</button><button type="button" aria-pressed={kind==='post'} disabled={busy} onClick={()=>switchKind('post')}>Blog posts</button></div>
    {canEdit&&<button type="button" className="cms-primary" onClick={begin} disabled={busy}><FilePlus2 size={17} aria-hidden="true"/>New {singular}</button>}</div>
  </header>
  <div className="cms-workspace">
   <section className="cms-list" aria-labelledby="cms-list-title">
    <header><h3 id="cms-list-title">{title}</h3><button className="cms-icon" type="button" aria-label="Refresh content list" title="Refresh content list" onClick={()=>{setRecords(null);setRefresh(i=>i+1);}} disabled={busy}><RefreshCw size={16}/></button></header>
    {listError?<p className="cms-empty" role="alert">{listError}</p>:records===null?<p className="cms-empty" role="status">Loading {title.toLowerCase()}…</p>:!records.length?<p className="cms-empty">No {title.toLowerCase()} yet.</p>:<ul>
     {records.map(row=><li key={row.id}><button type="button" aria-pressed={detail===row.id} onClick={()=>open(row.id)} disabled={busy}>
      <strong>{row.title}</strong><code>{row.slug}</code><span className="cms-list-met"><StateTag entry={row}/><time dateTime={row.updatedAt}>{dateText(row.updatedAt)}</time></span>
     </button></li>)}
    </ul>}
   </section>
   <section className="cms-edit" aria-label="Content editing">
    {notice&&<p role="status" className="cms-message">{notice}</p>}
    {error&&<p role="alert" className="cms-error">{error}</p>}
    {canEdit&&create?<form onSubmit={e=>{e.preventDefault();const value=create.title.trim();if(value&&validSlug(create.slug)){void save('create',{p_kind:kind,p_slug:create.slug,p_title:value});}}}>
      <header className="cms-editor-head"><h3 tabIndex={-1} ref={focusHeading}>New {singular} draft</h3><button type="button" onClick={dropChanges} disabled={busy}><ArrowLeft size={16}/>Cancel</button></header>
      <label>Title<input name="title" value={create.title} required maxLength={cmsLimits.title} disabled={busy} onChange={e=>setCreate({...create,title:e.target.value})}/></label>
      <label>Slug<input name="slug" value={create.slug} required maxLength={cmsLimits.slug} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" spellCheck={false} disabled={busy} onChange={e=>setCreate({...create,slug:e.target.value})} aria-describedby="cms-slug-note"/></label>
      <p id="cms-slug-note">Use lowercase letters, numbers and single hyphens. The slug can’t change after creation.</p>
      <button type="submit" className="cms-primary" disabled={busy||!create.title.trim()||!validSlug(create.slug)}><FilePlus2 size={16}/> {busy?'Creating…':'Create draft'}</button>
    </form>:detail?
     detailStatus==='loading'?<p className="cms-empty" role="status">Loading saved draft…</p>:
     detailStatus==='failed'&&!entry?<><p role="alert" className="cms-error">Could not load this draft.</p><button type="button" onClick={reload}>Retry</button></>:
      entry&&!canEdit?<article className="cms-preview">
       <header className="cms-editor-head"><div><h3 tabIndex={-1} ref={focusHeading}>{entry.title}</h3><p><StateTag entry={entry}/> <span>Saved revision {entry.revision}</span></p></div><button type="button" onClick={reload}><RefreshCw size={16}/>Reload saved draft</button></header>
       {entry.excerpt&&<p className="cms-excerpt">{entry.excerpt}</p>}<PreviewBody source={entry.body}/>
      </article>:entry&&edit?<form onSubmit={e=>{e.preventDefault();if(dirty&&!conflict&&cmsEditable(edit))void save('save',{p_id:entry.id,p_expected_revision:entry.revision,p_title:edit.title.trim(),p_excerpt:edit.excerpt,p_body:edit.body});}}>
       <header className="cms-editor-head"><div><h3 tabIndex={-1} ref={focusHeading}>Edit {singular}</h3><p><StateTag entry={entry}/> <span>Saved revision {entry.revision}</span></p></div><button type="button" onClick={reload} disabled={busy}><RefreshCw size={16}/>Reload saved draft</button></header>
       {detailStatus==='failed'&&<p role="alert" className="cms-error">Could not reload. Original edits remain here.</p>}
       {dirty&&<p role="status" className="cms-unsaved">Unsaved changes</p>}
       <label>Title<input value={edit.title} required maxLength={cmsLimits.title} disabled={busy} onChange={e=>setEdit({...edit,title:e.target.value})}/></label>
       <label>Slug<input value={entry.slug} readOnly aria-describedby="cms-locked-slug"/></label>
       <p id="cms-locked-slug">The slug is read-only after creation.</p>
       {entry.publishedRevision!==null&&<p><a href={'/site/?'+new URLSearchParams({kind:entry.kind,slug:entry.slug})}>Open the published version</a></p>}
       <label>Excerpt<textarea value={edit.excerpt} rows={2} maxLength={cmsLimits.excerpt} disabled={busy} onChange={e=>setEdit({...edit,excerpt:e.target.value})}/></label>
       <label>Markdown body<textarea aria-label="Markdown body" className="cms-text" value={edit.body} rows={13} maxLength={cmsLimits.body} disabled={busy} onChange={e=>setEdit({...edit,body:e.target.value})}/></label>
       <p>Preview supports headings, paragraphs, lists and code blocks. Raw HTML displays only as text.</p>
       <div className="cms-controls"><button type="submit" className="cms-primary" disabled={busy||conflict||!dirty||!cmsEditable(edit)}><Save size={16}/> {busy?'Working…':'Save draft'}</button>
        <button type="button" onClick={e=>showModal('preview',e)} disabled={busy}><Eye size={16}/>Preview</button></div>
       {canRelease&&<section className="cms-release" aria-label="Publish controls"><div><h4>Release controls</h4><p>These change what is public. {dirty?'Save your changes before releasing.':'Only the saved revision can be released.'}</p></div>
        <div className="cms-controls">
         <button type="button" onClick={e=>showModal('publish',e)} disabled={busy||dirty||conflict||entry.publishedRevision===entry.revision}><Globe2 size={16}/>Publish</button>
         <button type="button" onClick={e=>showModal('unpublish',e)} disabled={busy||dirty||conflict||entry.publishedRevision===null}>Unpublish</button>
         <button type="button" onClick={e=>showModal('restore',e)} disabled={busy||dirty||conflict||entry.revision<1}><ArchiveRestore size={16}/>Restore previous</button>
        </div>
       </section>}
      </form>:null:
     <div className="cms-placeholder"><BookOpen size={27} aria-hidden="true"/><h3 ref={focusHeading} tabIndex={-1}>Choose a {singular}</h3><p>{canEdit?'Open an existing draft or start a new one.':'Select a saved draft to read it.'}</p></div>}
   </section>
  </div>
  {modal==='preview'&&edit&&entry&&<GenericDialog title="Private draft preview" close={()=>setModal(null)} trigger={trigger}>
    <article className="cms-preview"><p className="cms-kicker">{dirty?'UNSAVED PREVIEW':'SAVED DRAFT PREVIEW'}</p><h3>{edit.title||'Untitled draft'}</h3>{edit.excerpt&&<p className="cms-excerpt">{edit.excerpt}</p>}<PreviewBody source={edit.body}/></article>
  </GenericDialog>}
  {canRelease&&modal&&modal!=='preview'&&entry&&<GenericDialog title={actionTexts[modal].heading} close={()=>setModal(null)} trigger={trigger} busy={busy}>
    <div className="cms-confirm"><p>{actionTexts[modal].message}</p><p><strong>{entry.title}</strong> · saved revision {entry.revision}</p>
     <div className="cms-controls"><button type="button" onClick={()=>setModal(null)} disabled={busy}>Cancel</button><button type="button" className={modal==='unpublish'?'cms-danger':'cms-primary'} disabled={busy} onClick={()=>{if(!dirty&&!conflict)void save('release',{p_id:entry.id,p_expected_revision:entry.revision,p_action:modal});}}>{busy?'Checking…':actionTexts[modal].button}</button></div></div>
  </GenericDialog>}
 </section>;
}
export {CmsLibrary};
