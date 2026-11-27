import React,{useEffect,useRef,useState} from 'react';
import './content.css';

const pages={
 home:{title:'Home & Ecosystem',sections:{hero:'Hero',programmes:'Flagship programmes'}},
 camps:{title:'Youth Agri-Culture Camps',sections:{hero:'Hero',tracks:'Camp track intro'}},
 summit:{title:'Development Summit',sections:{hero:'Hero',agenda:'Agenda intro'}},
 corporate:{title:'Corporate & ESD',sections:{hero:'Hero',enterprise:'Enterprise & Supplier Development'}},
};
const fields={eyebrow:140,heading:160,body:900,linkLabel:80};
const labels={eyebrow:'Section label',heading:'Heading',body:'Body text',linkLabel:'Link label'};
const order=['eyebrow','heading','body','linkLabel','linkPath'];
const same=(a,b)=>!!a&&!!b&&order.every(k=>a[k]===b[k]);
import {contentCommand as command} from './content-client.mjs';
function validResult(r,page,section) {
 return r?.page===page&&r.section===section&&Number.isInteger(r.revision)&&r.revision>=0&&
  typeof r.hasBody==='boolean'&&typeof r.hasLink==='boolean'&&typeof r.canPrepare==='boolean'&&
  typeof r.prepared==='boolean'&&order.every(k=>typeof r.content?.[k]==='string');
}
function validation(c,record) {
 if(!c.heading.trim())return 'Enter a heading.';
 for(const [key,n] of Object.entries(fields)){
  if(Array.from(c[key]).length>n||/[<>\u0000-\u001f\u007f]/u.test(c[key]))return 'Use plain text without markup or line breaks, within the field limit.';
 }
 if(record.hasLink&&(!c.linkLabel.trim()||!Object.hasOwn(pages,c.linkPath)))return 'Choose an existing page and enter a link label.';
 return '';
}

