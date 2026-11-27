import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import App from '../App.tsx';
import {normalizeAssembly} from '../page-assembly.mjs';
import '../index.css';
import '../fonts.css';
import '../market.css';
import '../concepts.css';
import '../studio.css';
import '../studies.css';
import '../inspiration.css';
import '../fieldframe-inner.css';
import '../fieldframe-refinements.css';
import '../contact.css';

const safeCopy=(s)=>{
 if(!s||typeof s!=='object'||Array.isArray(s))return {};
 const out={};
 for(const [id,fields] of Object.entries(s)){
  if(!/^[a-z-]{1,24}$/.test(id)||!fields||typeof fields!=='object')continue;
  out[id]=Object.fromEntries(Object.entries(fields).filter(([k,v])=>['eyebrow','heading','body','linkPath','linkLabel'].includes(k)&&typeof v==='string'&&v.length<=900));
 }
 return out;
};
function Preview(){
 const [view,setView]=useState(null);
 const origin=location.origin;
 useEffect(()=>{
  const update=e=>{
   if(e.source!==window.parent||e.origin!==origin||e.data?.type!=='agry.assembly.preview')return;
   const {page,rows,copy,selectedId}=e.data;
   const valid=normalizeAssembly(page,rows);
   if(valid)setView({page,rows:valid,copy:safeCopy(copy),selectedId});
  };
  window.addEventListener('message',update);
  window.parent.postMessage({type:'agry.assembly.ready'},origin);
  return ()=>window.removeEventListener('message',update);
 },[origin]);
 useEffect(()=>{
  const selected=[...document.querySelectorAll('[data-assembly-row]')].find(el=>el.getAttribute('data-assembly-row')===view?.selectedId);
  selected?.scrollIntoView({block:'nearest'});
 },[view?.selectedId]);
 return view?<App editor={{...view,onSelect:id=>window.parent.postMessage({type:'agry.assembly.select',id},origin)}}/>:
  <p role="status">Opening the private page preview…</p>;
}
createRoot(document.getElementById('root')).render(<Preview/>);
