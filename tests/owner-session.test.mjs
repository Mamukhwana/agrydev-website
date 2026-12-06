import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../edge/_worker.js';
import {fixture,origin,environment,reference} from './fixtures/owner-session-provider.mjs';
function fetchFrom(f,op,data={},cookie,headers={},env=environment,method='POST'){
  return f.handle(new Request(origin+'/__owner-api/'+op,{
    method,headers:{origin,'content-type':'application/json','x-agry-owner-request':'1',
      ...(cookie?{cookie}:{}),...headers},
    ...(method==='POST'?{body:JSON.stringify(data)}:{}),
  }),env);
}
const getCookie=r=>r.headers.get('set-cookie')?.split(';',1)[0];
const login=f=>fetchFrom(f,'login',{email:'owner@example.invalid',password:'fixture-pass'});
const verify=(f,c,otp='123456')=>fetchFrom(f,'verify',{code:otp},c);
async function full(f){return verify(f,getCookie(await login(f)));}

test('worker route boundaries and unverified dashboard redirect fail closed',async()=>{
  const f=fixture();
  const before=f.calls.length;
  const config={...environment,AGRY_OWNER_SESSION_ENABLE:'0'};
  assert.equal((await fetchFrom(f,'login',{},null,{},config)).status,404);
  assert.equal((await fetchFrom(f,'login',{},null,{origin:'https://other.invalid'})).status,403);
  assert.equal((await fetchFrom(f,'login',{},null,{'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await fetchFrom(f,'login',{},null,{'x-agry-owner-request':'0'})).status,403);
  assert.equal((await fetchFrom(f,'login',{},null,{authorization:'Bearer do-not-accept'})).status,403);
  assert.equal((await fetchFrom(f,'login',{},null,{},environment,'OPTIONS')).status,404);
  assert.equal((await fetchFrom(f,'login?any=1',{})).status,404);
  assert.equal((await fetchFrom(f,'unknown')).status,404);
  assert.equal(f.calls.length,before);
  const asset=async()=>new Response('<p>Asset</p>',{headers:{'cache-control':'public'}});
  const e={...environment,ASSETS:{fetch:asset}};
  const enforce=await worker.fetch(new Request(origin+'/dashboard/'),e);
  assert.equal(enforce.status,303);
  assert.equal(enforce.headers.get('location'),'/login/');
  assert.equal((await worker.fetch(new Request(origin+'/'),e)).headers.get('location'),
    'https://agrydev.co.za/');
  const shell=await worker.fetch(new Request(origin+'/login/'),e);
  assert.match(shell.headers.get('cache-control'),/no-store/);
  assert.match(shell.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.equal((await worker.fetch(new Request(origin+'/assets/logo.svg'),e)).headers.get('cache-control'),'public');
});

test('branded and previous owner hosts serve sign-in and use local preview URLs',async()=>{
  const branded='https://admin.agrydev.co.za';
  const flags={...environment,AGRY_OWNER_SESSION_MODE:'sdk-attach',AGRY_OWNER_LAYOUT_ENABLE:'1',
    AGRY_OWNER_ASSEMBLY_ENABLE:'1',ASSETS:{fetch:async()=>new Response('owner shell')}};
  assert.equal((await worker.fetch(new Request(branded+'/'),flags)).headers.get('location'),'/login/');
  for(const host of [branded,origin]){
    const dashboard=await worker.fetch(new Request(host+'/dashboard/'),flags);
    assert.equal(dashboard.status,200);
    const csp=dashboard.headers.get('content-security-policy');
    assert.ok(csp.includes('frame-src '+host+'/builder-preview.html '+host+'/page-preview/'));
    const preview=await worker.fetch(new Request(host+'/site/'),flags);
    assert.ok(preview.headers.get('content-security-policy').includes('frame-src https://agrydev.co.za'));
    const request=new Request(host+'/__owner-api/session',{method:'POST',
      headers:{origin:host,'content-type':'application/json','x-agry-owner-request':'1'},body:'{}'});
    const result=await worker.fetch(request,flags);
    assert.equal(result.status,401);
    assert.equal((await result.json()).error,'sign_in_required');
  }
});

test('password-only cannot read, protected owner MFA survives repeated refresh and expires',async()=>{
  const f=fixture();
  const start=await login(f);
  assert.deepEqual(await start.json(),{phase:'challenge'});
  const pending=getCookie(start);
  assert.equal((await fetchFrom(f,'page',{p_limit:5},pending)).status,401);
  assert.equal((await verify(f,pending,'004201')).status,400);
  const done=await verify(f,pending);
  assert.equal(done.status,200);
  assert.match(done.headers.get('set-cookie'),/; Path=\/; Secure; HttpOnly; SameSite=Strict$/);
  const cookie=getCookie(done);
  assert.ok(cookie&&!cookie.includes('fixture-only'));
  const matching=await done.json();
  assert.deepEqual(matching,{phase:'inbox',expires:f.now+1200,role:'owner'});
  const count=f.calls.length;
  const sessions=await Promise.all([fetchFrom(f,'session',{},cookie),fetchFrom(f,'session',{},cookie)]);
  for(const r of sessions){
    assert.deepEqual(await r.json(),matching);
    assert.equal(r.headers.get('set-cookie'),null);
    assert.match(r.headers.get('cache-control'),/no-store/);
  }
  assert.ok(f.calls.slice(count).every(({p,aal})=>p.endsWith('agry_workspace_role')&&aal==='aal2'));
  const index=await fetchFrom(f,'page',{p_limit:5},cookie);
  assert.deepEqual((await index.json()).data,[{kind:'contact',reference,received_at:'2026-11-27T12:00:00.000Z'}]);
  const detail=await fetchFrom(f,'detail',{p_reference:reference},cookie);
  assert.deepEqual((await detail.json()).data[0].fields,{name:'Synthetic tester'});
  assert.equal((await fetchFrom(f,'detail',{p_reference:'not-a-ref'},cookie)).status,400);
  assert.equal((await fetchFrom(f,'session',{},cookie+'; '+cookie)).status,401);
  assert.equal((await fetchFrom(f,'session',{},cookie.replace(/\.[^.]*/,'.tamper'))).status,401);
  f.now+=1200;
  assert.equal((await fetchFrom(f,'session',{},cookie)).status,401);
});

test('enrolment requires team membership and only the same session may gain MFA access',async()=>{
  const f=fixture({verified:false});
  const start=await login(f);
  assert.deepEqual(await start.json(),{phase:'start'});
  const enrollment=await fetchFrom(f,'enroll',{},getCookie(start));
  assert.equal(enrollment.status,200);
  assert.deepEqual(Object.keys(await enrollment.json()).sort(),['phase','qr','secret']);
  const pending=getCookie(enrollment);
  const resume=await fetchFrom(f,'session',{},pending);
  assert.deepEqual(await resume.json(),{phase:'challenge'});
  f.expectedSession='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  assert.equal((await verify(f,pending)).status,401);
  f.member=false;
  assert.equal((await login(f)).status,401);
});

test('every read rechecks owner, TOTP and current provider session; signout clears cookie',async()=>{
  for(const flag of ['member','factorActive','providerSession']){
    const f=fixture();
    const proof=getCookie(await full(f));
    f[flag]=false;
    const restored=await fetchFrom(f,'session',{},proof);
    assert.equal(restored.status,401);
    assert.match(restored.headers.get('set-cookie'),/Max-Age=0$/);
    assert.equal((await fetchFrom(f,'detail',{p_reference:reference},proof)).status,401);
  }
  const f=fixture();
  const proof=getCookie(await full(f));
  const out=await fetchFrom(f,'signout',{},proof);
  assert.deepEqual(await out.json(),{phase:'login',revoked:true});
  assert.match(out.headers.get('set-cookie'),/Max-Age=0$/);
  assert.equal((await fetchFrom(f,'session',{},proof)).status,401);
  const offline=fixture();
  const prior=getCookie(await full(offline));
  offline.revocationWorks=false;
  const remote=await fetchFrom(offline,'signout',{},prior);
  assert.equal(remote.status,503);
  assert.deepEqual(await remote.json(),{phase:'login',revoked:false});
  assert.match(remote.headers.get('set-cookie'),/Max-Age=0$/);
});

test('metrics are only the specified live aggregate and require current MFA',async()=>{
  const f=fixture();
  const pending=getCookie(await login(f));
  assert.equal((await fetchFrom(f,'metrics',{p_days:30},pending)).status,401);
  const cookie=getCookie(await verify(f,pending));
  const calls=f.calls.length;
  for(const rejected of [{p_days:14},{p_days:'7'},{p_days:30,raw:'injected'},{}]){
    assert.equal((await fetchFrom(f,'metrics',rejected,cookie)).status,400);
  }
  assert.equal(f.calls.length,calls);
  for(const days of [7,30,90]){
    const result=await fetchFrom(f,'metrics',{p_days:days},cookie);
    assert.equal(result.status,200);
    assert.match(result.headers.get('cache-control'),/no-store/);
    const data=(await result.json()).data;
    assert.deepEqual(Object.keys(data).sort(),['days','scope','series','totals']);
    assert.deepEqual(data.totals,{all:1,contact:1,registration:0,partnership:0});
    assert.equal(data.series.length,days);
    assert.deepEqual(data.series[0],{date:'2026-07-01',total:1});
  }
  f.badMetrics=true;
  assert.equal((await fetchFrom(f,'metrics',{p_days:90},cookie)).status,503);
  f.factorActive=false;
  assert.equal((await fetchFrom(f,'metrics',{p_days:30},cookie)).status,401);
});
