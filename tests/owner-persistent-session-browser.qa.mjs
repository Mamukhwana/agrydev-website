import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join,resolve,sep} from 'node:path';
import {fixture,environment,reference} from './fixtures/owner-session-provider.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const build=resolve(process.argv[2]||'dist');
const admin='https://admin.agrydev.co.za',provider='https://qjfjbfwuvwyholifdaon.supabase.co';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2'};
const f=fixture();
const profile=await mkdtemp(join(tmpdir(),'agry-persistent-qa-'));
const gateway={...environment,AGRY_OWNER_SESSION_MODE:'sdk-attach',AGRY_OWNER_SESSION_ENABLE:process.env.AGRY_ATTACH_WORKER_OFF==='1'?'0':'1'};
const failures=[],errors=[];
let context,roleUnavailable=false;
function providerCount(path,query=''){
  return f.calls.filter(call=>call.p===path&&call.query===query).length;
}
async function routeRequests(route){
  const req=route.request(),u=new URL(req.url());
  if(u.origin===admin&&!u.pathname.startsWith('/__owner-api/')){
    const path=resolve(build,'.'+(['/dashboard/','/site/','/login/'].includes(u.pathname)?'/admin.html':u.pathname));
    if(!path.startsWith(build+sep))throw Error('Unexpected fixture path');
    return route.fulfill({body:await readFile(path),contentType:mime[extname(path)]||'application/octet-stream'});
  }
  if(u.origin===admin){
    if(roleUnavailable&&u.pathname==='/__owner-api/session')return route.fulfill({status:503,json:{error:'unavailable'}});
    const response=await f.handle(new Request(u,{method:req.method(),headers:await req.allHeaders(),body:req.postData()}),gateway);
    return route.fulfill({status:response.status,body:await response.text(),headers:Object.fromEntries(response.headers)});
  }
  if(u.origin!==provider)throw Error('Unexpected network destination '+u.origin);
  const headers=await req.allHeaders();
  const cors={'access-control-allow-origin':admin,'access-control-allow-methods':'GET,POST,OPTIONS',
    'access-control-allow-headers':headers['access-control-request-headers']||'*','cache-control':'no-store'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
  if(roleUnavailable&&u.pathname.endsWith('/agry_workspace_role'))
    return route.fulfill({status:503,headers:cors,json:{message:'Temporary fixture outage'}});
  if(!headers.authorization?.slice(7).includes('.'))delete headers.authorization;
  const response=await f.provider(u,{method:req.method(),headers,body:req.postData(),redirect:'error'});
  return route.fulfill({status:response.status,body:await response.text(),headers:{...Object.fromEntries(response.headers),...cors}});
}
async function launch(){
  context=await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true,serviceWorkers:'block',
    viewport:{width:1280,height:850},args:['--disable-background-networking','--disable-component-update','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
  await context.route('**/*',async route=>{
    try{await routeRequests(route);}
    catch(e){failures.push(String(e));await route.abort().catch(()=>{});}
  });
}
async function openPage(path){
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.clock.install({time:new Date(f.now*1000)});
  await page.goto(admin+path);
  return page;
}
async function signIn(page,{outageAfterMfa=false}={}){
  await page.getByLabel('Email address').fill('owner@example.invalid');
  await page.getByLabel('Password',{exact:true}).fill('fixture-pass');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByLabel('Authenticator code').fill('123456');
  roleUnavailable=outageAfterMfa;
  await page.getByRole('button',{name:'Verify code'}).click();
  if(outageAfterMfa){
    const retry=page.getByRole('button',{name:'Try again'});
    await retry.waitFor();
    assert.equal(await page.getByLabel('Authenticator code').count(),0);
    roleUnavailable=false;
    await retry.click();
  }
  await dashboard(page);
}
async function dashboard(page){
  await page.getByRole('heading',{name:'Overview',exact:true}).waitFor();
  await page.getByText(reference,{exact:true}).first().waitFor();
  assert.equal(new URL(page.url()).pathname,'/dashboard/');
}
const login=page=>page.getByRole('heading',{name:'Workspace sign-in',exact:true}).waitFor();
async function assertNoWebStorageCredentials(page){
  const plain=await page.evaluate(()=>JSON.stringify([Object.values(localStorage),Object.values(sessionStorage),document.cookie]));
  assert.doesNotMatch(plain,/rotating-fixture-only-|eyJhbGci|fixture-pass/);
}
try{
  await launch();
  const initial=await openPage('/dashboard/');
  const waitingTab=await openPage('/login/');
  await login(waitingTab);
  await signIn(initial);
  await dashboard(waitingTab);
  await waitingTab.close();
  // Advance beyond the former idle timeout with the browser left untouched.
  f.now+=11*60;
  await initial.clock.fastForward(11*60*1000);
  await dashboard(initial);
  await initial.reload();
  await dashboard(initial);
  const second=await openPage('/login/');
  await dashboard(second);
  await assertNoWebStorageCredentials(second);
  assert.equal(providerCount('/auth/v1/token','?grant_type=password'),1);
  console.log('Passed sign-in, MFA, idle, reload and cross-tab navigation');

  await context.close();
  context=null;
  // The browser was closed before the original access token expired. A fresh
  // process must rotate it and retain MFA with no cookie or per-tab state.
  f.now+=2*3600;
  await launch();
  const returned=await openPage('/dashboard/');
  await dashboard(returned);
  assert.ok(providerCount('/auth/v1/token','?grant_type=refresh_token')>0);
  assert.equal(providerCount('/auth/v1/token','?grant_type=password'),1);
  assert.equal(f.calls.filter(call=>call.p.endsWith('/verify')).length,1);
  roleUnavailable=true;
  await returned.reload();
  await returned.getByRole('button',{name:'Try again'}).waitFor();
  assert.equal(await returned.getByLabel('Password',{exact:true}).count(),0);
  roleUnavailable=false;
  await returned.getByRole('button',{name:'Try again'}).click();
  await dashboard(returned);
  assert.equal(providerCount('/auth/v1/token','?grant_type=password'),1);
  const concurrent=await openPage('/dashboard/');
  await dashboard(concurrent);
  await returned.getByRole('button',{name:'Sign out',exact:true}).click();
  await login(returned);
  await login(concurrent);
  await returned.waitForURL(admin+'/login/');
  assert.equal(f.providerSession,false);
  await context.close();context=null;
  await launch();
  const signedOut=await openPage('/dashboard/');
  await login(signedOut);
  console.log('Passed rotation after browser restart, logout across tabs and durable logout');

  await signIn(signedOut,{outageAfterMfa:true});
  assert.equal(providerCount('/auth/v1/token','?grant_type=password'),2);
  assert.equal(f.calls.filter(call=>call.p.endsWith('/verify')).length,2);
  console.log('Passed post-MFA verification outage without repeating password or MFA');
  f.member=false;
  await signedOut.reload();
  await login(signedOut);
  assert.equal(await signedOut.getByRole('heading',{name:'Overview',exact:true}).count(),0);
  assert.deepEqual(errors,[]);
  assert.deepEqual(failures,[]);
  console.log('Passed revoked membership check');
}finally{
  if(errors.length||failures.length)console.error({errors,failures});
  await context?.close();
  await rm(profile,{recursive:true,force:true});
}
