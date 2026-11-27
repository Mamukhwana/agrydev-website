import assert from 'node:assert/strict';
import test from 'node:test';
import {fixture,origin,environment,reference} from './fixtures/owner-session-provider.mjs';

const setup={...environment,AGRY_OWNER_SESSION_MODE:'sdk-attach'};
const caller=(f,p,data={},cookie,extra={},e=setup)=>f.handle(new Request(origin+'/__owner-api/'+p,{
 method:'POST',headers:{origin,'content-type':'application/json','x-agry-owner-request':'1',...(cookie?{cookie}:{}),...extra},
 body:JSON.stringify(data),
}),e);
const valid=(f)=>({accessToken:f.token('aal2')});
const cookie=r=>r.headers.get('set-cookie')?.split(';',1)[0];

test('bridge accepts only a same-origin, currently owner-AAL2 access JWT',async()=>{
 const f=fixture();
 for(const [config,headers,status] of [
   [environment,{},404],
   [{...setup,AGRY_OWNER_SESSION_ENABLE:'0'},{},404],
   [setup,{origin:'https://untrusted.invalid'},403],
   [setup,{'x-agry-owner-request':'2'},403],
   [setup,{'sec-fetch-site':'cross-site'},403],
   [setup,{authorization:'Bearer secret'},403],
 ]){
   const r=await caller(f,'attach',valid(f),null,headers,config);
   assert.equal(r.status,status);assert.equal(cookie(r),undefined);
 }
 assert.equal((await caller(f,'login',{email:'no',password:'no'})).status,404);
 assert.equal((await caller(f,'verify',{code:'123456'})).status,404);
 assert.equal((await caller(f,'attach',{...valid(f),refresh_token:'not-allowed'})).status,400);
 assert.equal((await caller(f,'attach',{accessToken:f.token('aal1')})).status,401);
 assert.equal(f.calls.length,0);
 f.member=false;
 assert.equal((await caller(f,'attach',valid(f))).status,401);
 assert.equal(f.calls.length,1);
 assert.ok(f.calls[0].p.endsWith('agry_owner_inbox_page'));
 assert.equal(f.calls[0].aal,'aal2');
});

test('valid SDK attach creates short sealed cookie; reload uses only owner RPC and signout revokes',async()=>{
 const f=fixture(), input=valid(f);
 const joined=await caller(f,'attach',input);
 assert.equal(joined.status,200);
 assert.match(joined.headers.get('set-cookie'),/Path=\/; Secure; HttpOnly; SameSite=Strict$/);
 assert.ok(!cookie(joined).includes(input.accessToken));
 assert.deepEqual(await joined.json(),{phase:'inbox',expires:f.now+1200});
 const restored=await caller(f,'session',{},cookie(joined));
 assert.deepEqual(await restored.json(),{phase:'inbox',expires:f.now+1200});
 const detail=await caller(f,'detail',{p_reference:reference},cookie(joined));
 assert.equal(detail.status,200);
 assert.ok(f.calls.every(c=>c.p.startsWith('/rest/v1/rpc/')));
 const off=await caller(f,'signout',{},cookie(joined));
 assert.deepEqual(await off.json(),{phase:'login',revoked:true});
 assert.equal((await caller(f,'session',{},cookie(joined))).status,401);
});

test('SDK attach mode serves the app shell without a server redirect and allows provider CSP even when Worker API is off',async()=>{
 const f=fixture(),e={...setup,AGRY_OWNER_SESSION_ENABLE:'0',ASSETS:{fetch:async()=>new Response('APP SHELL')}};
 const r=await f.worker.fetch(new Request(origin+'/dashboard/'),e);
 assert.equal(r.status,200);assert.equal(await r.text(),'APP SHELL');
 assert.match(r.headers.get('content-security-policy'),/connect-src 'self' https:\/\/qjfjbfwuvwyholifdaon\.supabase\.co/);
 assert.match(r.headers.get('cache-control'),/no-store/);
});
