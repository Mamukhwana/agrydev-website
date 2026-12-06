import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {legalPages} from '../src/legal-content.mjs';
import {cmsRoute} from '../src/agry-public-cms.mjs';
import {canonicalFor,seo,tags} from '../src/seo.mjs';

test('CMS indexing keeps direct archive paths and previous shared URLs working',()=>{
 assert.deepEqual(cmsRoute('', 'blog'),{kind:'post',slug:null});
 assert.deepEqual(cmsRoute('?pages=1','home'),{kind:'page',slug:null});
 assert.deepEqual(cmsRoute('?post=example','home'),{kind:'post',slug:'example'});
 assert.deepEqual(cmsRoute('?page=example','read'),{kind:'page',slug:'example'});
 assert.equal(cmsRoute('?post=example&page=other','read'),null);
 assert.equal(canonicalFor('blog'),'https://agrydev.co.za/journal/');
 assert.equal(canonicalFor('pages'),'https://agrydev.co.za/pages/');
 assert.equal(canonicalFor('post:example'),'https://agrydev.co.za/read/?post=example');
 const missing=seo('post:example',null,{missing:true});
 assert.equal(missing.url,undefined);
 assert.ok(tags(missing).some(([, ,name,value])=>name==='robots'&&value==='noindex'));
});

test('a Pages build includes only public routes and links, with a neutral reader shell',async t=>{
 const cwd=await mkdtemp(path.join(tmpdir(),'agry-public-seo-'));
 t.after(()=>rm(cwd,{recursive:true,force:true}));
 const dist=path.join(cwd,'dist');
 await mkdir(dist);
 await writeFile(path.join(dist,'index.html'),'<html><head><title>Default</title><meta name="description" content="Default"/><script src="./assets/app.js"></script></head><body><div id="root"></div></body></html>');
 const fixture=path.join(cwd,'publication-fixture.mjs');
 await writeFile(fixture,`
 globalThis.fetch=async (url,options)=>{
  const params=JSON.parse(options.body);
  if(url.endsWith('/agry_public_settings'))return Response.json({home:{title:'Home & $&',description:'From the <editor>'}});
  if(!url.endsWith('/agry_public_cms_read')||params.p_slug!==null)throw Error('Expected anonymous index only');
  return Response.json(params.p_kind==='page'?[]:[{kind:'post',slug:'news',title:'Revocable content'},
   {kind:'draft',slug:'unreleased'},{kind:'post',slug:'../invalid'}]);
 };
 `);
 const build=fileURLToPath(new URL('../scripts/build-public-seo.mjs',import.meta.url));
 execFileSync(process.execPath,['--import',fixture,build],{cwd,env:{...process.env,VITE_AGRY_PUBLIC_CMS_ENABLE:'1',VITE_AGRY_PUBLIC_CMS_PUBLISHABLE_KEY:'sb_publishable_fakepublicfixture123'}});
 const get=file=>readFile(path.join(dist,file),'utf8');
 const home=await get('index.html');
 assert.match(home,/<h1>Home &amp; \$&amp;<\/h1>/);
 assert.match(home,/<p>From the &lt;editor&gt;<\/p>/);
 assert.match(home,/<a href="\.\/camps\/">/);
 const journal=await get('journal/index.html');
 assert.match(journal,/<link rel="canonical" href="https:\/\/agrydev\.co\.za\/journal\/"/);
 assert.match(journal,/<script src="\.\.\/assets\/app.js"/);
 assert.match(journal,/<a href="\.\.\/pages\/">/);
 const reader=await get('read/index.html');
 assert.doesNotMatch(reader,/canonical|noindex|Revocable content/);
 const sitemap=await get('sitemap.xml');
 assert.match(sitemap,/<loc>https:\/\/agrydev\.co\.za\/read\/\?post=news<\/loc>/);
 assert.doesNotMatch(sitemap,/invalid|unreleased|login|dashboard|Revocable content/);
 for(const [route,policy] of Object.entries(legalPages)){
  const html=await get(route+'/index.html');
  const url='https://agrydev.co.za/'+route+'/';
  assert.ok(sitemap.includes('<loc>'+url+'</loc>'));
  assert.ok(html.includes('<link rel="canonical" href="'+url+'"'));
  assert.ok(html.includes(policy.title+' | AGRYDEV</title>'));
  assert.equal((html.match(/<h2>/g)||[]).length,policy.sections.length);
  assert.ok(html.includes('href="../assets/')||html.includes('src="../assets/'));
 }

 assert.match(await get('robots.txt'),/Sitemap: https:\/\/agrydev\.co\.za\/sitemap.xml/);
});
