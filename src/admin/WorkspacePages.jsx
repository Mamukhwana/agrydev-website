import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,BarChart3,CalendarDays,ChevronRight,ClipboardList,ExternalLink,FileText,Images,Inbox,LayoutDashboard,Link2,ListTree,RefreshCw,ShieldCheck} from 'lucide-react';
import photoCredits from '../credits.json';

export const publicSite='https://mamukhwana.github.io/agrydev-website/';
const publicPages=[
 ['Home & Ecosystem','home'],
 ['Youth Agri-Culture Camps','camps'],
 ['Agric Youth Culture Development Summit','summit'],
 ['Corporate & ESD','corporate'],
];
const website=path=>publicSite+'#/'+path;
export const nav=[
 {key:'overview',title:'Overview',icon:LayoutDashboard},
 {key:'pages',title:'Pages & notice',icon:FileText},
 {key:'menu',title:'Navigation menu',icon:ListTree},
 {key:'cohorts',title:'Programmes & cohorts',icon:CalendarDays},
 {key:'media',title:'Media library',icon:Images},
 {key:'redirects',title:'URLs & redirects',icon:Link2},
 {key:'inbox',title:'Submission inbox',icon:Inbox},
 {key:'analytics',title:'Analytics',icon:BarChart3},
];
export const subtitles={
 overview:'See recent website submissions and what’s connected in your workspace.',
 pages:'Review the website pages and see what is needed before editing here.',
 menu:'Check the public menu destinations and plan menu changes.',
 cohorts:'Plan intake and programme updates without changing the current website.',
 media:'Review the photographs bundled with this site release and their attribution.',
 redirects:'Check existing website links and plan any required redirects.',
 inbox:'Review website enquiries and registrations. This inbox is read-only.',
 analytics:'Connect verified website analytics before relying on any numbers here.',
};
const desk=[
 ['pages','Page and announcement editing','Editors and draft publishing are not connected.'],
 ['menu','Website navigation','The public menu still comes from the website code.'],
 ['cohorts','Programme dates','New intake dates and archive rules need approval.'],
 ['media','Upload and image library','Website photos are bundled; uploads are not enabled.'],
 ['redirects','URLs and redirects','No redirect registry is connected.'],
 ['analytics','Website analytics','No GA4 property is connected.'],
];
function PublicLink({path,children}){
 return <a className="external" href={website(path)} target="_blank" rel="noopener noreferrer">{children}<ExternalLink size={15} aria-hidden="true"/></a>;
}
function Status({children,active=false}){return <span className={'connection-tag'+(active?' connected':'')}>{children}</span>;}
function Card({title,detail,children,action}){
 return <section className="card desk-card"><header className="card-head"><div><h2>{title}</h2>{detail&&<p>{detail}</p>}</div>{action}</header>{children}</section>;
}
function PublicPageList(){
 return <ul className="inventory">{publicPages.map(([label,path])=><li key={path}><div><strong>{label}</strong><code>#/{path}</code></div><PublicLink path={path}>Open page</PublicLink></li>)}</ul>;
}
export function Overview({client,onLock,onNavigate,isAuthError,Detail,formatTime,types}){
 const [rows,setRows]=useState([]),[status,setStatus]=useState('loading'),[fetchIndex,setFetchIndex]=useState(0),[reference,setReference]=useState(null);
 const buttonRef=useRef(null);
 useEffect(()=>{
  const ctl=new AbortController();
  setRows([]);setStatus('loading');
  void client.rpc('agry_owner_inbox_page',{p_limit:5}).abortSignal(ctl.signal).then(({data,error})=>{
   if(ctl.signal.aborted)return;
   if(isAuthError(error)){onLock('Your access changed. Sign in to continue.');return;}
   if(error||!Array.isArray(data)){setStatus('error');return;}
   setRows(data);setStatus('ready');
  }).catch(()=>{if(!ctl.signal.aborted)setStatus('error');});
  return ()=>ctl.abort();
 },[client,fetchIndex,isAuthError,onLock]);
 const close=()=>{setReference(null);requestAnimationFrame(()=>buttonRef.current?.focus());};
 return <>
  <div className="summary-grid" aria-label="Workspace status">
    <article className="summary-card"><div><span>Secure owner access</span><ShieldCheck size={19} aria-hidden="true"/></div><b>Two-step verified</b><p>Owner session verified for this workspace.</p></article>
    <article className="summary-card"><div><span>Submission inbox</span><Inbox size={19} aria-hidden="true"/></div><b>{status==='ready'?'Connected':status==='loading'?'Checking…':'Unavailable'}</b><p>{status==='ready'?'Read-only access to the approved records.':status==='loading'?'Checking access to the protected inbox.':'The live inbox check did not complete.'}</p></article>
    <article className="summary-card"><div><span>Website analytics</span><BarChart3 size={19} aria-hidden="true"/></div><b>Not connected</b><p>No live traffic or conversion data is displayed.</p></article>
  </div>
  <div className="dashboard-grid">
    <Card title="Recent submissions" detail="Up to five newest records, not an all-time count."
     action={<button type="button" className="secondary" onClick={()=>{setStatus('loading');setFetchIndex(x=>x+1);}} disabled={status==='loading'}><RefreshCw size={16} aria-hidden="true"/>Refresh</button>}>
     {status==='loading'&&<p className="card-note" role="status">Loading recent submissions…</p>}
     {status==='error'&&<p className="error card-note" role="alert">Could not load the latest submissions. Try refreshing.</p>}
     {status==='ready'&&!rows.length&&<p className="card-note" role="status">No submissions returned by the inbox yet.</p>}
     {rows.length>0&&<ul className="list overview-list">{rows.map(r=><li key={r.reference}>
       <div><b>{r.reference}</b><span>{formatTime(r.received_at)}</span></div><span className="tag">{types[r.kind]||'Submission'}</span>
       <button type="button" className="read" onClick={e=>{buttonRef.current=e.currentTarget;setReference(r.reference);}} aria-label={'View '+r.reference}>View <ChevronRight size={16} aria-hidden="true"/></button>
     </li>)}</ul>}
     <div className="desk-foot"><button type="button" className="primary" onClick={()=>onNavigate('inbox')}>Open submission inbox <ArrowRight size={16} aria-hidden="true"/></button></div>
    </Card>
    <Card title="Publishing desk" detail="See what is connected and the next step for each area.">
      <ul className="worklist">{desk.map(([key,label,detail])=>{const Icon=nav.find(n=>n.key===key).icon;return <li key={key}><button type="button" onClick={()=>onNavigate(key)}><span className="work-icon"><Icon size={17} aria-hidden="true"/></span><span><b>{label}</b><small>{detail}</small></span><ChevronRight size={16} aria-hidden="true"/></button></li>;})}</ul>
    </Card>
  </div>
  {reference&&<Detail reference={reference} onClose={close} onLock={onLock}/>}
 </>;
}
const nextSteps={
 pages:[
  'Confirm who may draft, review and publish website changes.',
  'Connect versioned content to drafts and a preview link before turning on publishing.',
  'Keep the published site on the last approved copy until a change is released.',
 ],
 menu:[
  'Confirm the intended labels, order and destinations for the desktop and mobile menu.',
  'Connect a versioned menu editor with validation for missing or external links.',
  'Review keyboard and phone navigation before publishing a new menu.',
 ],
 cohorts:[
  'Confirm the next cohort year, application opening and closing dates, and the programme eligibility rules.',
  'Decide what to display when registration closes and where archived programmes should live.',
  'Connect approved programme records to the public notice and registration choices in one place.',
 ],
 media:[
  'Confirm image rights, credit and alternative text before allowing an upload.',
  'Connect restricted storage and enforce file-size and image-type checks.',
  'Preview replacements before publishing so a media change cannot break a page.',
 ],
 redirects:[
  'Agree the long-term domain and preferred page URLs before moving existing addresses.',
  'Record an approved replacement for each changed URL and configure redirects at the host.',
  'Verify search and bookmarked links, then check that redirects do not loop.',
 ],
 analytics:[
  'Confirm the analytics property and who should be able to see it.',
  'Agree a consent approach and what events can be collected. Never include form details in analytics.',
  'Validate page traffic and submission events before showing verified statistics in this dashboard.',
 ],
};
export function PlanningPage({view,onNavigate}){
 const heading='Next steps';
 let inventory;
 if(view==='pages')inventory=<Card title="Public pages" detail="The live site is published through its GitHub Pages build."><PublicPageList/></Card>;
 if(view==='menu')inventory=<Card title="Public primary menu" detail="These are the existing destinations, listed in menu order."><PublicPageList/></Card>;
 if(view==='cohorts')inventory=<Card title="Programme references" detail="Check the published programme wording and dates before preparing another intake."><ul className="inventory">
  <li><div><strong>Youth Agri-Culture Camps</strong><p>Programme details and existing intake information</p></div><PublicLink path="camps">Open page</PublicLink></li>
  <li><div><strong>Agric Youth Culture Development Summit</strong><p>Agenda, programme and delegate options</p></div><PublicLink path="summit">Open page</PublicLink></li>
 </ul></Card>;
 if(view==='media')inventory=<Card title="Website image attribution" detail="Credits in this website release. This is not a file manager."><ul className="inventory media-inventory">{photoCredits.map(({title,source,Artist,LicenseShortName})=><li key={source}><div><strong>{title}</strong><p>{Artist} · {LicenseShortName}</p></div><a className="external" href={source} target="_blank" rel="noopener noreferrer">Source <ExternalLink size={15} aria-hidden="true"/></a></li>)}</ul><div className="desk-foot"><PublicLink path="photo-credits">Open website attribution</PublicLink></div></Card>;
 if(view==='redirects')inventory=<Card title="Existing website URLs" detail="These use hash routes. No redirects are created by opening this screen."><PublicPageList/></Card>;
 if(view==='analytics')inventory=<Card title="Analytics is not connected" detail="No sample charts, traffic or conversion figures are shown."><p className="card-note">The submission inbox contains records received by the site. It is not a traffic or conversion measurement tool.</p><div className="desk-foot"><button type="button" className="secondary" onClick={()=>onNavigate('inbox')}>Open actual submissions <ArrowRight size={16} aria-hidden="true"/></button></div></Card>;
 return <div className="dashboard-grid planning-grid">
   {inventory}
   <Card title={heading} detail="A release is required before this panel can manage the published site." action={<Status>Not connected</Status>}>
    <ol className="planning-steps">{nextSteps[view].map(s=><li key={s}>{s}</li>)}</ol>
    <div className="desk-foot"><button type="button" className="secondary" onClick={()=>onNavigate('overview')}><ClipboardList size={17} aria-hidden="true"/>Back to overview</button></div>
   </Card>
 </div>;
}
