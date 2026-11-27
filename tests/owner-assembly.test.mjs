import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {contentDatabase,fakeOwner} from './fixtures/content-postgres.mjs';

const fixture=await contentDatabase();
after(()=>fixture.db.close());
const legacyQuery='select page,section,revision,content from agry_private.content_sections order by page,section';
const before=(await fixture.db.query(legacyQuery)).rows;
const sql=await readFile(new URL('../supabase/pending/202611270012_agry_owner_assembly.sql',import.meta.url),'utf8');
await fixture.db.exec(sql);
await fixture.db.exec(sql);
const base={
 home:['hero','programmes','audience','ecosystem','partnerships'],
 camps:['hero','tracks'],
 summit:['hero','agenda','passes'],
 corporate:['hero','services'],
};
const native=page=>base[page].map(section=>({id:page+'-'+section,kind:'existing',section}));
const preset=(name='text',id='custom')=>({id,kind:'preset',preset:name,heading:'Title',
  body:'Plain <b>example</b>\nSecond line',detail:'A supporting note'});
const conflict={status:'conflict'};
const empty=page=>({page,revision:0,draft:null,publishedRevision:null,published:null});
const error=(promise,code)=>assert.rejects(promise,{code});
const calls={
 read:['owner_assembly_read',1],
 save:['owner_assembly_save',3],
 release:['owner_assembly_release',3],
 public:['public_assembly_read',1],
};
function invoke(action,params,role='authenticated',claims=fakeOwner){
 const [name,arity]=calls[action];
 assert.equal(params.length,arity);
 return fixture.withRole(role,claims,async pg=>{
  const result=await pg.query('select public.agry_'+name+'('+params.map((_,i)=>'$'+(i+1)).join(',')+') as result',params);
  return result.rows[0].result;
 });
}
const read=page=>invoke('read',[page]);
const save=(page,rev,doc)=>invoke('save',[page,rev,doc===null?null:JSON.stringify(doc)]);
const release=(page,rev,action)=>invoke('release',[page,rev,action]);
const publicRead=(page,role='anon')=>invoke('public',[page],role,{});

test('migration adds no preexisting data changes and defaults read empty',async()=>{
 assert.deepEqual((await fixture.db.query(legacyQuery)).rows,before);
 assert.equal((await fixture.db.query('select count(*) from agry_private.page_assembly')).rows[0].count,0);
 for(const p of Object.keys(base)){
  assert.deepEqual(await read(p),empty(p));
  assert.equal(await publicRead(p),null);
 }
 assert.equal(await publicRead('home/contact'),null);
 await error(read('contact'),'22023');
 assert.equal((await fixture.db.query("select relrowsecurity from pg_class where oid='agry_private.page_assembly'::regclass")).rows[0].relrowsecurity,true);
});

test('only verified current owner can read/save/release privately; no direct access',async()=>{
 const legitimate=native('camps');
 for(const [role,claims] of [['anon',{}],['service_role',fakeOwner],['authenticated',{...fakeOwner,aal:'aal1'}],
  ['authenticated',{...fakeOwner,session_id:'11111111-0000-4000-8000-000000000001'}]]){
  await error(invoke('read',['camps'],role,claims),'42501');
  await error(invoke('save',['camps',0,JSON.stringify(legitimate)],role,claims),'42501');
  await error(invoke('release',['camps',0,'publish'],role,claims),'42501');
 }
 for(const role of ['anon','authenticated','service_role'])
  await error(fixture.withRole(role,fakeOwner,db=>db.query('select * from agry_private.page_assembly')),'42501');
 await error(publicRead('home','service_role'),'42501');
});

