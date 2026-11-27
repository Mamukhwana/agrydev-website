import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {contentDatabase,fakeOwner} from './fixtures/content-postgres.mjs';
import {createOwnerWorker} from '../edge/_worker.js';
import {environment,origin} from './fixtures/owner-session-provider.mjs';
import {cmsRoute} from '../src/agry-public-cms.mjs';
import {siteLocation} from '../src/admin/current-page.mjs';

test('owner draft not public until release, stale publish rejected, reset keeps original draft',async()=>{
 const f=await contentDatabase();
 try{
  await f.db.exec(await readFile(new URL('../supabase/pending/202611270011_agry_live_sections.sql',import.meta.url),'utf8'));
  const publicRead=()=>f.withRole('anon',{},async pg=>(await pg.query('select public.agry_public_sections_read() as value')).rows[0].value);
  const target={p_page:'home',p_section:'hero'};
  const release=(rev,action,claims=fakeOwner)=>f.withRole('authenticated',claims,async pg=>
   (await pg.query("select public.agry_owner_section_release('home','hero',$1,$2) as value",[rev,action])).rows[0].value);
  const before=await f.rpc('read',target);
  assert.equal(before.publishedRevision,null);
  assert.deepEqual(await publicRead(),[]);
  const draft={...before.content,heading:'Updated publication test'};
  const saved=await f.rpc('save',{...target,p_expected_revision:0,p_content:draft});
  assert.equal(saved.revision,1);
  assert.deepEqual(await publicRead(),[]);
  await assert.rejects(release(1,'publish',{...fakeOwner,aal:'aal1'}),{code:'42501'});
  assert.deepEqual(await release(0,'publish'),{status:'conflict'});
  const published=await release(1,'publish');
  assert.equal(published.revision,2);
  assert.equal(published.publishedRevision,1);
  assert.deepEqual(await publicRead(),[{page:'home',section:'hero',content:draft}]);
  const edited=await f.rpc('save',{...target,p_expected_revision:2,p_content:{...draft,heading:'Only the private draft sees this'}});
  assert.equal(edited.publishedRevision,1);
  assert.deepEqual(await publicRead(),[{page:'home',section:'hero',content:draft}]);
  const reset=await release(3,'reset');
  assert.equal(reset.revision,4);
  assert.equal(reset.publishedRevision,null);
  assert.equal(reset.content.heading,'Only the private draft sees this');
  assert.deepEqual(await publicRead(),[]);
 }finally{await f.db.close();}
});

test('standalone public API exposes only published fields and no credentials',async()=>{
 const flags={...environment,AGRY_PUBLIC_CMS_ENABLE:'1'};
 const publicOrigin='https://mamukhwana.github.io';
 const mock=async(_url,req)=>{
  assert.equal(req.headers.authorization,undefined);
  assert.equal(req.headers.cookie,undefined);
  const body=JSON.parse(req.body);
  return Response.json([{kind:'post',slug:'safe-title',title:'Published',excerpt:'Summary',body:'Public body',
   publishedAt:'2026-11-27T12:00:00Z',draft:'Do not expose',privateEmail:'hidden@example.invalid'}]);
 };
 const w=createOwnerWorker({fetchProvider:mock});
 const req=(q,caller=publicOrigin,method='GET')=>new Request(origin+'/public-cms'+q,{method,headers:{origin:caller,cookie:'ignored=irrelevant'}});
 assert.equal((await w.fetch(req('?kind=post'),{...flags,AGRY_PUBLIC_CMS_ENABLE:'0'})).status,404);
 assert.equal((await w.fetch(req('?kind=post','https://unsafe.invalid'),flags)).status,404);
 assert.equal((await w.fetch(req('?kind=post&slug=broken/slash'),flags)).status,400);
 assert.equal((await w.fetch(req('?kind=post','https://mamukhwana.github.io','POST'),flags)).status,404);
 const list=await w.fetch(req('?kind=post'),flags);
 assert.equal(list.headers.get('access-control-allow-origin'),publicOrigin);
 assert.equal(list.headers.get('access-control-allow-credentials'),null);
 assert.deepEqual((await list.json()).data,[{kind:'post',slug:'safe-title',title:'Published',excerpt:'Summary',publishedAt:'2026-11-27T12:00:00Z'}]);
 const page=await w.fetch(req('?kind=post&slug=safe-title'),flags);
 assert.equal((await page.json()).data[0].body,'Public body');
 assert.equal(cmsRoute('?post=foo&post=bar'),null);
 assert.deepEqual(cmsRoute('?page=valid-slug'),{kind:'page',slug:'valid-slug'});
 assert.equal(siteLocation({kind:'section',page:'../login'}),null);
});
