import {isCmsSlug,adminWebsite,isEditionPage} from './admin/current-page.mjs';

export function cmsRoute(search){
 const p=new URLSearchParams(search);
 if(p.get('pages')==='1'&&!p.has('post')&&!p.has('page'))return {kind:'page',slug:null};
 if(p.get('blog')==='1'&&!p.has('post')&&!p.has('page'))return {kind:'post',slug:null};
 for(const kind of ['page','post'])if(p.has(kind)&&p.getAll(kind).length===1&&!p.has(kind==='page'?'post':'page')&&isCmsSlug(p.get(kind)))
  return {kind,slug:p.get(kind)};
 return null;
}
export function announceEdition(locationIdentity){
 if(window.parent!==window) window.parent.postMessage({type:'agrydev.site-location.v1',location:locationIdentity},adminWebsite);
}
export function cmsRequest(kind,slug,{signal}={}){
 const params=new URLSearchParams({kind,...(slug?{slug}:{})});
 return fetch(adminWebsite+'/public-cms?'+params,{signal,credentials:'omit',cache:'no-store',mode:'cors',referrerPolicy:'no-referrer',redirect:'error'})
  .then(async r=>{if(!r.ok)throw Error('Public content unavailable');const v=await r.json();if(!Array.isArray(v?.data))throw Error();return v.data;});
}
export function sectionLookup(rows){
 return Object.fromEntries(rows.filter(x=>isEditionPage(x.page)&&typeof x.section==='string'&&typeof x.content?.heading==='string')
  .map(x=>[x.page+':'+x.section,x.content]));
}
