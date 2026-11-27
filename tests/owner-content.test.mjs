import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {contentDatabase,fakeOwner} from './fixtures/content-postgres.mjs';
const seed=JSON.parse(await readFile(new URL('./fixtures/agry-content-baseline.json',import.meta.url),'utf8'));
const target={p_page:'home',p_section:'hero'};

test('exact seed, all four routes and no public or stale-owner reads/writes',async()=>{
 const f=await contentDatabase();
 try{
  for(const [page,ss] of Object.entries(seed))for(const [section,copy] of Object.entries(ss)){
   const doc=await f.rpc('read',{p_page:page,p_section:section});
   assert.deepEqual(doc.content,copy);assert.equal(doc.revision,0);assert.equal(doc.canPrepare,false);
  }
  for(const [role,claims] of [['anon',{}],['service_role',fakeOwner],
    ['authenticated',{...fakeOwner,aal:'aal1'}],
    ['authenticated',{...fakeOwner,session_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'}]]){
   await assert.rejects(f.rpc('read',target,claims,role),e=>e.code==='42501');
   await assert.rejects(f.rpc('save',{...target,p_expected_revision:0,p_content:seed.home.hero},claims,role),e=>e.code==='42501');
  }
  await assert.rejects(f.withRole('authenticated',fakeOwner,pg=>pg.query('SELECT * FROM agry_private.content_sections')), e=>e.code==='42501');
  await f.db.exec("update auth.mfa_factors set status='unverified'");
  await assert.rejects(f.rpc('prepare',{...target,p_expected_revision:1}),e=>e.code==='42501');
 } finally {await f.db.close();}
});

test('compare-and-swap saves exact section, does not silently clobber, validates text/link',async()=>{
 const f=await contentDatabase();
 try{
  const proposed={...seed.home.hero,heading:'Synthetic revised heading',linkPath:'corporate'};
  const saved=await f.rpc('save',{...target,p_expected_revision:0,p_content:proposed});
  assert.equal(saved.revision,1);assert.deepEqual(saved.content,proposed);assert.equal(saved.prepared,false);
  assert.deepEqual(await f.rpc('save',{...target,p_expected_revision:0,p_content:seed.home.hero}),{status:'conflict'});
  for(const p_content of [
   {...proposed,heading:'<script>no</script>'},{...proposed,linkPath:'javascript:fixture'},
   {...proposed,body:'x'.repeat(901)},{...proposed,extra:'hidden'},{...proposed, heading:' '},
  ])await assert.rejects(f.rpc('save',{...target,p_expected_revision:1,p_content}),e=>e.code==='22023');
  const untouched=await f.rpc('read',{p_page:'camps',p_section:'hero'});
  assert.deepEqual(untouched.content,seed.camps.hero);
  await assert.rejects(f.rpc('prepare',{...target,p_expected_revision:1}),e=>e.code==='42501');
 } finally {await f.db.close();}
});

test('explicit enabled review snapshots only exact saved revision and is idempotent',async()=>{
 const f=await contentDatabase({release:true});
 try{
  await assert.rejects(f.rpc('prepare',{...target,p_expected_revision:0}),e=>e.code==='22023');
  const content={...seed.home.hero,heading:'Prepare only this'}
  await f.rpc('save',{...target,p_expected_revision:0,p_content:content});
  const r=await f.rpc('prepare',{...target,p_expected_revision:1});
  assert.equal(r.prepared,true);
  assert.deepEqual(await f.rpc('prepare',{...target,p_expected_revision:1}),r);
  const latest=await f.rpc('save',{...target,p_expected_revision:1,p_content:{...content,heading:'Follow-up draft'}});
  assert.equal(latest.revision,2);assert.equal(latest.prepared,false);
  assert.deepEqual(await f.rpc('prepare',{...target,p_expected_revision:1}),{status:'conflict'});
  assert.deepEqual((await f.db.query('select revision,content from agry_private.content_release_reviews')).rows,[{revision:1,content}]);
 } finally {await f.db.close();}
});