export default function ContentEditor({client,onLock,allowPrepare=false,allowPublish=false,initialPage='home'}) {
 const [page,setPage]=useState(()=>Object.hasOwn(pages,initialPage)?initialPage:'home'),[section,setSection]=useState('hero'),[retry,setRetry]=useState(0);
 const [record,setRecord]=useState(null),[draft,setDraft]=useState(null),[busy,setBusy]=useState(true);
 const [message,setMessage]=useState(''),[error,setError]=useState(''),[conflict,setConflict]=useState(false),[review,setReview]=useState(false),[releaseAction,setReleaseAction]=useState(null);
 const lease=useRef(0),flight=useRef(false), lock=useRef(onLock);lock.current=onLock;
 const current=validResult(record,page,section);
 const dirty=current&&draft&&!same(draft,record.content);

 useEffect(()=>{
  const active=++lease.current;const controller=new AbortController();
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(10000)]);setRecord(null);setDraft(null);setConflict(false);
  setBusy(true);setError('');setMessage('');setReview(false);setReleaseAction(null);
  command(client,'read',{p_page:page,p_section:section},{signal,allowPrepare}).then(result=>{
   if(lease.current!==active)return;
   if(result.auth){lock.current('Sign in again to edit content.');return;}
   if(!validResult(result.data,page,section))throw Error('Bad content reply');
   setRecord(result.data);setDraft(result.data.content);
  }).catch(()=>{if(lease.current===active)setError('Could not load this section. No changes were made.');})
  .finally(()=>{if(lease.current===active)setBusy(false);});
  return ()=>{controller.abort();lease.current++;flight.current=false;};
 },[client,allowPrepare,page,section,retry]);

 const change=(key,value)=>{setDraft(previous=>({...previous,[key]:value}));setMessage('');setReview(false);setReleaseAction(null);};
 const reload=()=>{setRetry(value=>value+1);};
 async function write(operation,action){
  if(!current||busy||flight.current||conflict)return;
  const problem=validation(draft,record);if(problem){setError(problem);return;}
  if(operation==='save'&&!dirty)return;
  if(operation==='prepare'&&(dirty||!review||!record.canPrepare||record.revision<1||record.prepared))return;
  const active=lease.current;flight.current=true;setBusy(true);setMessage('');setError('');
  try {
   const result=await command(client,operation,{p_page:page,p_section:section,
     p_expected_revision:record.revision,...(operation==='save'?{p_content:draft}:operation==='release'?{p_action:action}:{})},
     {signal:AbortSignal.timeout(10000),allowPrepare});
   if(lease.current!==active)return;
   if(result.auth){lock.current('Sign in again to edit content.');return;}
   if(result.conflict){setConflict(true);setError('Another session changed this section. Your local edits are still here.');return;}
   if(result.disabled){setReview(false);setError('Release preparation is disabled. The public site is unchanged.');return;}
   if(!validResult(result.data,page,section)||
      (operation==='release'&&result.data.revision!==record.revision+1)||
      (operation==='prepare'&&(!result.data.prepared||result.data.revision!==record.revision))||
      (operation==='save'&&(result.data.revision!==record.revision+1||!same(draft,result.data.content))))throw Error('Unexpected receipt');
   setRecord(result.data);setDraft(result.data.content);setReview(false);setReleaseAction(null);
   setMessage(operation==='save'?'Draft saved. The public site is unchanged.':operation==='release'?
     (action==='publish'?'Section published. Open the website to verify.':'The website now uses its original copy for this section.'):
     'Release version prepared. The public site is unchanged.');
  } catch {if(lease.current===active){setConflict(true);setError('Could not confirm this change. Keep your edits and reload before retrying.');}}
  finally {if(lease.current===active){flight.current=false;setBusy(false);}}
 }

 return <section className="card content-desk" aria-labelledby="content-desk-title">
  <header className="card-head"><div><h2 id="content-desk-title">Page content drafts</h2><p>Edit selected website sections without changing the live site.</p></div></header>
  <div className="content-desk-body">
   <div className="content-pickers">
    <label>Page<select aria-label="Page" value={page} disabled={busy||Boolean(dirty)}
      onChange={event=>{setPage(event.target.value);setSection('hero');}}>
      {Object.entries(pages).map(([key,p])=><option key={key} value={key}>{p.title}</option>)}
    </select></label>
    <label>Section<select aria-label="Section" value={section} disabled={busy||Boolean(dirty)} onChange={event=>setSection(event.target.value)}>
      {Object.entries(pages[page].sections).map(([key,name])=><option key={key} value={key}>{name}</option>)}
    </select></label>
   </div>
   {busy&&!record&&<p role="status">Loading saved draft…</p>}
   {error&&<p className="error" role="alert">{error}</p>}
   {message&&<p className="message" role="status">{message}</p>}
   {!record&&!busy&&<button className="secondary" type="button" onClick={reload}>Retry loading</button>}
   {current&&draft&&<>
    <div className="content-edit-grid">
     <form onSubmit={event=>{event.preventDefault();void write('save');}}>
      <p>Saved revision {record.revision}{dirty?' · Unsaved edits':''}</p>
      <fieldset disabled={busy}>
       {Object.entries(fields).filter(([key])=>(key!=='body'||record.hasBody)&&(key!=='linkLabel'||record.hasLink)).map(([key,max])=>
        <label key={key}>{labels[key]}{key==='body'?
         <textarea rows="5" maxLength={max} value={draft[key]} onChange={event=>change(key,event.target.value)}/>:
         <input value={draft[key]} maxLength={max} required={key==='heading'||key==='linkLabel'} onChange={event=>change(key,event.target.value)}/>}</label>)}
       {record.hasLink&&<label>Link destination<select aria-label="Link destination" value={draft.linkPath} onChange={event=>change('linkPath',event.target.value)}>
        {Object.entries(pages).map(([key,p])=><option key={key} value={key}>{p.title}</option>)}
       </select></label>}
      </fieldset>
      <div className="content-actions">
       <button className="primary" type="submit" disabled={!dirty||busy||conflict}>Save draft</button>
       <button className="secondary" type="button" disabled={busy} onClick={reload}>{dirty?'Discard local edits and reload':'Reload saved draft'}</button>
      </div>
     </form>
     <section className="content-preview" aria-labelledby="preview-title">
      <p className="eyebrow" id="preview-title">SECTION PREVIEW · NOT LIVE</p>
      <p>{draft.eyebrow}</p><h3>{draft.heading||'Heading preview'}</h3>
      {record.hasBody&&<p>{draft.body}</p>}
      {record.hasLink&&<p className="content-link-preview">{draft.linkLabel} → {pages[draft.linkPath]?.title}</p>}
     </section>
    </div>
    <section className="content-release" aria-labelledby="release-title">
     <h3 id="release-title">Publish workflow</h3>
     {allowPublish?<><p>{Number.isInteger(record.publishedRevision)?'Live revision '+record.publishedRevision+'.':'The website is using the original copy.'} Only this saved section is affected.</p>
      {releaseAction?
       <div className="content-actions">
        <button type="button" className="secondary" onClick={()=>setReleaseAction(null)}>Cancel</button>
        <button type="button" className="primary" disabled={dirty||busy||conflict}
         onClick={()=>void write('release',releaseAction)}>{releaseAction==='publish'?'Confirm publish section':'Confirm restore original copy'}</button>
       </div>:
       <div className="content-actions">
        <button type="button" className="primary" disabled={busy||dirty||conflict||record.revision<1} onClick={()=>setReleaseAction('publish')}>Publish saved section</button>
        {Number.isInteger(record.publishedRevision)&&<button type="button" className="secondary" disabled={busy||dirty||conflict} onClick={()=>setReleaseAction('reset')}>Restore original copy</button>}
        <a className="secondary" href={'/site/?page='+page}>View page on website</a>
       </div>}
     </>:record.prepared?<p>This saved revision is prepared for review. It is not live.</p>:!record.canPrepare?
      <p>Release preparation is not enabled. The public site still uses its current GitHub Pages release.</p>:
      <><p>Prepare a saved revision for review. This never publishes the public website.</p>
       {!review?<button className="secondary" type="button" disabled={busy||dirty||conflict||record.revision<1} onClick={()=>setReview(true)}>Review for publication</button>:
        <div className="content-actions"><button className="secondary" type="button" disabled={busy} onClick={()=>setReview(false)}>Cancel review</button>
         <button className="primary" type="button" disabled={busy||dirty||conflict} onClick={()=>void write('prepare')}>Confirm prepare revision {record.revision}</button></div>}</>}
    </section>
   </>}
  </div>
 </section>;
}
