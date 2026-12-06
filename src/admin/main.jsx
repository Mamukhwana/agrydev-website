import {OwnerMedia} from './OwnerMedia.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import {ArrowLeft,ArrowRight,Check,ChevronRight,FileText,LockKeyhole,LogOut,RefreshCw,ShieldCheck,Users,X} from 'lucide-react';
import {createSessionStorage} from './session-storage.mjs';
import {clearReloadProof,loadReloadProof} from './refresh-vault.js';
import '../fonts.css';
import './style.css';
import {nav,Overview,PlanningPage,publicSite,subtitles} from './WorkspacePages.jsx';
import ContentEditor from './ContentEditor.jsx';
import SiteSettings from './SiteSettings.jsx';
import PageEditing from './PageEditing.jsx';
import CmsLibrary from './cms/CmsLibrary.jsx';
import TeamPage from './TeamPage.jsx';
import {completeInvitation,InviteForm,InvitationProblem,readInvitation} from './InviteForm.jsx';
import {canonicalFor} from '../seo.mjs';
import {publicOrigin} from '../domains.mjs';
import {siteLocation,isEditionPage,isCmsSlug} from './current-page.mjs';

const url='https://qjfjbfwuvwyholifdaon.supabase.co';
const key=import.meta.env.VITE_AGRY_ADMIN_PUBLISHABLE_KEY;
const cookieSession=import.meta.env.VITE_AGRY_ADMIN_COOKIE_SESSION==='1';
const sdkAttach=import.meta.env.VITE_AGRY_ADMIN_SDK_ATTACH==='1';
const edgeEnabled=cookieSession||sdkAttach;
const mediaEnabled=edgeEnabled&&import.meta.env.VITE_AGRY_OWNER_MEDIA_ENABLE==='1';
const enabled=import.meta.env.VITE_AGRY_ADMIN_ENABLE==='1' && (cookieSession||/^sb_publishable_[A-Za-z0-9_-]{15,}$/.test(key||''));
let incomingInvitation=readInvitation(window);
const validRole=value=>['owner','editor','reviewer'].includes(value);
const ownerNav=[...nav,{key:'team',title:'Team',icon:Users}];
const staffNav=[{key:'library',title:'Content library',icon:FileText}];
function ownerRequest(op,input={},options={}){
  return fetch('/__owner-api/'+op,{
    ...options,method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
    headers:{'content-type':'application/json','x-agry-owner-request':'1'},body:JSON.stringify(input),
  }).then(async result=>({status:result.status,ok:result.ok,data:await result.json()}));
}
const rpcCalls={agry_owner_settings:'site-settings',agry_owner_inbox_page:'page',agry_owner_inbox_detail:'detail',agry_owner_overview_metrics:'metrics',agry_owner_content_read:'content-read',
  agry_owner_content_save:'content-save',agry_owner_content_prepare:'content-prepare',
  agry_owner_assembly_read:'assembly-read',agry_owner_assembly_save:'assembly-save',agry_owner_assembly_release:'assembly-release',agry_owner_layout_read:'layout-read',agry_owner_layout_save:'layout-save',agry_owner_section_release:'section-release',
  agry_owner_cms_list:'cms-list',agry_owner_cms_read:'cms-read',agry_owner_cms_create:'cms-create',
  agry_owner_cms_save:'cms-save',agry_owner_cms_release:'cms-release',
  agry_team_list:'team-list',agry_team_set_role:'team-set-role',agry_team_revoke:'team-revoke'};
const directRoute=next=>{
  if(sdkAttach&&window.location.pathname!==next){
    window.history.replaceState(null,'',next==='/login/'?next:next+window.location.search);
    return false; // Preserve the confirmed SDK session in this tab.
  }
  if(cookieSession&&window.location.pathname!==next){
    window.location.replace(next==='/login/'?next:next+window.location.search);
    return true;
  }
  return false;
};
const cookieClient={rpc(name,input){return {abortSignal:async signal=>{
  if(!Object.hasOwn(rpcCalls,name))return {error:{status:400}};
  const reply=await ownerRequest(rpcCalls[name],input,{signal});
  return reply.ok?{data:reply.data.data}:{error:{status:reply.status},status:reply.status};
}};}};
const sessionStore=sdkAttach?createSessionStorage():null;
// This flag contains no credentials. It prevents a previous short-lived cookie
// from reopening the workspace after the new persistent session was signed out.
const sessionModeKey='agry.workspace.session-mode.v2';
function sessionMode(){try{return localStorage.getItem(sessionModeKey);}catch{return null;}}
function setSessionMode(value){try{localStorage.setItem(sessionModeKey,value);}catch{}}
function changeAccount(operation){
  if(sdkAttach&&navigator.locks)return navigator.locks.request('agry-workspace-change-account',operation);
  return operation();
}
function sessionDenied(error){
  return authError(error)||['refresh_token_not_found','refresh_token_already_used','session_not_found','bad_jwt','user_not_found'].includes(error?.code);
}
const sdkClient=enabled&&!cookieSession ? createClient(url,key,{
  auth:{persistSession:sdkAttach,autoRefreshToken:sdkAttach,detectSessionInUrl:false,flowType:'pkce',
    ...(sdkAttach?{storage:sessionStore,storageKey:'agry-workspace-auth-v2'}:{})},
  global:{fetch:(resource,options)=>fetch(resource,{...options,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
    ...(String(resource).includes('/auth/v1/logout')?{signal:AbortSignal.timeout(6000)}:{})})}
}) : null;

