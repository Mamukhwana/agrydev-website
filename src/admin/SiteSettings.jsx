import React,{useEffect,useState} from 'react';
import {canonicalFor,safeImage,seo,settingsLabels} from '../seo.mjs';
import {cmsCommand} from './cms/cms-model.mjs';
import './settings.css';

const fields=[
 ['name','Site name',120,'AGRYDEV'],
 ['title','SEO title',120,'Leave blank to use the automatic title'],
 ['description','Meta description',320,'Leave blank to use the default description'],
 ['image','Social share image URL',600,'https://…'],
];
const empty={name:'',title:'',description:'',image:''};
const details=r=>({...empty,...r});
export default function SiteSettings({client,initialScope='site'}){
 const [scope,setScope]=useState(initialScope),[docs,setDocs]=useState([]),[listError,setListError]=useState(false);
 useEffect(()=>{
  const request=new AbortController();
  Promise.all(['page','post'].map(kind=>cmsCommand(client,'list',{p_kind:kind},{kind,signal:request.signal})))
   .then(results=>{if(!request.signal.aborted){setDocs(results.flatMap(r=>r.data||[]));setListError(results.some(r=>!r.data));}})
   .catch(()=>{if(!request.signal.aborted)setListError(true);});
  return ()=>request.abort();
 },[client]);
 const options=docs.map(d=>({scope:d.kind+':'+d.slug,label:(d.kind==='post'?'Post: ':'Page: ')+d.title,available:d.publishedRevision!==null}));
 const current=options.find(o=>o.scope===scope);
 return <section className="card seo-settings">
   <label htmlFor="seo-target">Edit settings for</label>
   <select id="seo-target" value={scope} onChange={e=>setScope(e.target.value)}>
    {Object.entries(settingsLabels).map(([key,label])=><option value={key} key={key}>{label}</option>)}
    {options.map(o=><option value={o.scope} key={o.scope}>{o.label}{o.available?'':' (draft)'}</option>)}
   </select>
   {listError&&<p role="status">The page and blog list is unavailable. Built-in page settings are still listed.</p>}
   <SettingsForm key={scope} client={client} scope={scope} label={settingsLabels[scope]||current?.label} available={current?.available!==false}/>
 </section>;
}
function SettingsForm({client,scope,label,available}){
 const [model,setModel]=useState(null),[defaults,setDefaults]=useState({}),[form,setForm]=useState(empty),[busy,setBusy]=useState(true);
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[confirm,setConfirm]=useState(false),[retry,setRetry]=useState(0);
 const live=details(model?.published), saved=details(model?.draft);
 const equal=(a,b)=>fields.every(([k])=>a[k]===b[k]);
 const dirty=!equal(form,saved), pending=!equal(saved,live);
 const previewScope=scope==='site'?'home':scope;
 const preview=seo(previewScope,scope==='site'?{site:form}:{site:defaults,[scope]:form},
   scope.includes(':')?{title:(label||'').replace(/^(Page|Post): /,'')}:{});
 async function call(action,params={},signal=AbortSignal.timeout(12000),target=scope){
  const r=await client.rpc('agry_owner_settings',{p_scope:target,p_action:action,...params}).abortSignal(signal);
  if(r?.status===409||r?.data?.status==='conflict')throw Error('Another tab saved changes. Reload the settings before editing again.');
  if(r?.error||!r?.data||r.data.scope!==target)throw Error('Settings could not be confirmed. Check your connection or sign in again, then reload the settings.');
  return r.data;
 }
 useEffect(()=>{
  const ctrl=new AbortController(), signal=AbortSignal.any([ctrl.signal,AbortSignal.timeout(12000)]);
  setBusy(true);setError('');setModel(null);setConfirm(false);setNotice('');
  Promise.all([call('read',{},signal),scope==='site'?Promise.resolve(null):call('read',{},signal,'site').catch(()=>null)])
   .then(([d,g])=>{if(!ctrl.signal.aborted){setModel(d);setForm(details(d.draft));setDefaults(g?.published||{});}})
   .catch(e=>{if(!ctrl.signal.aborted)setError(e.message);}).finally(()=>{if(!ctrl.signal.aborted)setBusy(false);});
  return ()=>ctrl.abort();
 },[client,scope,retry]);
 async function submit(action){
  if(!model||busy)return;
  if(action==='save'&&form.image.trim()&&!safeImage(form.image)){setError('Enter a public HTTPS image URL, or leave it blank.');return;}
  setBusy(true);setError('');setNotice('');setConfirm(false);
  try{
   const draft=Object.fromEntries(fields.filter(([k])=>scope==='site'||k!=='name').map(([k])=>[k,form[k].trim()]).filter(([,v])=>v));
   const data=await call(action,{p_revision:model.revision,...(action==='save'?{p_data:draft}:{})});
   setModel(data);setForm(details(data.draft));setNotice(action==='save'?'Draft saved. The public site is unchanged.':'Published. The page reads this metadata now; link previews refresh after the next website build and recrawl.');
  }catch(e){setError(e.message);}
  finally{setBusy(false);}
 }
 return <div className="seo-editor">
  {error&&<p className="error" role="alert">{error}</p>}
  {notice&&<p className="message" role="status">{notice}</p>}
  {!model?(busy?<p role="status">Loading settings…</p>:<button className="secondary" onClick={()=>setRetry(n=>n+1)}>Retry</button>):
  <>
   <form onSubmit={e=>{e.preventDefault();void submit('save');}}>
    <h2>{label}</h2>
    <p>{scope==='site'?'Set the site name and default metadata. Individual pages can override the description and share image. The default title is used on the homepage.':'Leave a field blank to use the site default or the page’s own title and summary.'}</p>
    <fieldset disabled={busy}>
    {fields.filter(([k])=>scope==='site'||k!=='name').map(([k,name,max,placeholder])=>
     <label key={k}>{name}{k==='description'?
      <textarea rows="3" maxLength={max} value={form[k]} onChange={e=>{setConfirm(false);setForm({...form,[k]:e.target.value});}} placeholder={placeholder}/>:
      <input type={k==='image'?'url':'text'} maxLength={max} value={form[k]} onChange={e=>{setConfirm(false);setForm({...form,[k]:e.target.value});}} placeholder={placeholder}/>}
      {k!=='image'&&<small>{form[k].length} / {max}</small>}</label>)}
    </fieldset>
    <div className="seo-actions">
     <button className="primary" type="submit" disabled={busy||!dirty}>Save SEO draft</button>
     <button className="secondary" type="button" onClick={()=>setConfirm(true)} disabled={busy||dirty||!pending||!available}>Publish saved SEO</button>
     {error&&<button className="secondary" type="button" disabled={busy} onClick={()=>{if(!dirty||window.confirm('Reload and discard unsaved edits?'))setRetry(n=>n+1);}}>Reload settings</button>}
    </div>
   </form>
   <aside className="seo-preview" aria-label="Search result preview">
    <p className="eyebrow">Search preview</p><span>{preview.url||canonicalFor('home')}</span>
    <strong>{preview.title}</strong><p>{preview.description||'No description set.'}</p>
    <small>Search engines can choose different wording. Shared previews may also be cached.</small>
    {!available&&<p>Publish the page or post before publishing its SEO settings.</p>}
   </aside>
   {confirm&&<div className="seo-confirm" role="group" aria-label="Confirm SEO publication">
    <p>Publish these saved settings for {label}? This won’t change the page content.</p>
    <button type="button" className="primary" onClick={()=>void submit('publish')}>Confirm publish</button>
    <button type="button" className="secondary" onClick={()=>setConfirm(false)}>Cancel</button>
   </div>}
  </>}
 </div>;
}
