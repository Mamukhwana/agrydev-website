import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,BarChart3,CalendarDays,ChevronRight,ClipboardList,ExternalLink,FileText,Images,Inbox,LayoutDashboard,Link2,ListTree,Settings2} from 'lucide-react';
import photoCredits from '../credits.json';

import {publicWebsite as publicSite} from '../domains.mjs';
import {nativePaths} from '../seo.mjs';
export {publicSite};
const publicPages=[
 ['Home & Ecosystem','home'],
 ['Youth Agri-Culture Camps','camps'],
 ['Agric Youth Culture Development Summit','summit'],
 ['Corporate & ESD','corporate'],
];
const website=path=>path==='photo-credits'?publicSite+'#/photo-credits':publicSite+nativePaths[path];
export const nav=[
 {key:'overview',title:'Overview',icon:LayoutDashboard},
 {key:'pages',title:'Pages & notice',icon:FileText},
 {key:'menu',title:'Navigation menu',icon:ListTree},
 {key:'cohorts',title:'Programmes & cohorts',icon:CalendarDays},
 {key:'media',title:'Media library',icon:Images},
 {key:'redirects',title:'URLs & redirects',icon:Link2},
 {key:'inbox',title:'Submission inbox',icon:Inbox},
 {key:'analytics',title:'Analytics',icon:BarChart3},
 {key:'settings',title:'Site Settings',icon:Settings2},
];
export const subtitles={
 overview:'See recent website submissions and what’s connected in your workspace.',
 pages:'Review the website pages and see what is needed before editing here.',
 menu:'Check the public menu destinations and plan menu changes.',
 cohorts:'Plan intake and programme updates without changing the current website.',
 media:'Review the photographs bundled with this site release and their attribution.',
 redirects:'Check existing website links and plan any required redirects.',
 inbox:'Review website enquiries and registrations. This inbox is read-only.',
 settings:'Manage site defaults and SEO for individual pages and posts.',
 analytics:'View traffic and search performance for agrydev.co.za.',
};
const desk=[
 ['pages','Page and announcement editing','Editors and draft publishing are not connected.'],
 ['menu','Website navigation','The public menu still comes from the website code.'],
 ['cohorts','Programme dates','New intake dates and archive rules need approval.'],
 ['media','Upload and image library','Website photos are bundled; uploads are not enabled.'],
 ['redirects','URLs and redirects','No redirect registry is connected.'],
 ['analytics','Website analytics','Open AGRYDEV’s Google Analytics and Search Console reports.'],
];
function PublicLink({path,children}){
 return <a className="external" href={website(path)} target="_blank" rel="noopener noreferrer">{children}<ExternalLink size={15} aria-hidden="true"/></a>;
}
function Status({children,active=false}){return <span className={'connection-tag'+(active?' connected':'')}>{children}</span>;}
function Card({title,detail,children,action}){
 return <section className="card desk-card"><header className="card-head"><div><h2>{title}</h2>{detail&&<p>{detail}</p>}</div>{action}</header>{children}</section>;
}
function PublicPageList(){
 return <ul className="inventory">{publicPages.map(([label,path])=><li key={path}><div><strong>{label}</strong><code>/{nativePaths[path]}</code></div><PublicLink path={path}>Open page</PublicLink></li>)}</ul>;
}
const metricCards=[
 ['all','Form submissions',Inbox,'All public forms'],
 ['registration','Programme registrations',CalendarDays,'Programmes and Farmers Club'],
 ['contact','Contact enquiries',FileText,'General website enquiries'],
 ['partnership','Partnership enquiries',ListTree,'Corporate and ESD'],
];
const localDate=new Intl.DateTimeFormat('en-ZA',{day:'numeric',month:'short',timeZone:'Africa/Johannesburg'});
const chartDate=d=>localDate.format(new Date(d+'T12:00:00Z'));
function Activity({metrics,status,onRetry}){
 if(status==='loading')return <p className="card-note" role="status">Loading form activity…</p>;
 if(status==='error'||!metrics)return <div className="card-note"><p role="status">Form totals are unavailable right now.</p><button type="button" className="secondary" onClick={onRetry}>Try again</button></div>;
 const w=620,h=161,left=36,right=605,top=16,bottom=134,series=metrics.series;
 const ceiling=Math.max(4,Math.ceil(Math.max(...series.map(d=>d.total))/4)*4);
 const pts=series.map((d,i)=>[left+(right-left)*i/(series.length-1),bottom-(bottom-top)*d.total/ceiling]);
 const path=pts.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ');
 return <figure className="activity-figure">
  <svg className="activity-chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${metrics.totals.all} real submissions in the selected period`}>
    <defs><linearGradient id="agry-form-fill" x1="0%" x2="0%" y1="0%" y2="100%"><stop offset="0%" className="chart-fill-top"/><stop offset="100%" className="chart-fill-bottom"/></linearGradient></defs>
    {[0,1,2,3,4].map(i=>{const y=bottom-(bottom-top)*i/4;return <g key={i}><line className="chart-grid" x1={left} x2={right} y1={y} y2={y}/><text className="chart-axis" x={left-7} y={y+4} textAnchor="end">{ceiling*i/4}</text></g>;})}
    {metrics.totals.all>0&&<path fill="url(#agry-form-fill)" d={path+` L${right} ${bottom} L${left} ${bottom} Z`}/>}
    <path d={path} className="chart-line"/>
    {[0,1,2,3,4].map(i=>{const at=Math.round(i*(series.length-1)/4);return <text key={i} className="chart-axis" x={pts[at][0]} y={153} textAnchor={i===0?'start':i===4?'end':'middle'}>{chartDate(series[at].date)}</text>;})}
  </svg>
  <figcaption className="activity-caption"><span className="activity-legend">Confirmed submissions</span><span>{metrics.totals.all===0?'No real submissions in this period':'Test records excluded'} · SAST</span></figcaption>
 </figure>;
}
function validMetrics(value,days){
 if(value?.scope!=='real-submissions-only'||value.days!==days||!Array.isArray(value.series)||value.series.length!==days)return false;
 return metricCards.every(([key])=>Number.isSafeInteger(value.totals?.[key])&&value.totals[key]>=0)&&
  value.series.every(row=>/^\d{4}-\d{2}-\d{2}$/.test(row?.date||'')&&Number.isSafeInteger(row.total)&&row.total>=0);
}

