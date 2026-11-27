import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Archive,Image as Photo,Trash2,UploadCloud,RotateCcw,ArrowDown,Eye,Pencil,X,FileImage} from 'lucide-react';
import './owner-media.css';
import fieldLandscape from '../assets/clarens-landscape-1200.webp';
import farmFields from '../assets/clarens-farms-1200.webp';
import farmer from '../assets/farmer-in-field-1200.webp';
import produce from '../assets/organic-produce-1200.webp';
import greenhouse from '../assets/sa-greenhouse.webp';
const websiteImages=[
 ['Clarens landscape','Farm country near Clarens in the Free State, South Africa',fieldLandscape],
 ['Clarens agricultural fields','Agricultural fields near Clarens in the Free State',farmFields],
 ['Farmer walking in a field','A farmer walking across a South African field',farmer],
 ['Fresh produce','Fresh produce arranged at Oranjezicht City Farm',produce],
 ['Cape Town greenhouse','Plants inside a greenhouse in Cape Town',greenhouse],
];
function WebsiteImages({onBack}){
 return <section className="owner-media" aria-label="Website images">
  <article className="card desk-card"><header className="card-head"><div><h2>Website images</h2><p>Browse photos already used on the AGRYDEV website.</p></div><span className="connection-tag">Read-only</span></header>
  <div className="media-surface">
   <p className="media-note">These images are part of the website design. They are separate from your private uploads and can’t be deleted from here.</p>
   <div className="media-views"><button type="button" className="secondary" onClick={onBack}>Back to private library</button></div>
   <div className="media-grid">{websiteImages.map(([title,alt,src])=><article className="media-tile" key={src}>
     <div className="media-visual"><img src={src} alt={alt} loading="lazy" decoding="async"/></div>
     <div className="media-info"><h3>{title}</h3></div>
   </article>)}</div>
  </div></article>
 </section>;
}
import {privateOwnerMedia} from './media-direct.mjs';
const accepted=['image/jpeg','image/png','image/webp'];
const limit=1572864; // Portable cap for the no-R2 launch path.
const rightOptions=[['review','Needs rights review'],['owned','Owned or commissioned'],['licensed','Permission or licence recorded']];
const errorText={
 media_invalid_image:'That image is not a supported JPEG, PNG or WebP, is damaged, or exceeds the pixel limit.',
 media_too_large:'This file is too large. Resize or compress it below 1.5 MiB and try again.',
 media_quota:'This private library has reached its storage limit. Archived media remains recoverable and still counts.',
 media_archived:'This same image is in Trash. Restore it rather than uploading it again.',
 media_in_use:'This image is still referenced. Remove it from the relevant draft, scheduled or published content first.',
 media_stale:'That image was edited in another session. Close this form and refresh before editing again.',
 media_not_found:'That image is no longer available in this view.',
 media_unavailable:'Private media is not available on this deployment. No new upload or public change has been confirmed.',
 invalid_request:'Check the file and required text, and try again.'
};
const endpoint='/__owner-api/';
const thumbnailQueue=[];
let thumbnailActive=0;
function runThumbnails(){
 while(thumbnailActive<3&&thumbnailQueue.length){
  const {signal,read,done,reject}=thumbnailQueue.shift();
  if(signal.aborted){reject(new DOMException('Aborted','AbortError'));continue;}
  thumbnailActive++;
  Promise.resolve().then(read).then(done,reject).finally(()=>{thumbnailActive--;runThumbnails();});
 }
}
function AssetThumbnail({asset,load,active}){
 const tile=useRef(null),[url,setUrl]=useState(''),[failed,setFailed]=useState(false);
 useEffect(()=>{
  setUrl('');setFailed(false);
  if(!active)return;
  const ctrl=new AbortController();let objectUrl,observer;
  const start=()=>void new Promise((done,reject)=>{
   thumbnailQueue.push({signal:ctrl.signal,read:()=>load('media-preview',{id:asset.id},true,ctrl.signal,true),done,reject});
   runThumbnails();
  }).then(blob=>{
   if(!ctrl.signal.aborted){ objectUrl=URL.createObjectURL(blob);setUrl(objectUrl); }
  }).catch(()=>{if(!ctrl.signal.aborted)setFailed(true);});
  if(typeof IntersectionObserver==='function'&&tile.current){
   observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();start();}},{rootMargin:'160px'});
   observer.observe(tile.current);
  }else start();
  return ()=>{observer?.disconnect();ctrl.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[asset.id,asset.updatedAt,active,load]);
 return <div className="media-visual" ref={tile}>
  {url&&!failed?<img src={url} alt="" decoding="async" onError={()=>setFailed(true)}/>:<FileImage size={28} aria-hidden="true"/>}
  <span>{asset.mime.split('/')[1].toUpperCase()} {asset.width} × {asset.height}</span>
 </div>;
}
const nameRights=r=>rightOptions.find(x=>x[0]===r)?.[1]||'Needs rights review';
const asSize=n=>n>=1048576?(n/1048576).toFixed(2)+' MiB':Math.ceil(n/1024)+' KB';
const at=new Intl.DateTimeFormat('en-ZA',{dateStyle:'medium',timeZone:'Africa/Johannesburg'});
async function req(op,data,signal,accessToken=null){
 return fetch(endpoint+op,{method:'POST',credentials:accessToken?'omit':'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
  headers:{'x-agry-owner-request':'1',...(accessToken?{authorization:'Bearer '+accessToken}:{}),...(data instanceof FormData?{}:{'content-type':'application/json'})},
  body:data instanceof FormData?data:JSON.stringify(data),signal});
}
function IconButton({Icon,children,...props}){return <button type="button" {...props}><Icon size={16} aria-hidden="true"/>{children}</button>;}
function AssetForm({data,onChange,prefix,disabled}){
 return <div className="media-meta">
  <label htmlFor={prefix+'-alt'}>Alternative text<input id={prefix+'-alt'} required maxLength={180} value={data.alt} onChange={e=>onChange('alt',e.target.value)} disabled={disabled}/></label>
  <label htmlFor={prefix+'-credit'}>Credit or rights record<input id={prefix+'-credit'} required maxLength={220} value={data.credit} onChange={e=>onChange('credit',e.target.value)} disabled={disabled}/></label>
  <label htmlFor={prefix+'-rights'}>Rights status<select id={prefix+'-rights'} value={data.rights} onChange={e=>onChange('rights',e.target.value)} disabled={disabled}>{rightOptions.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 </div>;
}
export function OwnerMedia({onLock,getAccessToken,directClient}){
 const [website,setWebsite]=useState(false);
 const [archived,setArchived]=useState(false),[rows,setRows]=useState([]),[more,setMore]=useState(false),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),
 [failure,setFailure]=useState(''),[message,setMessage]=useState(''),[queue,setQueue]=useState([]),[drag,setDrag]=useState(false),[edition,setEdition]=useState(null),[thumb,setThumb]=useState(null);
 const calls=useRef(new Set()),lock=useRef(onLock),mounted=useRef(true),chooser=useRef(null),dialog=useRef(null),returnFocus=useRef(null),loadedMore=useRef(false),loadId=useRef(0);
 lock.current=onLock;
 const withCall=useCallback(async(op,data,preview=false,externalSignal,background=false)=>{
  const controller=new AbortController();calls.current.add(controller);
  const cancel=()=>controller.abort();
  if(externalSignal?.aborted)cancel();
  else externalSignal?.addEventListener('abort',cancel,{once:true});
  try{
   let r=directClient?await privateOwnerMedia({op,data,signal:controller.signal,client:directClient,getAccessToken,origin:location.origin}):await req(op,data,controller.signal);
   if(!directClient&&r.status===401&&getAccessToken&&!controller.signal.aborted){
    const preflight=await r.json().catch(()=>null);
    if(preflight?.error==='owner_cookie_missing'){
     const token=await getAccessToken();
     if(token&&!controller.signal.aborted){
      r=await req(op,data,controller.signal,token);
     }
    }
   }
   if(r.status===401&&!background){lock.current('Your owner access changed. Sign in to continue.');throw new Error('Media access ended.');}
   if(preview&&r.ok){const t=r.headers.get('content-type');if(!accepted.includes(t))throw new Error('Private preview is unavailable.');return await r.blob();}
   const p=await r.json().catch(()=>null);
   if(!r.ok)throw new Error(errorText[p?.error]||'The media operation did not complete. Try again.');
   if(!p||!Object.hasOwn(p,'data'))throw new Error('Unexpected media response.');
   return p;
  }finally{externalSignal?.removeEventListener('abort',cancel);calls.current.delete(controller);}
 },[getAccessToken,directClient]);
 const read=useCallback(async(target,after=null)=>{
  if(loadedMore.current&&after)return;
  loadedMore.current=Boolean(after);const seq=++loadId.current;
  setLoading(true);setFailure('');
  try{
   const result=await withCall('media-list',{archived:target,at:after?.createdAt??null,id:after?.id??null});
   if(!mounted.current||seq!==loadId.current)return;
   if(!Array.isArray(result.data))throw Error('Private media is unavailable.');
   setRows(r=>after?[...r,...result.data]:result.data);setMore(result.more===true);
  }catch(e){if(mounted.current&&seq===loadId.current&&e.name!=='AbortError'){if(!after)setRows([]);setFailure(e.message);}}
  finally{if(mounted.current&&seq===loadId.current){setLoading(false);loadedMore.current=false;}}
 },[withCall]);
 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;for(const a of calls.current)a.abort();calls.current.clear();};},[]);
 useEffect(()=>{setRows([]);setMore(false);void read(archived);},[archived,read]);
 useEffect(()=>{
  if(!edition){if(dialog.current?.open)dialog.current.close();return;}
  if(!dialog.current?.open)dialog.current?.showModal();
 },[edition]);
 const selected=edition?.asset, selectedId=selected?.id;
 useEffect(()=>{
  if(edition?.kind!=='preview')return;
  const ctrl=new AbortController();let url;
  setThumb(null);
  void withCall('media-preview',{id:selectedId},true,ctrl.signal).then(blob=>{
   if(ctrl.signal.aborted)return;
   url=URL.createObjectURL(blob);setThumb({url,id:selectedId});
  }).catch(e=>{if(!ctrl.signal.aborted)setThumb({error:e.message,id:selectedId});});
  return ()=>{ctrl.abort();if(url)URL.revokeObjectURL(url);};
 },[edition?.kind,selectedId,withCall]);
 const stage=files=>{
  if(busy||archived)return;
  const good=[],bad=[];
  for(const f of Array.from(files)){
   if(!accepted.includes(f.type)||f.size>limit||f.size<24)bad.push(f.name);
   else good.push({id:crypto.randomUUID(),file:f,alt:'',credit:'',rights:'review',error:''});
  }
  setQueue(q=>[...q,...good].slice(0,8));
  setFailure((bad.length?'Skipped unsupported or oversized files: '+bad.slice(0,3).join(', ')+'. ':'')+
   (queue.length+good.length>8?'You can stage up to eight images at once.':''));
  setMessage('');
 };
 const upload=async e=>{
  e.preventDefault();if(!queue.length||busy)return;
  setBusy(true);setFailure('');setMessage('');
  let saved=0;
  try{
   for(const x of queue){
    if(!mounted.current)break;
    const f=new FormData();f.append('file',x.file);f.append('alt',x.alt.trim());f.append('credit',x.credit.trim());f.append('rights',x.rights);
    try{await withCall('media-upload',f);saved++;if(mounted.current)setQueue(q=>q.filter(a=>a.id!==x.id));}
    catch(err){
     if(!mounted.current||err.name==='AbortError'||err.message==='Media access ended.')break;
     setQueue(q=>q.map(a=>a.id===x.id?{...a,error:err.message}:a));
    }
   }
   if(mounted.current&&saved){await read(false);if(mounted.current)setMessage(saved+' image'+(saved===1?'':'s')+' added to the private library. Nothing was published.');}
  }finally{if(mounted.current)setBusy(false);}
 };
 function open(kind,asset,button){returnFocus.current=button;setEdition({kind,asset,error:''});}
 function close(){
  if(busy)return;setEdition(null);requestAnimationFrame(()=>returnFocus.current?.focus());
 }
 const update=async e=>{
  e.preventDefault();if(!edition||busy)return;
  setBusy(true);
  try{
   const a=edition.asset;
   if(edition.kind==='edit')await withCall('media-update',{id:a.id,updatedAt:a.updatedAt,alt:a.alt.trim(),credit:a.credit.trim(),rights:a.rights});
   if(edition.kind==='trash'||edition.kind==='restore')await withCall('media-archive',{id:a.id,archived:edition.kind==='trash'});
   if(!mounted.current)return;
   setMessage(edition.kind==='trash'?'Image moved to Trash. No public file changed.':edition.kind==='restore'?'Image restored to the private library.':'Image details saved privately.');
   setEdition(null);await read(archived);
  }catch(err){if(mounted.current&&err.name!=='AbortError')setEdition(p=>p?{...p,error:err.message}:p);}
  finally{if(mounted.current)setBusy(false);}
 };
 if(website)return <WebsiteImages onBack={()=>setWebsite(false)}/>;
 return <section className="owner-media" aria-label="Private media library">
  <article className="card desk-card"><header className="card-head"><div><h2>Media library</h2><p>Upload images for review, maintain image details, and restore items from Trash.</p></div><span className="connection-tag">Private • not published</span></header>
  <div className="media-surface">
   <p className="media-note">Uploads stay here until a separate publishing workflow approves them. They never replace or remove photos on the public site.</p>
   <div className="media-views" role="group" aria-label="Media views">
    <IconButton Icon={Photo} className="secondary" aria-pressed={!archived} onClick={()=>{setArchived(false);setMessage('')}} disabled={busy}>Library</IconButton>
    <IconButton Icon={Eye} className="secondary" aria-pressed={false} onClick={()=>setWebsite(true)} disabled={busy||queue.length>0}>Website images</IconButton>
    <IconButton Icon={Archive} className="secondary" aria-pressed={archived} onClick={()=>{setArchived(true);setMessage('')}} disabled={busy}>Trash</IconButton>
   </div>
   {!archived&&<><div className={'media-drop'+(drag?' dropping':'')} onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);stage(e.dataTransfer.files);}}>
    <UploadCloud size={27} aria-hidden="true"/><div><strong>Drop images here</strong><p>JPEG, PNG or WebP. Up to 1.5 MiB, 4,096 px per side and 8.5 million pixels. No animation.</p></div>
    <input ref={chooser} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="Choose image files" onChange={e=>{stage(e.target.files);e.target.value='';}}/>
    <button type="button" className="primary" onClick={()=>chooser.current?.click()} disabled={busy||loading||Boolean(failure&&rows.length===0&&queue.length===0&&failure.includes('not available on this deployment'))}>Select files</button>
   </div>
   {queue.length>0&&<form className="media-staging" onSubmit={upload}>
    <h3>Prepare {queue.length} {queue.length===1?'image':'images'}</h3>
    {queue.map((x,i)=><fieldset key={x.id} className="media-queued"><legend>{x.file.name} · {asSize(x.file.size)}</legend>
     <AssetForm data={x} prefix={'upload-'+x.id} disabled={busy} onChange={(k,v)=>setQueue(q=>q.map(r=>r.id===x.id?{...r,[k]:v}:r))}/>
     {x.error&&<p className="error" role="alert">{x.error}</p>}
     <button type="button" className="read" disabled={busy} aria-label={'Remove '+x.file.name+' from selection'} onClick={()=>setQueue(q=>q.filter(r=>r.id!==x.id))}>Remove</button>
    </fieldset>)}
    <button type="submit" className="primary" disabled={busy}>{busy?'Uploading privately…':'Upload '+queue.length+' privately'} <UploadCloud size={16} aria-hidden="true"/></button>
   </form>}</>}
   {failure&&<p role="alert" className="error media-note">{failure} <button type="button" className="read" onClick={()=>void read(archived)} disabled={busy||loading}>Refresh</button></p>}
   {message&&<p role="status" className="message media-note">{message}</p>}
   {loading&&<p role="status" className="media-note">Loading private images…</p>}
   {!loading&&rows.length>0&&<p className="media-note">{rows.length} {rows.length===1?'image':'images'} shown{more?' so far':''}</p>}
   {!failure&&!loading&&!rows.length&&<p className="media-empty">{archived?'Trash is empty.':'There are no uploaded images yet.'}</p>}
   <div className="media-grid">
    {rows.map(a=><article className="media-tile" key={a.id}>
     <AssetThumbnail asset={a} load={withCall} active={!archived}/>
     <div className="media-info"><h3>{a.filename}</h3><p>{a.alt}</p><small>{asSize(a.size)} · {at.format(new Date(a.createdAt))}</small><small>{nameRights(a.rights)} · {a.references} {a.references===1?'reference':'references'}</small></div>
     <div className="media-tile-actions">{archived?<IconButton Icon={RotateCcw} className="secondary" onClick={e=>open('restore',a,e.currentTarget)}>Restore</IconButton>:<>
      <IconButton Icon={Eye} className="read" onClick={e=>open('preview',a,e.currentTarget)} aria-label={'Preview '+a.filename}>Preview</IconButton>
      <IconButton Icon={Pencil} className="read" onClick={e=>open('edit',a,e.currentTarget)} aria-label={'Edit '+a.filename}>Edit</IconButton>
      <IconButton Icon={Trash2} className="media-danger read" onClick={e=>open('trash',a,e.currentTarget)} aria-label={'Trash '+a.filename}>Trash</IconButton>
     </>}</div>
    </article>)}
   </div>
   {more&&<IconButton Icon={ArrowDown} className="secondary media-more" onClick={()=>void read(archived,rows.at(-1))} disabled={loading||busy}>Load more images</IconButton>}
  </div></article>
  <dialog ref={dialog} className="owner-media-dialog" aria-labelledby="owner-media-dialog-title"
   onCancel={e=>{e.preventDefault();close();}} onClose={()=>{if(!busy){setEdition(null);requestAnimationFrame(()=>returnFocus.current?.focus());}}}>
   {edition&&<form onSubmit={update}><header><div><h2 id="owner-media-dialog-title">{{preview:'Private image preview',edit:'Edit image details',trash:'Move image to Trash?',restore:'Restore image?'}[edition.kind]}</h2><p>{selected.filename}</p></div>
     <button type="button" className="icon-button" disabled={busy} aria-label="Close" onClick={close}><X size={19} aria-hidden="true"/></button></header>
    <div className="media-dialog-body">
    {edition.kind==='preview'&&(thumb?.id===selectedId&&thumb?.url?<figure><img src={thumb.url} alt={selected.alt} onError={()=>setThumb({id:selectedId,error:'This image could not be decoded. Keep it in quarantine.'})}/><figcaption>{selected.credit}</figcaption></figure>:
      thumb?.id===selectedId&&thumb?.error?<p role="alert">{thumb.error}</p>:<p role="status">Opening private preview…</p>)}
    {edition.kind==='edit'&&<AssetForm data={selected} prefix="edit-media" disabled={busy} onChange={(k,v)=>setEdition(d=>({...d,asset:{...d.asset,[k]:v}}))}/>}
    {edition.kind==='trash'&&<p>Trash is reversible. This action will be blocked if the image is referenced. No public file will be deleted.</p>}
    {edition.kind==='restore'&&<p>Restore this image to the private library. This does not publish it.</p>}
    {edition.error&&<p className="error" role="alert">{edition.error}</p>}
    </div><footer><button type="button" className="secondary" disabled={busy} onClick={close}>{edition.kind==='preview'?'Close':'Cancel'}</button>
      {edition.kind!=='preview'&&<button type="submit" disabled={busy} className={'primary'+(edition.kind==='trash'?' media-danger-primary':'')}>{busy?'Working…':{edit:'Save details',trash:'Move to Trash',restore:'Restore privately'}[edition.kind]}</button>}</footer>
   </form>}
  </dialog>
 </section>;
}
