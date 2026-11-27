import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {canonicalImage,handleOwnerMedia} from '../edge/owner-media.mjs';
const db=new PGlite();
const u='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',u2='dddddddd-dddd-4ddd-8ddd-dddddddddddd',viewer='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const sid1='cccccaaa-cccc-4ccc-8ccc-cccccccccccc',sid2='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const base=import.meta.url;
const read=(p)=>readFile(new URL(p,base));
await db.exec("create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz,banned_until timestamptz); create table auth.sessions(id uuid primary key,user_id uuid); create table auth.mfa_factors(user_id uuid,factor_type text,status text); create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb $$; create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$; grant usage on schema auth to authenticated,anon,service_role;");
for(const p of ['./fixtures/202611270001_agry_submissions.sql','./fixtures/202611270003_agry_owner_inbox.sql','../supabase/pending/202611270008_agry_owner_media.sql','../supabase/pending/202611270008_agry_owner_media.sql'])await db.exec((await read(p)).toString());
await db.query('insert into auth.users values($1,now(),null),($2,now(),null),($3,now(),null)',[u,u2,viewer]);
await db.query("insert into agry_private.admin_memberships(user_id,role) values($1,'owner'),($2,'owner'),($3,'reviewer')",[u,u2,viewer]);
await db.query('insert into auth.sessions values($1,$2),($3,$4)',[sid1,u,sid2,u2]);
await db.query("insert into auth.mfa_factors values($1,'totp','verified'),($2,'totp','verified'),($3,'totp','verified')",[u,u2,viewer]);
const origin='https://owner.example.invalid', all={AGRY_OWNER_MEDIA_ENABLE:'1',AGRY_OWNER_SESSION_ENABLE:'1',AGRY_OWNER_MEDIA_STORAGE:'supabase-inline'};
const jpg=await read('./fixtures/synthetic.jpg'), png=await read('./fixtures/synthetic.png'),webp=await read('./fixtures/synthetic.webp'),alpha=await read('./fixtures/synthetic-alpha.webp');
const session=(id=u,aal='aal2',sid=sid1)=>({phase:aal==='aal2'?'inbox':'challenge',claims:{sub:id,aal,session_id:sid}});
const common={'origin':origin,'x-agry-owner-request':'1','sec-fetch-site':'same-origin'};
const names=new Set(['list','read','archive','update','reserve','finish','inline_save','inline_read']);
async function databaseRpc(name,params,actor=session(),role='authenticated'){
 const op=name.replace(/^agry_owner_media_/,'');assert.ok(names.has(op));
 const values=Object.values(params);
 await db.exec('reset role');
 await db.query('select set_config($1,$2,false)',['request.jwt.claims',JSON.stringify({...actor.claims,amr:[{method:'totp'}]})]);
 await db.exec('set role '+role);
 try{
  const q=await db.query('select public.'+name+'('+Object.keys(params).map((k,i)=>k+' => $'+(i+1)).join(',')+') as r',values);
  return {ok:true,status:200,data:q.rows[0].r};
 }catch(e){return {ok:false,status:e.code==='42501'?403:400,code:e.code};}
 finally{await db.exec('reset role');}
}
function call(op,data,{actor=session(),env=all,headers=common,rpc=(n,p)=>databaseRpc(n,p,actor),method='POST',suffix=''}={}){
 const form=data instanceof FormData;
 const request=new Request(origin+'/__owner-api/media-'+op+suffix,{method,
  headers:{...headers,...(form?{}:{'content-type':'application/json'})},
  ...(method==='POST'?{body:form?data:JSON.stringify(data)}:{})});
 return handleOwnerMedia(request,env,{origin,session:actor,rpc});
}
function file(data=png,type='image/png',name='greenhouse.png'){
 const f=new FormData();f.append('file',new File([data],name,{type}));f.append('alt','Greenhouse crop rows');f.append('credit','Synthetic fixture');f.append('rights','owned');return f;
}
const listing={archived:false,at:null,id:null};
let id,updatedAt;
after(()=>db.close());
test('raster structure and limits: canonical PNG, JPEG and WebP strip metadata; unsupported, spoofed, trailing, CRC and oversized dimensions fail',async()=>{
 for(const [raw,type] of [[png,'image/png'],[jpg,'image/jpeg'],[webp,'image/webp'],[alpha,'image/webp']]){
  const result=canonicalImage(raw,type);assert.ok(result,type);
  assert.equal(result.w,22);assert.equal(result.h,15);
  assert.deepEqual(canonicalImage(result.bytes,type)?.bytes,result.bytes);
  if(raw!==alpha)assert.ok(result.bytes.length<raw.length);
 }
 const corrupted=Buffer.from(png);corrupted[25]^=1;
 assert.equal(canonicalImage(corrupted,'image/png'),null);
 for(const refused of [canonicalImage(png,'image/jpeg'),canonicalImage(webp,'image/svg+xml'),canonicalImage(Buffer.concat([jpg,Buffer.from('spoof')]),'image/jpeg'),canonicalImage(await read('./fixtures/synthetic-oversize.png'),'image/png')])assert.equal(refused,null);
});
test('environment, origin, method and AAL1 gates; SQL blocks anonymous, service role, reviewer and revoked session',async()=>{
 assert.equal((await call('list',listing,{env:{...all,AGRY_OWNER_MEDIA_ENABLE:'0'}})).status,404);
 assert.equal((await call('list',listing,{env:{...all,AGRY_OWNER_MEDIA_STORAGE:'r2'}})).status,503);
 assert.equal((await call('list',listing,{method:'GET'})).status,404);
 assert.equal((await call('list',listing,{suffix:'?x=y'})).status,404);
 assert.equal((await call('list',listing,{headers:{...common,origin:'https://bad.example.invalid'}})).status,403);
 assert.equal((await call('list',listing,{headers:{...common,authorization:'Bearer fixture'}})).status,403);
 assert.equal((await call('list',listing,{actor:session(u,'aal1')})).status,401);
 assert.equal((await call('list',listing,{actor:session(viewer)})).status,401);
 assert.equal((await call('list',listing,{actor:session(u,'aal2',sid2)})).status,401);
 const params={p_archived:false,p_limit:1,p_at:null,p_id:null};
 for(const role of ['anon','service_role'])assert.equal((await databaseRpc('agry_owner_media_list',params,session(),role)).code,'42501');
 await db.exec('set role authenticated');
 await assert.rejects(db.exec('select * from agry_private.media_quarantine_bytes'),e=>e.code==='42501');
 await db.exec('reset role');
});
test('actual bounded inline upload, duplicate receipt and private preview',async()=>{
 const dropped=await call('upload',file(png,'image/jpeg'));assert.equal(dropped.status,415);
 const r=await call('upload',file());const p=await r.json();assert.equal(r.status,200,JSON.stringify(p));assert.equal(p.data.state,'ready');assert.equal(p.deduplicated,false);assert.equal(p.data.filename,'greenhouse.png');id=p.data.id;updatedAt=p.data.updatedAt;
 const dup=await call('upload',file(png,'image/png','not-renamed-again.png'));const d=await dup.json();assert.equal(dup.status,200);assert.equal(d.data.id,id);assert.equal(d.deduplicated,true);assert.equal(d.data.filename,'greenhouse.png');
 const preview=await call('preview',{id});assert.equal(preview.status,200);assert.equal(preview.headers.get('content-type'),'image/png');assert.equal(preview.headers.get('cache-control'),'private, no-store, max-age=0');assert.deepEqual(new Uint8Array(await preview.arrayBuffer()),canonicalImage(png,'image/png').bytes);
 const list=await (await call('list',listing)).json();assert.equal(list.data.length,1);assert.equal(list.data[0].id,id);assert.ok(!Object.hasOwn(list.data[0],'payload'));assert.ok(!Object.hasOwn(list.data[0],'sha256'));
});
test('same user access only, optimistic metadata updates and archive blocked by references; trash and restore are reversible',async()=>{
 const actor=session(u2,'aal2',sid2);
 assert.equal((await call('preview',{id},{actor})).status,404);
 assert.equal((await call('archive',{id,archived:true},{actor})).status,404);
 assert.deepEqual((await (await call('list',listing,{actor})).json()).data,[]);
 const update={id,updatedAt,alt:'A fresh description',credit:'Synthetic fixture',rights:'licensed'};
 assert.equal((await call('update',update)).status,200);
 const stale=await call('update',update);assert.equal(stale.status,409);assert.equal((await stale.json()).error,'media_stale');
 await db.query("insert into agry_private.media_references values($1,$2,'home:hero','draft')",[id,u]);
 const blocked=await call('archive',{id,archived:true});assert.equal(blocked.status,409);assert.equal((await blocked.json()).error,'media_in_use');
 await db.query("delete from agry_private.media_references where asset_id=$1",[id]);
 assert.equal((await call('archive',{id,archived:true})).status,200);
 assert.equal((await call('preview',{id})).status,404);
 assert.equal((await (await call('list',{...listing,archived:true})).json()).data[0].state,'archived');
 await assert.rejects(db.query("insert into agry_private.media_references values($1,$2,'home:hero','published')",[id,u]),e=>e.code==='23514');
 assert.equal((await call('upload',file())).status,409);
 assert.equal((await call('archive',{id,archived:false})).status,200);
 assert.equal((await call('preview',{id})).status,200);
 await db.query("update auth.mfa_factors set status='unverified' where user_id=$1",[u]);
 assert.equal((await call('preview',{id})).status,401);
 await db.query("update auth.mfa_factors set status='verified' where user_id=$1",[u]);
});
test('R2 private conditional put, exactly one write, recover from a lost final RPC and verify bytes on preview',async()=>{
 let writes=0,lost=true;const objects=new Map();
 const bucket={async put(k,b,o){assert.equal(o.onlyIf.etagDoesNotMatch,'*');assert.ok(k.startsWith('quarantine/v1/'+u+'/'));if(objects.has(k))return null;writes++;objects.set(k,b);return {key:k};},async get(k){const b=objects.get(k);return b?{size:b.length,arrayBuffer:async()=>b.slice().buffer}:null;}};
 const env={...all,AGRY_OWNER_MEDIA_STORAGE:'r2',AGRY_OWNER_MEDIA_BUCKET:bucket};
 const rpc=async(n,p)=>{if(n.endsWith('_finish')&&lost){lost=false;return {status:503,ok:false};}return databaseRpc(n,p);};
 const f=()=>file(jpg,'image/jpeg','fixture.jpg');
 const first=await call('upload',f(),{env,rpc});assert.equal(first.status,503);
 const retry=await call('upload',f(),{env,rpc});const data=await retry.json();assert.equal(retry.status,200,JSON.stringify(data));assert.equal(writes,1);
 assert.equal((await call('preview',{id:data.data.id},{env})).status,200);
 const k=Array.from(objects.keys())[0];const b=objects.get(k).slice();b[b.length-4]^=1;objects.set(k,b);
 assert.equal((await call('preview',{id:data.data.id},{env})).status,503);
});
