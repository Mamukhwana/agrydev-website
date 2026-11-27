import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

const db=new PGlite();
const liveSession='88888888-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const reviewer='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const outsider='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const banned='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const unconfirmed='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const ref=n=>'AGRY-'+n.toString(16).toUpperCase().padStart(24,'0');
// Minimum PG/Supabase-compatible fixture for migrations; no hosted credentials or project access.
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth;
  create table auth.users(id uuid primary key,email_confirmed_at timestamptz,banned_until timestamptz);
  create table auth.sessions(id uuid primary key,user_id uuid);
  create table auth.mfa_factors(user_id uuid,factor_type text,status text);
  create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
  grant usage on schema auth to authenticated,anon,service_role;
`);
await db.exec(await readFile(new URL('./fixtures/202611270001_agry_submissions.sql',import.meta.url),'utf8'));
const sql=await readFile(new URL('../supabase/pending/202611270003_agry_owner_inbox.sql',import.meta.url),'utf8');
await db.exec(sql);
await db.exec(sql); // Re-applying the selected release bundle is safe.
await db.exec(await readFile(new URL('../supabase/pending/202611270006_agry_owner_overview_metrics.sql',import.meta.url),'utf8'));
await db.query(`insert into auth.users values ($1,now(),null),($2,now(),null),($3,now(),null),($4,now(),now()+interval '1 day'),($5,null,null)`,[owner,reviewer,outsider,banned,unconfirmed]);
await db.query('insert into auth.sessions values ($1,$2)',[liveSession,owner]);
await db.query(`insert into auth.mfa_factors values ($1,'totp','verified'),($2,'totp','verified'),($3,'totp','verified'),($4,'totp','verified'),($5,'totp','verified')`,[owner,reviewer,outsider,banned,unconfirmed]);
await db.query(`insert into agry_private.admin_memberships(user_id,role) values ($1,'owner'),($2,'reviewer'),($3,'owner'),($4,'owner')`,[owner,reviewer,banned,unconfirmed]);
for(let n=1;n<=25;n++)await db.query(`
  insert into agry_private.submissions(reference,idempotency_key,kind,payload,privacy_notice_version,received_at)
  values ($1,gen_random_uuid(),$2,$3,'fixture-v1','2026-11-20T12:00:00Z')`,
  [ref(n),n%2?'contact':'registration',{name:'Synthetic Fixture',email:'fixture@example.invalid',message:'Synthetic record',privacyAcknowledged:true,unknownInternal:'never display'}]);
async function acting(role,sub,aal,query,method='totp',session_id=liveSession){
  await db.exec('reset role');
  await db.query('select set_config($1,$2,false)',['request.jwt.claims',JSON.stringify({sub,aal,amr:[{method}],session_id,app_metadata:{role:'owner'}})]);
  await db.exec('set role '+role);
  try{return await query();}
  finally{await db.exec('reset role');}
}
const page=(size=20,kind=null,at=null,before=null)=>db.query('select * from public.agry_owner_inbox_page($1,$2,$3,$4)',[size,kind,at,before]);
const detail=(reference=ref(1))=>db.query('select * from public.agry_owner_inbox_detail($1)',[reference]);
const check=(role,id,aal,q)=>acting(role,id,aal,q);
const denied=promise=>assert.rejects(promise,e=>e.code==='42501');
after(()=>db.close());

test('password-only owner can check enrolment eligibility but cannot read inbox or private tables',async()=>{
  await check('authenticated',owner,'aal1',async()=>{
    assert.equal((await db.query('select public.agry_may_enroll_owner_mfa() allowed')).rows[0].allowed,true);
    await denied(page());await denied(detail());await denied(db.query('select * from agry_private.submissions'));await denied(db.query('select * from agry_private.admin_memberships'));
  });
});
test('anonymous, non-member, reviewer, unconfirmed, banned and service role cannot read',async()=>{
 for(const [role,id] of [['anon',null],['authenticated',outsider],['authenticated',reviewer],['authenticated',banned],['authenticated',unconfirmed],['service_role',owner]]){
   await check(role,id,'aal2',async()=>{await denied(page());await denied(detail());});
 }
});
test('owner cannot retain access with revoked membership or no verified TOTP; client claims cannot bypass this',async()=>{
  await db.query('update agry_private.admin_memberships set active=false where user_id=$1',[owner]);
  await denied(check('authenticated',owner,'aal2',()=>page()));
  await db.query('update agry_private.admin_memberships set active=true where user_id=$1',[owner]);
  await db.query("update auth.mfa_factors set status='unverified' where user_id=$1",[owner]);
  await denied(check('authenticated',owner,'aal2',()=>detail()));
  await db.query("update auth.mfa_factors set status='verified' where user_id=$1",[owner]);
});
test('valid MFA owner can paginate tied rows stably and read only selected detail with allowlisted fields',async()=>{
 await check('authenticated',owner,'aal2',async()=>{
  const first=(await page()).rows;
  assert.deepEqual(Object.keys(first[0]),['reference','kind','received_at']);
  assert.deepEqual(first.map(r=>r.reference),Array.from({length:20},(_,i)=>ref(25-i)));
  const cursor=first.at(-1);
  const next=(await page(20,null,cursor.received_at,cursor.reference)).rows;
  assert.deepEqual(next.map(r=>r.reference),[5,4,3,2,1].map(ref));
  const onlyContacts=(await page(51,'contact')).rows;
  assert.equal(onlyContacts.length,13); assert.ok(onlyContacts.every(r=>r.kind==='contact'));
  const found=(await detail()).rows[0];
  assert.equal(found.privacy_notice_version,'fixture-v1');
  assert.deepEqual(found.fields,{name:'Synthetic Fixture',email:'fixture@example.invalid',message:'Synthetic record'});
  assert.deepEqual((await detail(ref(999))).rows,[]);
  await denied(db.query('delete from agry_private.submissions'));
 });
});
test('a non-TOTP AAL2 claim or a signed-out session cannot read submissions',async()=>{
 await denied(acting('authenticated',owner,'aal2',()=>detail(),'phone'));
 await denied(acting('authenticated',owner,'aal2',()=>page(),'totp','00000000-0000-4000-8000-000000000001'));
 await db.query('delete from auth.sessions where id=$1',[liveSession]);
 await denied(check('authenticated',owner,'aal2',()=>page()));
 await db.query('insert into auth.sessions values ($1,$2)',[liveSession,owner]);
});
test('invalid page size, cursor, unknown kind and bad references are rejected',async()=>{
 await check('authenticated',owner,'aal2',async()=>{
  for(const f of [()=>page(null),()=>page(0),()=>page(52),()=>page(4,'invalid'),()=>page(4,null,null,ref(1)),()=>page(4,null,'infinity',ref(1)),()=>detail('not-a-reference')]){
    await assert.rejects(f(),e=>e.code==='22023');
  }
 });
});

test('overview respects MFA, date limits and synthetic exclusions',async()=>{
 const metrics=async days=>(await db.query('select public.agry_owner_overview_metrics($1) value',[days])).rows[0].value;
 await denied(check('anon',null,'aal2',()=>metrics(30)));
 await denied(check('authenticated',owner,'aal1',()=>metrics(30)));
 const baseline=await check('authenticated',owner,'aal2',()=>metrics(30));
 await db.exec(`insert into agry_private.submissions(idempotency_key,kind,payload,privacy_notice_version,received_at) values
  (gen_random_uuid(),'partnership','{"privacyAcknowledged":true}','qa-test',now()),
  (gen_random_uuid(),'contact','{"privacyAcknowledged":true}','smoke-real-v1',now());`);
 await check('authenticated',owner,'aal2',async()=>{
  const after=await metrics(30);
  assert.equal(after.scope,'real-submissions-only');assert.equal(after.series.length,30);
  assert.equal(after.totals.all,baseline.totals.all+1);
  assert.equal(after.totals.contact,baseline.totals.contact+1);
  assert.equal(after.totals.partnership,baseline.totals.partnership);
  assert.equal(after.series.at(-1).total,baseline.series.at(-1).total+1);
  await assert.rejects(metrics(365),e=>e.code==='22023');
 });
});

test('site settings keep owner drafts private, require a current revision and publish only allowlisted metadata', async()=>{
 for(const name of ['202611270010_agry_cms.sql','202611270013_agry_site_settings.sql']){
  await db.exec(await readFile(new URL('../supabase/pending/'+name,import.meta.url),'utf8'));
 }
 const command=(scope,action,rev=null,data=null)=>db.query('select public.agry_owner_settings($1,$2,$3,$4) value',[scope,action,rev,data])
   .then(r=>r.rows[0].value);
 const published=scope=>db.query('select public.agry_public_settings($1) value',[scope]).then(r=>r.rows[0].value);
 const asOwner=f=>check('authenticated',owner,'aal2',f);
 await denied(check('anon',null,'aal1',()=>command('site','read')));
 await denied(check('authenticated',owner,'aal1',()=>command('site','read')));
 assert.equal(await published('camps'),null);
 assert.equal((await asOwner(()=>command('site','read'))).revision,0);
 await assert.rejects(asOwner(()=>command('site','save',0,{image:'javascript:alert(1)'})),{code:'22023'});
 await assert.rejects(asOwner(()=>command('site','save',0,{bogus:'hidden'})),{code:'22023'});
 assert.equal((await asOwner(()=>command('site','save',0,{name:'Example farm',description:'Example description'}))).revision,1);
 assert.equal(await published('camps'),null);
 assert.deepEqual(await asOwner(()=>command('site','publish',0)),{status:'conflict'});
 assert.equal((await asOwner(()=>command('site','publish',1))).revision,2);
 await asOwner(()=>command('camps','save',0,{title:'Test series',image:'https://example.org/photo.jpg'}));
 assert.deepEqual(await check('anon',null,'aal1',()=>published('camps')),{site:{name:'Example farm',description:'Example description'}});
 await asOwner(()=>command('camps','publish',1));
 assert.equal((await published('camps')).camps.title,'Test series');
 assert.equal((await published('home')).camps,undefined);
 await db.exec("insert into agry_private.cms_documents(kind,slug,title) values('page','fixture-page','Fixture')");
 await asOwner(()=>command('page:fixture-page','save',0,{title:'Private title'}));
 await assert.rejects(asOwner(()=>command('page:fixture-page','publish',1)),{code:'22023'});
 assert.equal((await published('page:fixture-page'))['page:fixture-page'],undefined);
 await asOwner(()=>command('camps','save',2,{}));await asOwner(()=>command('camps','publish',3));
 assert.deepEqual((await published('camps')).camps,{});
});
