import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {nativePaths,seo,siteRoot,tags} from '../src/seo.mjs';
import {fetchBuildSettings} from "./seo-build-retry.mjs";

const key=process.env.VITE_AGRY_PUBLIC_CMS_PUBLISHABLE_KEY;
const html=await readFile('dist/index.html','utf8');
const escape=v=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rows=await Promise.all(Object.entries(nativePaths).map(async ([id,path])=>{
 const published=await fetchBuildSettings(id,key);
 const m=seo(id,published);
 const head='<meta name="agry-entry-page" content="'+id+'"/><title>'+escape(m.title)+'</title>'+
 tags(m).filter(([, , ,v])=>v).map(([element,attribute,name,v])=>
  '<'+element+' '+attribute+'="'+name+'" '+(element==='link'?'href':'content')+'="'+escape(v)+'"/>').join('');
 const document=html.replace(/<meta name="description"[^>]*\/>/,'').replace(/<title>[^<]*<\/title>/,()=>head);
 return {path,document:path?document.replace(/(src|href)="\.\/assets\//g,'$1="../assets/'):document};
}));
for(const {path,document} of rows){
 if(path)await mkdir('dist/'+path,{recursive:true});
 await writeFile('dist/'+path+'index.html',document);
}
await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
 rows.map(({path})=>'<url><loc>'+siteRoot+path+'</loc></url>').join('')+'</urlset>\n');
