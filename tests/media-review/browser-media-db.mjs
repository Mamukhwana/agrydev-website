import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();
const u='eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaaaa',u2='dddddddd-dddd-4ddd-8ddd-dddddddddddd',viewer='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const sid1='cccccccc-aaaa-4aaa-8aaa-aaaaaaaaaaaa',sid2='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const base=import.meta.url;
const read=(p)=>readFile(new URL(p,base));
await db.exec("create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz,banned_until timestamptz); create table auth.sessions(id uuid primary key,user_id uuid); create table auth.mfa_factors(user_id uuid,factor_type text,status text); create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb $$; create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$; grant usage on schema auth to authenticated,anon,service_role;");
for(const p of ['../fixtures/202611270001_agry_submissions.sql','../fixtures/202611270003_agry_owner_inbox.sql','../../supabase/pending/202611270008_agry_owner_media.sql','../../supabase/pending/202611270008_agry_owner_media.sql'])await db.exec((await read(p)).toString());
await db.query('insert into auth.users values($1,now(),null),($2,now(),null),($3,now(),null)',[u,u2,viewer]);
await db.query("insert into agry_private.admin_memberships(user_id,role) values($1,'owner'),($2,'owner'),($3,'reviewer')",[u,u2,viewer]);
await db.query('insert into auth.sessions values($1,$2),($3,$4)',[sid1,u,sid2,u2]);
await db.query("insert into auth.mfa_factors values($1,'totp','verified'),($2,'totp','verified'),($3,'totp','verified')",[u,u2,viewer]);
const origin='https://owner.example.invalid', all={AGRY_OWNER_MEDIA_ENABLE:'1',AGRY_OWNER_SESSION_ENABLE:'1',AGRY_OWNER_MEDIA_STORAGE:'supabase-inline'};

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

export {databaseRpc, db};