export function Overview({client,onLock,onNavigate,isAuthError,Detail,formatTime,types}){
 const [rows,setRows]=useState([]),[status,setStatus]=useState('loading'),[fetchIndex,setFetchIndex]=useState(0),[reference,setReference]=useState(null);
 const [days,setDays]=useState(30),[metrics,setMetrics]=useState(null),[metricStatus,setMetricStatus]=useState('loading'),[metricRetry,setMetricRetry]=useState(0);
 const buttonRef=useRef(null);
 useEffect(()=>{
  const ctl=new AbortController();
  setMetrics(null);setMetricStatus('loading');
  void client.rpc('agry_owner_overview_metrics',{p_days:days}).abortSignal(ctl.signal).then(({data,error})=>{
   if(ctl.signal.aborted)return;
   if(isAuthError(error)){onLock('Your access changed. Sign in to continue.');return;}
   if(error||!validMetrics(data,days)){setMetricStatus('error');return;}
   setMetrics(data);setMetricStatus('ready');
  }).catch(()=>{if(!ctl.signal.aborted)setMetricStatus('error');});
  return ()=>ctl.abort();
 },[client,days,metricRetry,onLock,isAuthError]);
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
  <div className="overview-toolbar"><label className="overview-range"><CalendarDays size={16} aria-hidden="true"/><span className="sr-only">Reporting period</span><select value={days} onChange={e=>setDays(Number(e.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select></label></div>
  <div className="summary-grid overview-summary" aria-label="Form totals">
   {metricCards.map(([key,label,Icon,detail])=><article key={key} className="summary-card"><div><span>{label}</span><Icon size={17} aria-hidden="true"/></div><b>{metrics?metrics.totals[key].toLocaleString('en-ZA'):'–'}</b><p>{detail}</p></article>)}
  </div>
  <div className="dashboard-grid overview-middle">
    <Card title="Form activity" detail="Confirmed submissions by day. Website traffic is not connected." action={<Status active={metricStatus==='ready'}>{metricStatus==='ready'?'Inbox data':metricStatus==='loading'?'Loading':'Unavailable'}</Status>}>
      <Activity metrics={metrics} status={metricStatus} onRetry={()=>setMetricRetry(x=>x+1)}/>
    </Card>
    <Card title="Publishing desk" detail="Website modules and their current status.">
      <ul className="worklist">{desk.map(([key,label,detail])=>{const Icon=nav.find(n=>n.key===key).icon;return <li key={key}><button type="button" onClick={()=>onNavigate(key)}><span className="work-icon"><Icon size={17} aria-hidden="true"/></span><span><b>{label}</b><small>{detail}</small></span><ChevronRight size={16} aria-hidden="true"/></button></li>;})}</ul>
    </Card>
  </div>
  <div className="overview-recent">
   <Card title="Recent submissions" detail="Latest five stored records. Test examples appear here but are not counted above."
    action={<button type="button" className="secondary" onClick={()=>onNavigate('inbox')}>Open inbox <ArrowRight size={16} aria-hidden="true"/></button>}>
    {status==='loading'&&<p className="card-note" role="status">Loading recent submissions…</p>}
    {status==='error'&&<p className="error card-note" role="alert">Could not load the latest submissions. <button type="button" className="read" onClick={()=>setFetchIndex(x=>x+1)}>Retry</button></p>}
    {status==='ready'&&!rows.length&&<p className="card-note" role="status">No submissions returned by the inbox yet.</p>}
    {rows.length>0&&<table className="overview-table"><thead><tr><th scope="col">Reference</th><th scope="col">Form</th><th scope="col" className="overview-date">Received</th><th scope="col">Action</th></tr></thead>
     <tbody>{rows.map(r=><tr key={r.reference}><td>{r.reference}</td><td><span className="tag">{types[r.kind]||'Submission'}</span></td><td className="overview-date">{formatTime(r.received_at)}</td><td><button type="button" className="read" onClick={e=>{buttonRef.current=e.currentTarget;setReference(r.reference);}} aria-label={'View '+r.reference}>View <ChevronRight size={16} aria-hidden="true"/></button></td></tr>)}</tbody></table>}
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
 if(view==='redirects')inventory=<Card title="Existing website URLs" detail="Public website pages on agrydev.co.za."><PublicPageList/></Card>;
 if(view==='analytics')return <div className="dashboard-grid">
   <Card title="Website traffic" detail="Open the AGRYDEV Website property to see visits from people who allow analytics.">
     <a className="external" href="https://analytics.google.com/analytics/web/#/a418795970p567456743/realtime/overview" target="_blank" rel="noopener noreferrer">Open Google Analytics <ExternalLink size={16} aria-hidden="true"/></a>
   </Card>
   <Card title="Search performance" detail="Use Search Console to see search clicks, impressions and indexing for agrydev.co.za.">
     <a className="external" href="https://search.google.com/search-console?resource_id=sc-domain%3Aagrydev.co.za" target="_blank" rel="noopener noreferrer">Open Search Console <ExternalLink size={16} aria-hidden="true"/></a>
   </Card>
 </div>;
 return <div className="dashboard-grid planning-grid">
   {inventory}
   <Card title={heading} detail="A release is required before this panel can manage the published site." action={<Status>Not connected</Status>}>
    <ol className="planning-steps">{nextSteps[view].map(s=><li key={s}>{s}</li>)}</ol>
    <div className="desk-foot"><button type="button" className="secondary" onClick={()=>onNavigate('overview')}><ClipboardList size={17} aria-hidden="true"/>Back to overview</button></div>
   </Card>
 </div>;
}
