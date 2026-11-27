import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

export const ownerId='eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const sessionId='cccccccc-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const fakeOwner={sub:ownerId,session_id:sessionId,aal:'aal2',amr:[{method:'totp'}]};
export async function contentDatabase({release=false}={}){
 const db=new PGlite();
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
 for(const file of [
  './202611270001_agry_submissions.sql',
  '../../supabase/pending/202611270003_agry_owner_inbox.sql',
  '../../supabase/pending/202611270007_agry_owner_content.sql',
 ])await db.exec(await readFile(new URL(file,import.meta.url),'utf8'));
 await db.query('insert into auth.users values ($1,now(),null)',[ownerId]);
 await db.query('insert into auth.sessions values ($1,$2)',[sessionId,ownerId]);
 await db.query("insert into auth.mfa_factors values ($1,'totp','verified')",[ownerId]);
 await db.query("insert into agry_private.admin_memberships(user_id,role) values ($1,'owner')",[ownerId]);
 if(release)await db.exec('update agry_private.content_release_settings set preparation_enabled=true');
 let serial=Promise.resolve();
 function exclusive(callback){
  const result=serial.then(callback);serial=result.catch(()=>{});return result;
 }
 function withRole(role,claims,callback){
  if(!['anon','authenticated','service_role'].includes(role))throw Error('Unknown fixture role');
  return exclusive(async ()=>{
   await db.exec('reset role');
   await db.query('select set_config($1,$2,false)',['request.jwt.claims',JSON.stringify(claims)]);
   await db.exec('set role '+role);
   try{return await callback(db);}
   finally{await db.exec('reset role');}
  });
 }
 function rpc(name,input,claims=fakeOwner,role='authenticated'){
  const base=[input.p_page,input.p_section];
  const calls={
   read:['select public.agry_owner_content_read($1,$2) as value',base],
   save:['select public.agry_owner_content_save($1,$2,$3,$4) as value',
    [...base,input.p_expected_revision,input.p_content]],
   prepare:['select public.agry_owner_content_prepare($1,$2,$3) as value',
    [...base,input.p_expected_revision]],
  };
  return withRole(role,claims,async pg=>{
   const [query,params]=calls[name];
   return (await pg.query(query,params)).rows[0].value;
  });
 }
 return {db,rpc,withRole};
}
