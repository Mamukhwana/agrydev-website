import {legalPages} from './legal-content.mjs';
export const siteRoot='https://agrydev.co.za/';
export const settingsLabels={site:'Site defaults',home:'Home & Ecosystem',camps:'Youth Agri-Culture Camps',summit:'Agric Youth Culture Development Summit',corporate:'Corporate & ESD',pages:'More pages',blog:'Journal',terms:legalPages.terms.title,privacy:legalPages.privacy.title};
export const summaries={
 home:'Agrydev agribusiness ecosystem, youth programmes and Farmers Club.',
 camps:'Explore AGRYDEV’s Youth Agri-Culture Camps and practical agriculture learning tracks.',
 summit:'Explore the Agric Youth Culture Development Summit programme and passes.',
 corporate:'Explore AGRYDEV’s corporate partnerships and enterprise and supplier development programmes.',
 pages:'Explore additional pages from AGRYDEV.',
 blog:'Read the AGRYDEV Journal.',
};
export const nativePaths={home:'',camps:'camps/',summit:'summit/',corporate:'corporate/',terms:'terms/',privacy:'privacy/'};
export const cmsPaths={blog:'journal/',pages:'pages/'};
export const readerPath='read/';
export function canonicalFor(scope){
 if(Object.hasOwn(nativePaths,scope))return siteRoot+nativePaths[scope];
 if(Object.hasOwn(cmsPaths,scope))return siteRoot+cmsPaths[scope];
 if(/^(page|post):[a-z0-9]+(?:-[a-z0-9]+)*$/.test(scope))return siteRoot+readerPath+'?'+scope.replace(':','=');
 return '';
}
function value(input,max){return typeof input==='string'?input.trim().slice(0,max):'';}
export function safeImage(input){
 const v=value(input,600);
 if(!/^https:\/\/[A-Za-z0-9.-]+(?:\/[A-Za-z0-9_~.%/@+?&=;,:-]*)?$/.test(v))return '';
 try{return new URL(v).href;}catch{return '';}
}
export function seo(scope,config,content={}){
 const global=config?.site||{},page=scope==='site'?{}:config?.[scope]||{};
 const site=value(global.name,120)||'AGRYDEV';
 if(content.missing||scope==='read')return {title:site+' | '+(content.missing?'Page not found':'Website content'),site,noindex:true};
 if(Object.hasOwn(legalPages,scope)){
  const policy=legalPages[scope];
  return {title:policy.title+' | '+site,description:policy.description,site,url:canonicalFor(scope)};
 }
 const fallback=value(content.title,140)||(scope==='credits'?'Image Attribution':settingsLabels[scope]);
 return {
  title:value(page.title,120)||((scope==='home'||scope==='site')?value(global.title,120)||site+' | Home & Ecosystem':fallback?site+' | '+fallback:site),
  description:value(page.description,320)||value(content.excerpt,320)||value(global.description,320)||summaries[scope]||'',
  image:safeImage(page.image)||safeImage(global.image),
  site,url:canonicalFor(scope),
 };
}
export const settingsEndpoint='https://qjfjbfwuvwyholifdaon.supabase.co/rest/v1/rpc/agry_public_settings';
export async function fetchSettings(scope,key,signal){
 if(!/^sb_publishable_[A-Za-z0-9_-]{15,}$/.test(key||''))return null;
 const reply=await fetch(settingsEndpoint,{method:'POST',headers:{apikey:key,'content-type':'application/json'},
  body:JSON.stringify({p_scope:scope}),signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'});
 if(!reply.ok)throw Error('Published SEO settings unavailable');
 return reply.json();
}
export function tags(m){
 return [
  ['meta','name','robots',m.noindex?'noindex':null],
  ['meta','name','description',m.description],['link','rel','canonical',m.url],
  ['meta','property','og:type','website'],['meta','property','og:title',m.title],['meta','property','og:description',m.description],
  ['meta','property','og:site_name',m.site],['meta','property','og:url',m.url],['meta','property','og:image',m.image],
  ['meta','name','twitter:card',m.image?'summary_large_image':'summary'],['meta','name','twitter:title',m.title],
  ['meta','name','twitter:description',m.description],['meta','name','twitter:image',m.image],
 ];
}
export function applySeo(m){
 document.title=m.title;
 for(const [el,attribute,key,content] of tags(m)){
  const current=document.head.querySelector(el+'['+attribute+'="'+key+'"]');
  if(!content){current?.remove();continue;}
  const node=current||document.createElement(el);
  node.setAttribute(attribute,key);
  node.setAttribute(el==='link'?'href':'content',content);
  if(!current)document.head.append(node);
 }
}
