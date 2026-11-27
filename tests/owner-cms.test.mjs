import assert from 'node:assert/strict';
import {test,after} from 'node:test';
import {readFile} from 'node:fs/promises';
import {contentDatabase,fakeOwner} from './fixtures/content-postgres.mjs';

const f=await contentDatabase();
after(()=>f.db.close());
const source=await readFile(new URL('../supabase/pending/202611270010_agry_cms.sql',import.meta.url),'utf8');
await f.db.exec(source);
await f.db.exec(source); // Safe additive migration rerun on unchanged definitions.
const rpc=(name,params=[],role='authenticated',claims=fakeOwner)=>f.withRole(role,claims,async db=>
 (await db.query('select public.agry_'+name+'('+params.map((_,i)=>'$'+(i+1)).join(',')+') as result',params)).rows[0].result);
const create=(kind,slug,title='A title',role='authenticated',claims=fakeOwner)=>rpc('owner_cms_create',[kind,slug,title],role,claims);
const read=id=>rpc('owner_cms_read',[id]);
const list=kind=>rpc('owner_cms_list',[kind]);
const save=(id,rev,title,excerpt='',body='')=>rpc('owner_cms_save',[id,rev,title,excerpt,body]);
const release=(id,rev,action)=>rpc('owner_cms_release',[id,rev,action]);
const publicList=(kind,slug=null,role='anon')=>rpc('public_cms_read',[kind,slug],role,{});
const unavailable=p=>assert.rejects(p,{code:'42501'});
const bad=p=>assert.rejects(p,{code:'22023'});
const keys=d=>Object.keys(d).sort();
const fullKeys=['body','excerpt','id','kind','publishedRevision','revision','slug','title','updatedAt'].sort();
const summaryKeys=fullKeys.filter(k=>!['body','excerpt'].includes(k));
const publicKeys=['excerpt','kind','publishedAt','slug','title'].sort();
const conflict={status:'conflict'};

test('owner MFA only for drafts and release; no raw table access or discovery',async()=>{
 for(const [role,claims] of [['anon',{}],['service_role',fakeOwner],
  ['authenticated',{...fakeOwner,aal:'aal1'}],
  ['authenticated',{...fakeOwner,sub:'11111111-0000-4000-8000-000000000001'}]]){
  for(const [fn,params] of [
   ['owner_cms_list',['post']],
   ['owner_cms_read',['11111111-0000-4000-8000-000000000002']],
   ['owner_cms_create',['post','not-visible','Private']],
   ['owner_cms_save',['11111111-0000-4000-8000-000000000002',0,'Hidden title','','Secret']],
   ['owner_cms_release',['11111111-0000-4000-8000-000000000002',0,'publish']],
  ])await unavailable(rpc(fn,params,role,claims));
 }
 for(const role of ['anon','authenticated','service_role']){
  for(const table of ['cms_documents','cms_releases'])
   await unavailable(f.withRole(role,fakeOwner,db=>db.query('select * from agry_private.'+table)));
 }
 await unavailable(publicList('post',null,'service_role'));
 assert.deepEqual(await publicList('post'),[]);
 const flags=(await f.db.query("select relname,relrowsecurity from pg_class where relname in ('cms_documents','cms_releases') order by relname")).rows;
 assert.equal(flags.length,2);
 assert.ok(flags.every(row=>row.relrowsecurity));
});

test('payload validation, immutable slugs and owner vs public projections',async()=>{
 for(const slug of ['Bad-Slug','with spaces','a--b','a/now','-a','a-','.','', 'a'.repeat(81),'blog?x=1','line\nbreak'])
  await bad(create('page',slug,'Title'));
 await bad(create('other','correct','Title'));
 await bad(create('page','correct',' '));
 await bad(create('page','correct','X'.repeat(141)));
 await bad(create('page','correct','Heading\tTab'));
 await bad(publicList('bad'));
 await bad(publicList('page','../bad'));
 const blank=await create('page','isolated-draft','Owner only draft');
 assert.deepEqual(keys(blank),fullKeys);
 assert.equal(blank.revision,0);assert.equal(blank.publishedRevision,null);
 assert.deepEqual(keys((await list('page')).find(d=>d.id===blank.id)),summaryKeys);
 assert.deepEqual(await read(blank.id),blank);
 assert.deepEqual(await create('page',blank.slug,'Collision'),conflict);
 const sameSlugOtherKind=await create('post',blank.slug,'Same slug, different kind');
 assert.equal(sameSlugOtherKind.slug,blank.slug);
 assert.deepEqual(await publicList('page',blank.slug),[]);
 assert.deepEqual(await publicList('post',blank.slug),[]);
 assert.equal(await read('11111111-0000-4000-8000-000000000002'),null);
 for(const [title,excerpt,body] of [['','test','x'],['X','X'.repeat(361),'x'],['X','x','X'.repeat(12001)],['X','x','bad\u0001']])
  await bad(save(blank.id,0,title,excerpt,body));
 await bad(release(blank.id,0,'delete'));
 const max=await save(blank.id,0,'Ä'.repeat(140),'é'.repeat(360),'🚜'.repeat(12000));
 assert.equal(max.revision,1);
 assert.equal(max.slug,blank.slug);
 assert.equal((await save(blank.id,1,max.title,max.excerpt,max.body)).revision,1);
 assert.deepEqual(await publicList('page',blank.slug),[]);
});

