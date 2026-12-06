import React,{useEffect,useState} from 'react';
import {markdownSegments} from './cms-markdown.mjs';
import {cmsRequest} from './agry-public-cms.mjs';
import {cmsPaths,readerPath} from './seo.mjs';

function SafeBody({body}){
 return <div className="agry-cms-body">{markdownSegments(body).map((block,i)=>{
  if(block.type==='heading'){const H='h'+Math.min(6,block.level+1);return <H key={i}>{block.text}</H>;}
  if(block.type==='list'){const List=block.ordered?'ol':'ul';return <List key={i}>{block.items.map((s,n)=><li key={n}>{s}</li>)}</List>;}
  if(block.type==='code')return <pre key={i}><code>{block.text}</code></pre>;
  return <p key={i}>{block.text}</p>;
 })}</div>;
}
export default function PublicCms({route,onMetadata,localHref}){
 const link=entry=>localHref(readerPath+'?'+new URLSearchParams({[entry.kind]:entry.slug}));
 const {kind,slug}=route;
 const [view,setView]=useState({key:'',state:'loading',items:[]});
 const key=kind+':'+(slug||'*');
 useEffect(()=>{
  const ctrl=new AbortController();
  setView({key,state:'loading',items:[]});
  cmsRequest(kind,slug,{signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(6500)])})
   .then(items=>{
    if(ctrl.signal.aborted)return;
    setView({key,state:'ready',items});
    if(slug)onMetadata?.(items.length?{title:items[0].title,excerpt:items[0].excerpt}:{missing:true});
   }).catch(()=>{if(!ctrl.signal.aborted)setView({key,state:'failure',items:[]});});
  return ()=>ctrl.abort();
 },[kind,slug,key,onMetadata]);
 const ready=view.key===key&&view.state==='ready';
 const current=ready&&slug?view.items[0]:null;
 return <main id="main-content" tabIndex={-1} className="agry-cms-main flex-1">
   <header className="agry-cms-head"><p>{kind==='post'?'AGRYDEV Journal':'AGRYDEV'}</p><h1>{current?.title||(!slug?(kind==='post'?'The AGRYDEV Journal':'More from AGRYDEV'):ready?'Page not found':'Website content')}</h1>
    {current?.excerpt&&<p className="agry-cms-summary">{current.excerpt}</p>}</header>
   {view.key!==key||view.state==='loading'?<p role="status">Loading content…</p>:view.state==='failure'?
     <p role="alert">This content could not be loaded. Please try again.</p>:
     current?<SafeBody body={current.body}/>:slug?<p>This page is not published or no longer available.</p>:
     view.items.length?<div className="agry-cms-grid">{view.items.map(entry=><article key={entry.slug}><h2><a href={link(entry)}>{entry.title}</a></h2><p>{entry.excerpt}</p><a href={link(entry)} aria-label={'Read '+entry.title}>{kind==='post'?'Read article':'Open page'} →</a></article>)}</div>:
     <p>No {kind==='post'?'journal posts':'additional pages'} have been published yet.</p>}
   <nav aria-label="Content navigation"><a href={localHref('./')}>Back to Home</a>{slug&&kind==='post'&&<a href={localHref(cmsPaths.blog)}>All journal posts</a>}</nav>
 </main>;
}