const types={contact:'Contact',registration:'Registration',partnership:'Partnership'};
const pageSize=20;
const idleMs=10*60*1000;
const timeFormat=new Intl.DateTimeFormat('en-ZA',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Johannesburg'});
const formatTime=v=>{const time=new Date(v);return isNaN(time.getTime()) ? 'Unknown' : timeFormat.format(time)+' SAST';};
const fields={name:'Full name',email:'Email address',phone:'Phone',track:'Programme',category:'Category',age:'Age',location:'Location',stage:'Business stage',landAccess:'Land access',growingSize:'Growing size',priorities:'Priorities',bottleneck:'Main bottleneck',organization:'Organisation',role:'Role',partnershipType:'Partnership type',cohortScale:'Cohort scale',meetingFormat:'Preferred meeting format',message:'Message'};
const qrPrefix='data:image/svg+xml;utf-8,';
function dataQr(v){
  if(typeof v!=='string'||!v.startsWith(qrPrefix)||v.length>200000)return null;
  // Never insert returned SVG as markup. Browser treats it only as a restricted image resource.
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(v.slice(qrPrefix.length));
}
function Brand(){return <div className="brand"><span className="brand-mark" aria-hidden="true"><svg width="29" height="29" viewBox="0 0 100 100"><path d="M14 88 46 14h12L26 88H14Zm18 0 21-49h10L42 88H32Z" fill="#f7f9f8"/><path d="M52 14h12l28 74H80L52 14ZM45 33h10l19 55H64L45 33Z" fill="#7ce35b"/><path d="M25 66c13-10 26-15 39-17l-2 5c-12 2-24 7-35 17z" fill="#c86d44"/></svg></span><span><strong>AGRYDEV</strong><small>Operations workspace</small></span></div>;}
function Notice({error,message}){return <>{error&&<p className="error" role="alert">{error}</p>}{message&&<p className="message" role="status">{message}</p>}</>;}
function Action({children,...props}){return <button className="primary" {...props}>{children}</button>;}
function SignInForm({busy,onSignIn}){
 const [email,setEmail]=useState(''),[password,setPassword]=useState('');
 return <form onSubmit={e=>{e.preventDefault();const value=password;setPassword('');void onSignIn(email.trim(),value);}}>
   <label>Email address<input type="email" autoComplete="username" autoCapitalize="none" spellCheck="false" required value={email} onChange={e=>setEmail(e.target.value)} maxLength={254}/></label>
   <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} maxLength={1024}/></label>
   <Action type="submit" disabled={busy}>{busy?'Checking sign-in…':'Sign in'} <ArrowRight size={17} aria-hidden="true"/></Action>
 </form>;
}
function VerifyForm({busy,onVerify}){
 const [code,setCode]=useState('');
 return <form onSubmit={e=>{e.preventDefault();const value=code;setCode('');void onVerify(value);}}>
   <label>Authenticator code<input type="text" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label>
   <Action type="submit" disabled={busy}>{busy?'Verifying…':'Verify code'} <Check size={18} aria-hidden="true"/></Action>
 </form>;
}
function SubmissionDetail({reference,onClose,onLock,client}){
 const dialog=useRef(null);
 const [record,setRecord]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(true);
 useEffect(()=>{
   dialog.current?.showModal();
   return ()=>{if(dialog.current?.open)dialog.current.close();};
 },[]);
 useEffect(()=>{
   const stop=new AbortController();
   setBusy(true);
   void client.rpc('agry_owner_inbox_detail',{p_reference:reference}).abortSignal(stop.signal).then(({data,error:e})=>{
     if(stop.signal.aborted)return;
     setBusy(false);
     if(authError(e)){onLock('Your access changed. Sign in to continue.');return;}
     if(e){setError('Could not load the submission. Close this panel and try again.');return;}
     if(!data?.[0]){setError('This submission is no longer available.');return;}
     setRecord(data[0]);
   }).catch(()=>{if(!stop.signal.aborted){setBusy(false);setError('Could not load the submission. Close this panel and try again.');}});
   return ()=>stop.abort();
 },[reference,onLock,client]);
 return <dialog ref={dialog} onCancel={onClose} aria-labelledby="submission-heading"><div className="dialog-head"><div><span className="eyebrow">Read-only record</span><h2 id="submission-heading">{reference}</h2></div><button type="button" className="square" onClick={onClose} aria-label="Close submission"><X size={20} aria-hidden="true"/></button></div>
 <div className="dialog-body">
   {busy&&<p role="status">Loading submission…</p>}{error&&<p className="error" role="alert">{error}</p>}
   {record&&<><p className="record-meta">{types[record.kind]||'Submission'} · {formatTime(record.received_at)}<br/>Privacy notice: {record.privacy_notice_version}</p><dl>{Object.entries(fields).filter(([k])=>Object.hasOwn(record.fields||{},k)&&record.fields[k]!=='').map(([k,label])=><div key={k}><dt>{label}</dt><dd>{Array.isArray(record.fields[k])?record.fields[k].filter(v=>typeof v==='string').join(', '):(typeof record.fields[k]==='string'?record.fields[k]:null)}</dd></div>)}</dl></>}
 </div></dialog>;
}
function authError(e){return Boolean(e&&(e.code==='42501'||e.code==='PGRST301'||e.code==='PGRST302'||e.status===401||e.status===403));}
function InboxView({onLock,client}){
 const [kind,setKind]=useState(''),[cursors,setCursors]=useState([null]),[rows,setRows]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState(''),[view,setView]=useState(null),[refresh,setRefresh]=useState(0);
 const cursor=cursors[cursors.length-1];
 const trigger=useRef(null);
 useEffect(()=>{
   const stop=new AbortController();
   setBusy(true);setRows([]);setError('');
   void client.rpc('agry_owner_inbox_page',{p_limit:pageSize+1,p_kind:kind||null,
     p_before_received_at:cursor?.received_at||null,p_before_reference:cursor?.reference||null
   }).abortSignal(stop.signal).then(({data,error:e})=>{
     if(stop.signal.aborted)return;
     setBusy(false);
     if(authError(e)){onLock('Your access changed. Sign in to continue.');return;}
     if(e){setError('Could not load the inbox. Try refreshing, or sign in again.');return;}
     setRows(Array.isArray(data)?data:[]);
   }).catch(()=>{if(!stop.signal.aborted){setBusy(false);setError('Could not load the inbox. Check your connection and retry.');}});
   return ()=>stop.abort();
 },[kind,cursor,refresh,onLock,client]);
 const close=()=>{setView(null);requestAnimationFrame(()=>trigger.current?.focus());};
 return <>
       <section className="card" aria-labelledby="received-title"><div className="card-head"><div><h2 id="received-title">Incoming submissions</h2><p>Newest first · South Africa Standard Time</p></div><div className="tools">
         <label><span className="sr-only">Submission type</span><select value={kind} onChange={e=>{setRows([]);setBusy(true);setError('');setCursors([null]);setKind(e.target.value);}}><option value="">All form types</option>{Object.entries(types).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
         <button className="secondary" onClick={()=>{setRows([]);setBusy(true);setRefresh(x=>x+1);}} disabled={busy}><RefreshCw size={16} aria-hidden="true"/> Refresh</button>
       </div></div>
       {error&&<p className="error card-note" role="alert">{error}</p>}
       {busy?<p className="card-note" role="status">Loading submissions…</p>:!error&&(rows.length?
       <ul className="list">{rows.slice(0,pageSize).map(r=><li key={r.reference}><div><b>{r.reference}</b><span>{formatTime(r.received_at)}</span></div><span className="tag">{types[r.kind]||'Submission'}</span><button className="read" onClick={e=>{trigger.current=e.currentTarget;setView(r.reference);}} aria-label={'View '+r.reference}>View <ArrowRight size={16} aria-hidden="true"/></button></li>)}</ul>
       :<p className="card-note" role="status">No submissions found for this filter.</p>)}
       <div className="pager"><button className="secondary" disabled={busy||cursors.length===1} onClick={()=>{setRows([]);setBusy(true);setCursors(xs=>xs.slice(0,-1));}}><ArrowLeft size={15} aria-hidden="true"/> Previous</button><span aria-live="polite">Page {cursors.length}</span><button className="secondary" disabled={busy||rows.length<=pageSize} onClick={()=>{const next=rows[pageSize-1];setRows([]);setBusy(true);setCursors(xs=>[...xs,next]);}}>Next <ArrowRight size={15} aria-hidden="true"/></button></div>
       </section>
   {view&&<SubmissionDetail reference={view} onClose={close} onLock={onLock} client={client}/>}
 </>;
}
function OwnerSite({onSignOut}){
 const iframe=useRef(null);
 const [current,setCurrent]=useState(null);
 const requested=new URLSearchParams(window.location.search);
 const selection=siteLocation({kind:requested.get('kind')||'section',page:requested.get('page')||'home',slug:requested.get('slug')});
 const viewing=selection??{kind:'section',page:'home'};
 const publicUrl=canonicalFor(viewing.kind==='section'?viewing.page:viewing.kind+':'+viewing.slug);
 useEffect(()=>{
  function receive(e){
   const data=e.data;
   if(e.source!==iframe.current?.contentWindow||e.origin!==publicOrigin||
      data?.type!=='agrydev.site-location.v1')return;
   setCurrent(siteLocation(data.location));
  }
  window.addEventListener('message',receive);
  return ()=>window.removeEventListener('message',receive);
 },[]);
 const destination=new URLSearchParams();
 if(current?.kind==='section')destination.set('edit',current.page);
 else if(current){destination.set('edit_kind',current.kind);destination.set('edit_slug',current.slug);}
 return <div className="owner-site-shell">
   <nav className="owner-site-bar" aria-label="Admin toolbar">
     <strong>AGRYDEV <span>· Admin</span></strong>
     <div><a href="/dashboard/">Dashboard</a>{current&&<a href={'/dashboard/?'+destination}>Edit this page</a>}<button type="button" onClick={onSignOut}>Sign out</button></div>
   </nav>
   <iframe ref={iframe} title="AGRYDEV public website" src={publicUrl} referrerPolicy="no-referrer"
     onLoad={()=>iframe.current?.contentWindow?.postMessage({type:'agrydev.site-location.request.v1'},publicOrigin)}
     sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"/>
   <noscript><a href={publicSite}>Open the AGRYDEV website</a></noscript>
 </div>;
}
function Workspace({role,onLock,onSignOut,client,getMediaAccessToken}){
 const owner=role==='owner';
 const navigation=owner?ownerNav:staffNav;
 const siteHref=edgeEnabled?'/site/':publicSite;
 const params=new URLSearchParams(location.search);
 const requested=params.get('edit');
 const initialEdit=isEditionPage(requested)?requested:'home';
 const editCms=['page','post'].includes(params.get('edit_kind'))&&isCmsSlug(params.get('edit_slug'));
 const [page,setPage]=useState(()=>owner?(isEditionPage(requested)||editCms?'pages':'overview'):'library');
 const heading=useRef(null);
 const current=navigation.find(x=>x.key===page)??navigation[0];
 const switchTo=next=>{
  setPage(next);
  requestAnimationFrame(()=>{window.scrollTo({top:0,left:0,behavior:'instant'});heading.current?.focus({preventScroll:true});});
 };
 useEffect(()=>{heading.current?.focus({preventScroll:true});},[]);
 async function invite(email,role){
   if(client===cookieClient){
     const reply=await ownerRequest('team-invite',{email,role});
     if(!reply.ok)throw Error('Invitation unavailable');
     return reply.data.data;
   }
   const result=await client.functions.invoke('agry-team-invite',{body:{email,role}});
   if(result.error)throw result.error;
   return result.data;
 }
 return <div className="shell field-office">
   <a className="skip" href="#content">Skip to workspace content</a>
   <aside className="side"><Brand/>
    <div className="sidenav"><nav aria-label="Workspace navigation">
     {navigation.map(({key,title,icon:Icon},i)=><React.Fragment key={key}>
      {i===0&&<span className="side-label">Workspace</span>}
      {i===6&&<span className="side-label operations-label">Operations</span>}
      <button type="button" aria-current={page===key?'page':undefined} onClick={()=>switchTo(key)}>
       <Icon size={18} aria-hidden="true"/><span>{title}</span>{page===key&&<i aria-hidden="true"/>}
      </button>
     </React.Fragment>)}
    </nav></div>
    <div className="side-footer"><p className="side-status"><span/> {role[0].toUpperCase()+role.slice(1)} workspace</p>{owner&&<a href={siteHref}>Back to the AGRYDEV website</a>}</div>
   </aside>
   <div className="workspace">
    <header className="topbar"><span className="breadcrumb"><span>Workspace</span><ChevronRight size={14} aria-hidden="true"/><b>{current.title}</b></span>
     <div className="top-actions"><span className="verified"><ShieldCheck size={17} aria-hidden="true"/> Two-step verified</span><button className="secondary" type="button" onClick={onSignOut}><LogOut size={17} aria-hidden="true"/> Sign out</button></div></header>
    <main id="content" tabIndex="-1" className="content">
     <div className="workspace-heading"><p className="eyebrow"><span/> FIELD OFFICE / {role.toUpperCase()}</p><h1 ref={heading} tabIndex="-1">{current.title}</h1>{owner&&<p className="intro">{page==='team'?'Manage team access to the workspace.':page==='media'&&mediaEnabled?'Maintain private, unpublished assets.':subtitles[page]}</p>}</div>
     {!owner?<CmsLibrary client={client} role={role} onLock={onLock}/>
       :page==='team'?<TeamPage client={client} invite={invite} onLock={onLock}/>
       :page==='overview'?<Overview client={client} onLock={onLock} onNavigate={switchTo} isAuthError={authError} Detail={props=><SubmissionDetail {...props} client={client}/>} formatTime={formatTime} types={types}/>
       :page==='inbox'?<InboxView onLock={onLock} client={client}/>
       :page==='pages'&&import.meta.env.VITE_AGRY_OWNER_CONTENT_ENABLE==='1'?
        (import.meta.env.VITE_AGRY_OWNER_LAYOUT_ENABLE==='1'?
          <PageEditing openLiveEditor={isEditionPage(requested)} initialPage={initialEdit} initialCms={editCms?{kind:params.get('edit_kind'),slug:params.get('edit_slug')}:null}
           client={client} onLock={onLock} allowPublish={import.meta.env.VITE_AGRY_OWNER_CMS_ENABLE==='1'} allowPrepare={client===cookieClient&&import.meta.env.VITE_AGRY_OWNER_CONTENT_RELEASE_ENABLE==='1'}/>:
          <ContentEditor initialPage={initialEdit} client={client} onLock={onLock} allowPrepare={client===cookieClient&&import.meta.env.VITE_AGRY_OWNER_CONTENT_RELEASE_ENABLE==='1'}/>)
       :page==='settings'?<SiteSettings client={client}/>:page==='media'&&mediaEnabled?<OwnerMedia onLock={onLock} getAccessToken={getMediaAccessToken} directClient={sdkAttach&&client!==cookieClient?client:null}/>
       :<PlanningPage view={page} onNavigate={switchTo}/>}
    </main>
    <footer><span>AGRYDEV · Operations workspace</span>{owner&&<a href={siteHref}>Back to the AGRYDEV website</a>}</footer>
   </div>
 </div>;
}
function App(){
 const invitation=useRef(incomingInvitation);
 const [phase,setPhase]=useState(invitation.current?'invitation':edgeEnabled?'bootstrap':'login'),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[factor,setFactor]=useState(null);
 const [role,setRole]=useState(null);
 useEffect(()=>{incomingInvitation=null;},[]);
 // Preserve the existing separate route semantics for the legacy build.
 useEffect(()=>{
   if(edgeEnabled||!/^(?:\/login|\/dashboard)\/?$/.test(window.location.pathname))return;
   const route=phase==='inbox'?'/dashboard/':'/login/';
   if(window.location.pathname!==route)window.history.replaceState(null,'',route);
 },[phase]);
 const sdkHeld=useRef(false),activeUser=useRef(null),tabProof=useRef(null);
 const [proofClient,setProofClient]=useState(null);
 const [edgeWorkspace,setEdgeWorkspace]=useState(cookieSession);
 const working=useRef(false);working.current=busy;
 const restoreVersion=useRef(0),epoch=useRef(0),expiry=useRef(0),last=useRef(Date.now()),locked=useRef(false),heading=useRef(null);
 const lock=React.useCallback((why='')=>{
   epoch.current++;locked.current=true;expiry.current=0;invitation.current=null;setRole(null);setFactor(null);setPhase('login');setBusy(true);setError('');setMessage(why);
   if(sdkAttach){
     const endSession=async()=>{
       const legacyProof=tabProof.current;
       const hadSdk=sdkHeld.current;
       const signoutId='signed-out:'+crypto.randomUUID();
       setSessionMode(signoutId);
       activeUser.current=null;sdkHeld.current=false;tabProof.current=null;setProofClient(null);setEdgeWorkspace(false);
       await clearReloadProof();
       const [provider,edge]=await Promise.allSettled([
         legacyProof&&!hadSdk?
           fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:key,authorization:'Bearer '+legacyProof.token},
             credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)})
             .then(r=>({error:!r.ok})):
           sdkClient.auth.signOut({scope:'local'}),
         ownerRequest('signout',{}, {keepalive:true,signal:AbortSignal.timeout(6000)})
       ]);
       if(sessionMode()===signoutId || !sessionMode())await sessionStore.clear();
       if(provider.status==='rejected'||provider.value.error||
          (!hadSdk&&!legacyProof&&(edge.status!=='fulfilled'||!edge.value.data?.revoked))){
         setMessage('Signed out on this browser. Server sign-out could not be confirmed.');
       }
     };
     void changeAccount(endSession).catch(()=>setMessage('Could not finish signing out. Check your connection and try again.'))
       .finally(()=>{directRoute('/login/');locked.current=false;setBusy(false);});
     return;
   }
   if(cookieSession){
     void ownerRequest('signout',{}, {keepalive:true})
       .then(result=>{
         if(result.data?.phase==='login'&&result.ok)directRoute('/login/');
         else if(result.data?.phase==='login'){
           window.history.replaceState(null,'','/login/');
           setMessage('Signed out here, but server revocation could not be confirmed.');
         }
         else setMessage('Could not verify sign-out. Try again or close this device’s browser session.');
       })
       .catch(()=>{
         window.history.replaceState(null,'','/login/');
         setMessage('Signed out of this view. Could not reach the server to clear the browser session.');
       })
       .finally(()=>{locked.current=false;setBusy(false);});
     return;
   }
   // A fresh SDK instance is required even when revocation cannot reach Supabase.
   // This instance stores no session in local/session storage.
   void Promise.race([sdkClient?.auth.signOut({scope:'local'}),new Promise(r=>setTimeout(()=>r({timedOut:true}),1400))])
     .then(result=>{if(result?.timedOut||result?.error)window.location.replace(window.location.pathname);})
     .catch(()=>{window.location.replace(window.location.pathname);})
     .finally(()=>{locked.current=false;setBusy(false);});
 },[]);
 useEffect(()=>{
   if(phase!=='login')heading.current?.focus();
   if(phase==='login'||phase==='bootstrap')return;
   const activity=()=>{last.current=Date.now();};
   const timer=setInterval(()=>{
     if(!(sdkAttach&&sdkHeld.current)&&(Date.now()-last.current>=idleMs|| (expiry.current>0&&Date.now()>=expiry.current))){
       clearInterval(timer);lock('Your workspace locked. Sign in to continue.');
     }
   },5000);
   const hide=e=>{if(e.persisted)document.body.classList.add('workspace-parked');};
   const show=e=>{if(e.persisted)window.location.replace(window.location.pathname);};
   window.addEventListener('pointerdown',activity);window.addEventListener('keydown',activity);
   window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show);
   return ()=>{clearInterval(timer);window.removeEventListener('pointerdown',activity);window.removeEventListener('keydown',activity);
    window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',show);};
 },[phase,lock]);

 const restore=React.useCallback(async (signal,background=false)=>{
   const generation=epoch.current,version=++restoreVersion.current;
   const current=()=>!signal?.aborted&&generation===epoch.current&&version===restoreVersion.current&&!locked.current;
   const siteRequested=['/site','/site/','/site/index.html'].includes(window.location.pathname);
   function openWorkspace(memberRole){
     const site=siteRequested&&memberRole==='owner';
     setRole(memberRole);
     if(!directRoute(site?'/site/':'/dashboard/'))setPhase(site?'website':'inbox');
   }
   if(!edgeEnabled||!enabled||invitation.current)return;
   if(!current())return;
   if(!background){setPhase('bootstrap');setError('');setMessage('');}
   const showLogin=()=>{
     sdkHeld.current=false;activeUser.current=null;setRole(null);setFactor(null);
     if(siteRequested){window.location.replace(publicSite);return;}
     directRoute('/login/');setPhase('login');
   };
   if(sdkAttach){
     try{
       if(sessionMode()?.startsWith('signed-out:')){showLogin();return;}
       const {data,error}=await sdkClient.auth.getSession();
       if(!current())return;
       if(error){
         if(sessionDenied(error)){lock('Your saved session ended. Sign in to continue.');return;}
         throw error;
       }
       if(data.session){
         const session=data.session;
         if(activeUser.current&&activeUser.current!==session.user.id)setRole(null);
         sdkHeld.current=true;activeUser.current=session.user.id;
         setSessionMode('current');
         const level=await sdkClient.auth.mfa.getAuthenticatorAssuranceLevel();
         if(!current())return;
         if(level.error){
           if(sessionDenied(level.error)){lock('Your saved session ended. Sign in to continue.');return;}
           throw level.error;
         }
         if(level.data?.currentLevel==='aal1'){
           setRole(null);directRoute('/login/');await beginMfa(current);return;
         }
         const access=await sdkClient.rpc('agry_workspace_role')
           .abortSignal(AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(12000)]));
         if(!current())return;
         if(access.error){
           if(authError(access.error)||[401,403].includes(access.status))lock('Your workspace access changed. Sign in to continue.');
           else throw access.error;
           return;
         }
         if(!validRole(access.data)){lock('This account does not have access to the workspace.');return;}
         expiry.current=0;tabProof.current=null;setProofClient(null);setEdgeWorkspace(false);setError('');
         openWorkspace(access.data);return;
       }
       if(sessionMode()){showLogin();return;}
       // A browser still running the previous release may only have its short
       // cookie or same-tab proof. Honor its remaining lifetime once.
     }catch{
       if(current()){setPhase('bootstrap');setError('Could not check your saved session. Check your connection and try again.');}
       return;
     }
   }
   try{
     const edgeSignal=sdkAttach?AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(11000)]):signal;
     const reply=await ownerRequest('session',{}, {signal:edgeSignal});
     if(!current())return;
     if(reply.status===401&&!sdkAttach){if(!directRoute('/login/'))setPhase('login');return;}
     if(!reply.ok||!(sdkAttach?['inbox']:['start','challenge','inbox']).includes(reply.data.phase))throw Error();
     if(reply.data.phase==='inbox'){
       if(!validRole(reply.data.role)||!Number.isInteger(reply.data.expires)||reply.data.expires*1000<=Date.now())throw Error();
       expiry.current=reply.data.expires*1000;last.current=Date.now();
       setEdgeWorkspace(true);
       openWorkspace(reply.data.role);return;
     }
     if(!directRoute('/login/'))setPhase(reply.data.phase);
   }catch{
     if(current()){
       if(sdkAttach){
         setEdgeWorkspace(false);
         let proof;
         try{
           proof=await loadReloadProof();
           if(!current())return;
           if(proof){
             const restored=createClient(url,key,{accessToken:async()=>proof.token,global:{
               fetch:(resource,options)=>fetch(resource,{...options,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})
             }});
             const allowed=await restored.rpc('agry_workspace_role')
               .abortSignal(AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(11000)]));
             if(!current())return;
             if(!allowed.error&&validRole(allowed.data)&&proof.expires>Date.now()){
               tabProof.current=proof;setProofClient(restored);expiry.current=proof.expires;last.current=Date.now();
               openWorkspace(allowed.data);return;
             }
             if(authError(allowed.error)||(!allowed.error&&!validRole(allowed.data))||proof.expires<=Date.now())await clearReloadProof();
             else {
               setError('Could not check your workspace session. Try again.');
               return;
             }
           }
         }catch{
           if(current()&&proof?.expires>Date.now()){
             setError('Could not check your workspace session. Try again.');return;
           }
         }
         if(!current())return;
         if(siteRequested){
           window.location.replace(publicSite);return;
         }
         directRoute('/login/');setPhase('login');
       }
       else setError('Could not check your workspace session. Try again.');
     }
   }
 },[]);
 useEffect(()=>{
   if(!edgeEnabled||!enabled)return;
   const ctrl=new AbortController();
   void restore(ctrl.signal);
   return ()=>ctrl.abort();
 },[restore]);
 // Provider auth events also arrive from other tabs. Defer work outside the
 // SDK callback so refreshing a token cannot block another auth operation.
 useEffect(()=>{
   if(!sdkAttach||!sdkClient)return;
   const controller=new AbortController();
   let queued;
   const privateView=phase==='inbox'||phase==='website';
   const invalidate=()=>{
     if(locked.current||invitation.current)return;
     epoch.current++;sdkHeld.current=false;activeUser.current=null;tabProof.current=null;
     setProofClient(null);setEdgeWorkspace(false);setRole(null);setFactor(null);setBusy(false);
     setError('');setMessage('');directRoute('/login/');setPhase('login');
   };
   const recheck=()=>{
     if(working.current||locked.current||invitation.current||phase==='bootstrap')return;
     if(!privateView&&sessionMode()!=='current')return;
     if(privateView&&!sdkHeld.current)return;
     clearTimeout(queued);
     queued=setTimeout(()=>void restore(controller.signal,true),0);
   };
   const subscription=sdkClient.auth.onAuthStateChange((event,session)=>{
     if(event==='SIGNED_OUT'&&sdkHeld.current){invalidate();return;}
     if(event==='MFA_CHALLENGE_VERIFIED'||event==='TOKEN_REFRESHED'||(event==='SIGNED_IN'&&session?.user.id!==activeUser.current))recheck();
   }).data.subscription;
   const visible=()=>{if(document.visibilityState==='visible')recheck();};
   const otherTab=event=>{if(event.key===sessionModeKey&&event.newValue?.startsWith('signed-out:'))invalidate();};
   window.addEventListener('storage',otherTab);
   document.addEventListener('visibilitychange',visible);
   return ()=>{controller.abort();clearTimeout(queued);subscription.unsubscribe();
     window.removeEventListener('storage',otherTab);document.removeEventListener('visibilitychange',visible);};
 },[phase,restore]);
 const remember=s=>{if(s?.expires_at)expiry.current=s.expires_at*1000;last.current=Date.now();};
 async function step(fn,failure,{endSession=false}={}){
   if(busy||locked.current)return;
   const current=++epoch.current;
   const valid=()=>epoch.current===current;
   setBusy(true);setError('');setMessage('');
   try{await fn(valid);}catch{
     if(valid()){if(endSession)lock(failure);else setError(failure);}
   }finally{if(valid())setBusy(false);}
 }
 async function beginMfa(valid){
   const access=await sdkClient.rpc('agry_may_enroll_workspace_mfa');
   if(!valid())return;
   if(access.error&&!authError(access.error)&&![401,403].includes(access.status))throw access.error;
   if(access.error||access.data!==true){lock('This account does not have access to the workspace.');return;}
   const factors=await sdkClient.auth.mfa.listFactors();
   if(!valid())return;if(factors.error)throw Error();
   const verified=factors.data.totp.find(f=>f.status==='verified');
   if(verified){setFactor({id:verified.id});setPhase('challenge');}
   else setPhase('start');
 }
 function signIn(email,password){
   return step(valid=>changeAccount(async()=>{
     if(!valid())return;
     if(cookieSession){
       const reply=await ownerRequest('login',{email,password});
       if(!valid())return;
       if(!reply.ok||!['start','challenge'].includes(reply.data.phase))throw Error();
       last.current=Date.now();setPhase(reply.data.phase);return;
     }
     const {data,error:e}=await sdkClient.auth.signInWithPassword({email,password});
     if(!valid())return;if(e||!data.session)throw Error();
     sdkHeld.current=true;activeUser.current=data.session.user.id;if(sdkAttach)setSessionMode('current');remember(data.session);
     try{await beginMfa(valid);}catch(problem){
       if(!sdkAttach)throw problem;
       if(valid()){setPhase('bootstrap');setError('Could not check your saved session. Check your connection and try again.');}
     }
   }),'Could not open the workspace. Check your sign-in details and connection, then try again.');
 }
 function acceptInvitation(input){
   return step(valid=>changeAccount(async()=>{
     if(!valid())return;
     const flow=invitation.current;
     if(!flow?.ticket||!sdkClient)return;
     if(sdkAttach&&!flow.prepared){
       // A recipient may open their link in a browser previously used by the owner.
       await clearReloadProof();
       await sdkClient.auth.signOut({scope:'local'});
       const signedOut=await ownerRequest('signout',{}, {signal:AbortSignal.timeout(10000)});
       if(!valid())return;
       if(signedOut.data?.phase!=='login'&&signedOut.status!==404)throw Error();
       flow.prepared=true;
     }
     try{
       await completeInvitation(flow,sdkClient,input,valid,session=>{
         sdkHeld.current=true;activeUser.current=session.user.id;if(sdkAttach)setSessionMode('current');
         remember(session);
       });
     }catch(problem){
       if(valid()&&problem instanceof InvitationProblem){setError(problem.message);return;}
       throw problem;
     }
     if(!valid()||flow.stage!=='mfa')return;
     await beginMfa(valid);
     if(valid())invitation.current=null;
   }),'Could not complete setup. Check your connection and continue in this tab.');
 }
 function enroll(){
   return step(async valid=>{
     if(cookieSession){
       const reply=await ownerRequest('enroll');
       if(!valid())return;
       if(reply.status===401){lock('Your sign-in expired. Sign in to continue.');return;}
       if(!reply.ok||reply.data.phase!=='enroll'||!reply.data.secret)throw Error();
       setFactor({secret:reply.data.secret,qr:dataQr(reply.data.qr)});
       setPhase('enroll');return;
     }
     const {data,error:e}=await sdkClient.auth.mfa.enroll({factorType:'totp',issuer:'AGRYDEV',friendlyName:'AGRYDEV '+new Date().toISOString().slice(0,19)});
     if(!valid())return;if(e||!data?.id||!data.totp?.secret)throw Error();
     setFactor({id:data.id,secret:data.totp.secret,qr:dataQr(data.totp.qr_code)});
     setPhase('enroll');
   },'Could not create an authenticator setup. If this repeats, ask a trusted project administrator to review pending enrolments.');
 }
 function verify(code){
   if(!/^[0-9]{6}$/.test(code)||(!cookieSession&&!factor?.id))return;
   return step(async valid=>{
     if(cookieSession){
       const reply=await ownerRequest('verify',{code});
       if(!valid())return;
       if(reply.status===401){lock('Your sign-in expired. Sign in to continue.');return;}
       if(!reply.ok||reply.data.phase!=='inbox'||!validRole(reply.data.role)||!Number.isInteger(reply.data.expires)||
          reply.data.expires*1000<=Date.now())throw Error();
       expiry.current=reply.data.expires*1000;last.current=Date.now();
       setRole(reply.data.role);setFactor(null);if(!directRoute('/dashboard/'))setPhase('inbox');return;
     }
     const {error:e}=await sdkClient.auth.mfa.challengeAndVerify({factorId:factor.id,code});
     if(!valid())return;if(e)throw Error();
     const [level,session]=await Promise.all([sdkClient.auth.mfa.getAuthenticatorAssuranceLevel(),sdkClient.auth.getSession()]);
     if(!valid())return;
     if(sdkAttach&&(level.error||session.error)&&!sessionDenied(level.error||session.error)){
       setPhase('bootstrap');setError('Could not check your saved session. Check your connection and try again.');return;
     }
     if(level.error||level.data?.currentLevel!=='aal2'||session.error||!session.data.session){
       lock('Two-step verification could not be checked. Sign in to try again.');return;
     }
     const access=await sdkClient.rpc('agry_workspace_role');
     if(!valid())return;
     if(sdkAttach&&access.error&&!authError(access.error)&&![401,403].includes(access.status)){
       setPhase('bootstrap');setError('Could not check your saved session. Check your connection and try again.');return;
     }
     if(access.error||!validRole(access.data)){lock('Could not verify workspace access. Sign in to try again.');return;}
     let memberRole=access.data;
     if(sdkAttach){
       // The optional gateway needs only the access token. Supabase handles
       // token rotation using the persistent browser session.
       try{
         const attached=await ownerRequest('attach',{accessToken:session.data.session.access_token},
           {signal:AbortSignal.timeout(5000)});
         if(!valid())return;
         if(attached.status===401||attached.status===403){
           lock('Your workspace access changed. Sign in to continue.');return;
         }
         if(attached.ok&&validRole(attached.data.role))memberRole=attached.data.role;
       }catch{ /* Workspace RPCs can use the verified SDK session directly. */ }
       if(!valid())return;
       setEdgeWorkspace(false);directRoute('/dashboard/');
     }
     remember(session.data.session);
     setRole(memberRole);setFactor(null);setPhase('inbox');
   },'That code could not be verified. Check your authenticator and try the next code.');
 }
 const getMediaAccessToken=React.useCallback(async()=>{
   if(!sdkAttach||phase!=='inbox'||locked.current)return null;
   const proof=tabProof.current;
   if(proof?.expires>Date.now())return proof.token;
   if(!sdkHeld.current)return null;
   const generation=epoch.current;
   const {data,error}=await sdkClient.auth.getSession();
   if(error||generation!==epoch.current||locked.current)return null;
   const session=data?.session;
   return session?.expires_at*1000>Date.now()&&typeof session.access_token==='string'?session.access_token:null;
 },[phase]);
 if(!enabled)return <main className="gate"><section className="gate-card"><Brand/><h1>Workspace unavailable</h1><p>The owner workspace is not enabled.</p></section></main>;
 if(phase==='bootstrap'||(['inbox','website'].includes(phase)&&!validRole(role)))return <main className="gate"><section className="gate-card"><Brand/><h1>Checking your session</h1>
   <Notice error={error}/>{error&&<Action type="button" onClick={()=>void restore()}>Try again</Action>}</section></main>;
 if(phase==='website'&&role==='owner')return <OwnerSite onSignOut={()=>lock('You signed out of the workspace.')}/>;
 if(phase==='inbox'&&validRole(role))return <Workspace key={role} role={role} client={edgeWorkspace?cookieClient:(proofClient||sdkClient)} getMediaAccessToken={getMediaAccessToken} onLock={lock} onSignOut={()=>lock('You signed out of the workspace.')}/>;
 const options={
  login:['Workspace sign-in','Use the email address and password for your AGRYDEV account.'],
  invitation:['Join the AGRYDEV team','Set up your account to access the workspace.'],
  start:['Set up your authenticator','Add an authenticator app to secure your AGRYDEV account.'],
  enroll:['Set up your authenticator','Scan the code in your authenticator app. If you are signing in on the same phone, use the setup key instead.'],
  challenge:['Verify your sign-in','Enter the six-digit code from your AGRYDEV entry in your authenticator app.'],
 };
 return <main className="gate" aria-labelledby="gate-title"><section className="gate-card"><Brand/>
   <p className="eyebrow"><LockKeyhole size={14} aria-hidden="true"/> Private workspace</p><h1 id="gate-title" ref={heading} tabIndex={-1}>{options[phase][0]}</h1><p className="intro">{options[phase][1]}</p>
   <Notice error={error} message={message}/>
   {phase==='invitation'&&(sdkClient?<InviteForm flow={invitation.current} busy={busy} onContinue={acceptInvitation}/>:
    <p className="message">{window.location.origin!=='https://admin.agrydev.co.za'&&invitation.current?.ticket?
      <a href={'https://admin.agrydev.co.za/login/#ticket='+invitation.current.ticket} rel="noreferrer">Open your invitation on the AGRYDEV login page</a>:
      'Invitation setup requires the live AGRYDEV sign-in service. Keep the original invitation link and contact your workspace owner.'}</p>)}
   {phase==='login'&&<SignInForm busy={busy} onSignIn={signIn}/>}
   {phase==='start'&&<Action type="button" onClick={enroll} disabled={busy}>{busy?'Preparing setup…':'Set up authenticator'} <ArrowRight size={17} aria-hidden="true"/></Action>}
   {phase==='enroll'&&factor&&<div className="factor">{factor.qr&&<img src={factor.qr} alt="Authenticator QR code" width="180" height="180"/>}<details><summary>Enter the setup key manually</summary><p>Treat this key like a password. Do not send or share it.</p><code>{factor.secret}</code></details></div>}
   {(phase==='enroll'||phase==='challenge')&&<VerifyForm key={phase} busy={busy} onVerify={verify}/>}
   {phase!=='login'&&<button type="button" className="secondary gate-logout" disabled={busy} onClick={()=>lock(phase==='invitation'?'':'You signed out of the workspace.')}><LogOut size={16} aria-hidden="true"/> {phase==='invitation'?'Back to sign-in':'Sign out'}</button>}
   <footer><a href={publicSite}>Back to the AGRYDEV website</a></footer>
 </section></main>;
}
createRoot(document.getElementById('root')).render(<App/>);