test('publish snapshot and restore preserve private drafts; stale editors cannot overwrite current release',async()=>{
 const d=await create('post','field-notes','Draft');
 const literal='<script>never executed</script>\nText and markup remain literal.';
 const v1=await save(d.id,d.revision,'First published','First summary',literal);
 assert.equal(v1.revision,1);
 const first=await release(d.id,v1.revision,'publish');
 assert.equal(first.revision,2);assert.equal(first.publishedRevision,1);
 assert.deepEqual(await release(d.id,v1.revision,'publish'),conflict);
 assert.equal((await release(d.id,first.revision,'publish')).revision,2);
 assert.deepEqual(await release(d.id,first.revision,'restore'),conflict);
 const [item]=await publicList('post',d.slug);
 assert.deepEqual(keys(item),[...publicKeys,'body'].sort());
 assert.equal(item.body,literal);assert.equal(item.title,'First published');
 const summary=(await publicList('post')).find(x=>x.slug===d.slug);
 assert.deepEqual(keys(summary),publicKeys);
 assert.equal(summary.publishedAt,item.publishedAt);
 const next=await save(d.id,2,'Second published','Second summary','Another release');
 assert.equal(next.revision,3);
 assert.equal((await publicList('post',d.slug))[0].title,'First published');
 const second=await release(d.id,3,'publish');
 assert.equal(second.revision,4);assert.equal(second.publishedRevision,3);
 const unreleased=await save(d.id,4,'Upcoming private','Draft-only','No public visibility');
 assert.equal(unreleased.revision,5);
 const rollback=await release(d.id,5,'restore');
 assert.equal(rollback.revision,6);assert.equal(rollback.publishedRevision,1);
 assert.equal(rollback.title,'Upcoming private');assert.equal(rollback.body,'No public visibility');
 assert.equal((await publicList('post',d.slug))[0].title,'First published');
 assert.deepEqual(await save(d.id,5,'Stale writer'),conflict);
 assert.deepEqual(await release(d.id,5,'unpublish'),conflict);
 const hidden=await release(d.id,6,'unpublish');
 assert.equal(hidden.revision,7);assert.equal(hidden.publishedRevision,null);
 assert.deepEqual(await publicList('post',d.slug),[]);
 assert.deepEqual(await release(d.id,7,'unpublish'),conflict);
 const recovered=await release(d.id,7,'restore');
 assert.equal(recovered.revision,8);assert.equal(recovered.publishedRevision,1);
 assert.equal((await publicList('post',d.slug))[0].title,'First published');
 const forward=await release(d.id,8,'restore');
 assert.equal(forward.publishedRevision,3);
 assert.equal((await publicList('post',d.slug))[0].title,'Second published');
 assert.equal((await read(d.id)).title,'Upcoming private');
 assert.equal((await publicList('page',d.slug)).length,0);
});

test('optimistic revision conflict and bounded leak-free public summaries',async()=>{
 const d=await create('page','editor-race','Two editors');
 const raced=await Promise.all([save(d.id,0,'First writer'),save(d.id,0,'Other writer')]);
 assert.equal(raced.filter(result=>result.status==='conflict').length,1);
 assert.equal(raced.filter(result=>result.revision===1).length,1);
 assert.equal((await read(d.id)).revision,1);
 for(let i=0;i<52;i++){
  const doc=await create('page','public-page-'+i,'Public title '+i);
  assert.equal((await release(doc.id,0,'publish')).revision,1);
 }
 const publicRows=await publicList('page');
 assert.equal(publicRows.length,50);
 assert.ok(publicRows.every(row=>keys(row).join()===publicKeys.join()));
 assert.ok(publicRows.every(row=>row.slug.startsWith('public-page-')));
 assert.equal((await publicList('page','public-page-0')).length,1);
 assert.deepEqual(await publicList('page','missing-page'),[]);
 assert.deepEqual(await publicList('page',null,'authenticated'),publicRows);
});
