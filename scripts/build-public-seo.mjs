import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {LegalDocument} from '../src/LegalDocument.mjs';
import {legalPages} from '../src/legal-content.mjs';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {cmsRequest} from '../src/agry-public-cms.mjs';
import {isCmsSlug} from '../src/admin/current-page.mjs';
import {canonicalFor, cmsPaths, nativePaths, readerPath, seo, settingsLabels, siteRoot, tags} from '../src/seo.mjs';
import {fetchBuildSettings} from './seo-build-retry.mjs';

const key=process.env.VITE_AGRY_PUBLIC_CMS_PUBLISHABLE_KEY;
const cmsEnabled=process.env.VITE_AGRY_PUBLIC_CMS_ENABLE==='1';
const paths=cmsEnabled?{...nativePaths,...cmsPaths}:nativePaths;
const template=await readFile('dist/index.html','utf8');
const escape=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function documentFor(id,path,head,body){
 const prefix=path?'../':'./';
 const links=Object.entries(paths).map(([scope,route])=>
  `<li><a href="${prefix}${route}">${escape(settingsLabels[scope])}</a></li>`).join('');
 const navigation=`<nav aria-label="Main navigation"><ul>${links}</ul></nav>`;
 const root=`<div id="root"><main id="main-content">${body}${navigation}</main></div>`;
 return template.replace(/<meta name="description"[^>]*\/>/,'')
  .replace(/<title>[^<]*<\/title>/,()=>`<meta name="agry-entry-page" content="${id}"/>${head}`)
  .replace('<div id="root"></div>',()=>root)
  .replace(/(src|href)="\.\/assets\//g,`$1="${prefix}assets/`);
}

const documents=await Promise.all(Object.entries(paths).map(async ([scope,path])=>{
 const policy=Object.hasOwn(legalPages,scope)?legalPages[scope]:null;
 const metadata=seo(scope,policy?null:await fetchBuildSettings(scope,key));
 const head=`<title>${escape(metadata.title)}</title>`+tags(metadata)
  .filter(([, , ,value])=>value)
  .map(([element,attribute,name,value])=>`<${element} ${attribute}="${name}" ${element==='link'?'href':'content'}="${escape(value)}"/>`).join('');
 const body=policy?renderToStaticMarkup(createElement(LegalDocument,{policy})):`<h1>${escape(metadata.title)}</h1><p>${escape(metadata.description)}</p>`;
 return {path,html:documentFor(scope,path,head,body)};
}));

const urls=Object.keys(paths).map(canonicalFor);
if(cmsEnabled){
 // Each article loads its current release. A shared HTML shell must not carry a
 // homepage canonical or a noindex directive that would apply to every article.
 documents.push({path:readerPath,html:documentFor('read',readerPath,'<title>AGRYDEV | Website content</title>',
  '<h1>Website content</h1><noscript><p>Enable JavaScript to read the current published version.</p></noscript>')});
 const listings=await Promise.all(['page','post'].map(async kind=>{
  // Only request the anonymous publication index. Do not persist mutable titles,
  // excerpts or bodies in the Pages artifact when the owner unpublishes an item.
  const entries=await fetchBuildSettings(kind,key,{request:(kind,publishable,signal)=>
   cmsRequest(kind,null,{publishable,signal,owner:process.env.VITE_AGRY_OWNER_ORIGIN})});
  return entries.filter(row=>row?.kind===kind&&isCmsSlug(row.slug)).map(row=>canonicalFor(`${kind}:${row.slug}`));
 }));
 urls.push(...listings.flat());
}
for(const {path,html} of documents){
 if(path)await mkdir('dist/'+path,{recursive:true});
 await writeFile('dist/'+path+'index.html',html);
}
await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
 [...new Set(urls)].map(url=>`  <url><loc>${escape(url)}</loc></url>`).join('\n')+'\n</urlset>\n');
await writeFile('dist/robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${siteRoot}sitemap.xml\n`);