test('native IDs exactly once for each page; row contracts and length limits',async()=>{
 const defaultHome=native('home'),[hero,programmes,audience,ecosystem,partner]=defaultHome;
 for(const malformed of [
  3,{},[],[hero,programmes,audience,ecosystem],
  [...defaultHome,{...hero,id:'duplicate-native'}],
  [...defaultHome,{id:'contact',kind:'existing',section:'contact'}],
  [...defaultHome,{id:'tracks',kind:'existing',section:'tracks'}],
  [...defaultHome,{...preset(),id:hero.id}],
  [...defaultHome,{...preset(),id:'bad_ID'}],
  [...defaultHome,{...preset(),id:'a'.repeat(65)}],
  [...defaultHome,{...preset(),preset:'html'}],
  [...defaultHome,{...preset(),heading:'X'.repeat(141)}],
  [...defaultHome,{...preset(),body:'X'.repeat(1401)}],
  [...defaultHome,{...preset(),detail:'X'.repeat(1401)}],
  [...defaultHome,{...preset(),body:'abc\u0001'}],
  [...defaultHome,{...preset(),detail:2}],
  [...defaultHome,{...preset(),body:null}],
  [...defaultHome,{...preset(),unsafe:'more-fields'}],
  [{...hero,style:'hidden'},programmes,audience,ecosystem,partner],
  [...defaultHome,...Array.from({length:28},(_,i)=>preset('text','extra-'+i))],
 ])await error(save('home',0,malformed),'22023');
 await error(save('camps',0,[...native('camps'),native('corporate')[1]]),'22023');
 await error(save('summit',0,native('summit').slice(0,2)),'22023');
 await error(save('corporate',0,native('corporate').map((r,i)=>i===1?{...r,section:'passes'}:r)),'22023');
 assert.deepEqual(await read('home'),empty('home'));
 const doc=[...defaultHome.reverse(),...Array.from({length:27},(_,i)=>preset(['text','columns','callout','checklist'][i%4],'valid-'+i))];
 doc.at(-1).heading='é'.repeat(140);
 doc.at(-1).body='🚜'.repeat(1400);
 doc.at(-1).detail='x'.repeat(1400);
 const home=await save('home',0,doc);
 assert.equal(home.revision,1);
 assert.deepEqual(home.draft,doc);
 assert.equal(home.published,null);
 assert.equal(await publicRead('home'),null);
 for(const p of ['camps','summit','corporate']){
  const moved=native(p).reverse();
  assert.deepEqual((await save(p,0,moved)).draft,moved);
  assert.equal(await publicRead(p),null);
 }
});

test('snapshot publish/reset is optimistic and isolated from subsequent draft changes',async()=>{
 const initial=await read('home');
 const published=await release('home',initial.revision,'publish');
 assert.deepEqual(published,{...initial,revision:initial.revision+1,published:initial.draft,publishedRevision:initial.revision});
 assert.deepEqual(await publicRead('home'),initial.draft);
 assert.deepEqual(await publicRead('home','authenticated'),initial.draft);
 assert.equal(await publicRead('camps'),null);
 assert.deepEqual(await release('home',initial.revision,'publish'),conflict);
 assert.deepEqual(await release('home',published.revision,'publish'),published); // same snapshot no-op
 const one=[...native('home'),preset('columns','new-draft')];
 const two=[...native('home').reverse(),preset('callout','other-draft')];
 const [a,b]=await Promise.all([save('home',published.revision,one),save('home',published.revision,two)]);
 assert.equal([a,b].filter(x=>x.status==='conflict').length,1);
 const saved=[a,b].find(x=>x.draft);
 assert.equal(saved.revision,published.revision+1);
 assert.deepEqual(await publicRead('home'),initial.draft);
 const reset=await release('home',saved.revision,'reset');
 assert.equal(reset.revision,saved.revision+1);
 assert.equal(reset.published,null);assert.equal(reset.publishedRevision,null);
 assert.deepEqual(reset.draft,saved.draft);
 assert.equal(await publicRead('home'),null);
 assert.deepEqual(await release('home',reset.revision,'reset'),reset);
 const rerun=await release('home',reset.revision,'publish');
 assert.deepEqual(await publicRead('home'),saved.draft);
 const cleared=await save('home',rerun.revision,null);
 assert.equal(cleared.revision,rerun.revision+1);
 assert.equal(cleared.draft,null);
 assert.deepEqual(cleared.published,saved.draft);
 assert.deepEqual(await publicRead('home'),saved.draft);
 assert.deepEqual(await release('home',cleared.revision,'publish'),conflict);
 const resetAgain=await release('home',cleared.revision,'reset');
 assert.deepEqual(resetAgain,{page:'home',revision:cleared.revision+1,draft:null,publishedRevision:null,published:null});
 assert.equal(await publicRead('home'),null);
 assert.deepEqual((await fixture.db.query(legacyQuery)).rows,before);
});
