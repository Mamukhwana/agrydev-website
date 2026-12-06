import {isCmsSlug,configuredOwnerOrigin,ownerOrigins,isEditionPage} from './admin/current-page.mjs';

export function cmsRoute(search,entry){
 const p=new URLSearchParams(search);
 if(p.get('pages')==='1'&&!p.has('post')&&!p.has('page'))return {kind:'page',slug:null};
 if(p.get('blog')==='1'&&!p.has('post')&&!p.has('page'))return {kind:'post',slug:null};
 for(const kind of ['page','post'])if(p.has(kind)&&p.getAll(kind).length===1&&!p.has(kind==='page'?'post':'page')&&isCmsSlug(p.get(kind)))
  return {kind,slug:p.get(kind)};
 if(!p.has('page')&&!p.has('post')&&(entry==='pages'||entry==='blog'))return {kind:entry==='pages'?'page':'post',slug:null};
 return null;
}
export function announceEdition(locationIdentity, parentOrigin=window.location.ancestorOrigins?.[0]){
 if(window.parent===window)return;
 const message={type:'agrydev.site-location.v1',location:locationIdentity};
 for(const origin of ownerOrigins){
  if(!parentOrigin||parentOrigin==='null'||parentOrigin===origin)window.parent.postMessage(message,origin);
 }
}
export function cmsRequest(kind,slug,{signal,publishable=import.meta.env?.VITE_AGRY_PUBLIC_CMS_PUBLISHABLE_KEY,owner=import.meta.env?.VITE_AGRY_OWNER_ORIGIN}={}){
 if(/^sb_publishable_[A-Za-z0-9_-]{15,}$/.test(publishable||'')){
  // This key is public, pinned to AGRYDEV, and has access only to the two
  // anonymous published-content RPCs. No account cookies or session tokens.
  const sections=kind==='sections';
  const endpoint='https://qjfjbfwuvwyholifdaon.supabase.co/rest/v1/rpc/'+(sections?'agry_public_sections_read':'agry_public_cms_read');
  return fetch(endpoint,{method:'POST',headers:{apikey:publishable,'content-type':'application/json'},
   body:JSON.stringify(sections?{}:{p_kind:kind,p_slug:slug||null}),signal,
   credentials:'omit',cache:'no-store',mode:'cors',referrerPolicy:'no-referrer',redirect:'error'})
   .then(async r=>{if(!r.ok)throw Error('Public content unavailable');const v=await r.json();if(!Array.isArray(v))throw Error();return v;});
 }
 const params=new URLSearchParams({kind,...(slug?{slug}:{})});
 const ownerOrigin=configuredOwnerOrigin(owner);
 return fetch(ownerOrigin+'/public-cms?'+params,{signal,credentials:'omit',cache:'no-store',mode:'cors',referrerPolicy:'no-referrer',redirect:'error'})
  .then(async r=>{if(!r.ok)throw Error('Public content unavailable');const v=await r.json();if(!Array.isArray(v?.data))throw Error();return v.data;});
}
export function sectionLookup(rows){
 return Object.fromEntries(rows.filter(x=>isEditionPage(x.page)&&typeof x.section==='string'&&typeof x.content?.heading==='string')
  .map(x=>[x.page+':'+x.section,x.content]));
}

export async function publishedAssembly(page,{signal}={}){
 const key=import.meta.env.VITE_AGRY_PUBLIC_CMS_PUBLISHABLE_KEY;
 if(!isEditionPage(page)||!/^sb_publishable_[A-Za-z0-9_-]{15,}$/.test(key||''))return null;
 const result=await fetch('https://qjfjbfwuvwyholifdaon.supabase.co/rest/v1/rpc/agry_public_assembly_read',{
  method:'POST',headers:{apikey:key,'content-type':'application/json'},body:JSON.stringify({p_page:page}),
  signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'
 });
 return result.ok?await result.json():null;
}
