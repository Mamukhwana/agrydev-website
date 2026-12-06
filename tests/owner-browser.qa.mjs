import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,sep} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const build=resolve('dist');
const addr='127.0.0.1';
const responseTypes={'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2','.webp':'image/webp'};
const srv=createServer(async (req,res)=>{
  const name=new URL(req.url,'http://'+addr).pathname;
  const f=resolve(build,'.'+(name==='/'?'/index.html':name));
  if(!f.startsWith(build+sep)){res.writeHead(400).end();return;}
  try{const bytes=await readFile(f);res.writeHead(200,{'Content-Type':responseTypes[extname(f)]||'application/octet-stream'}).end(bytes);}
  catch{res.writeHead(404).end();}
});
await new Promise(r=>srv.listen(0,addr,r));
const url='http://'+addr+':'+srv.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
const id='eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaaaa', factor='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const host='https://qjfjbfwuvwyholifdaon.supabase.co';
const ref=n=>'AGRY-'+n.toString(16).toUpperCase().padStart(24,'0');
const b64=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const token=aal=>b64({alg:'ES256',typ:'JWT'})+'.'+b64({sub:id,role:'authenticated',aal,exp:Math.floor(Date.now()/1000)+650,amr:[{method:aal==='aal2'?'totp':'password',timestamp:Math.floor(Date.now()/1000)}]})+'.'+Buffer.from('synthetic-signature').toString('base64url');
const user=verified=>({id,aud:'authenticated',role:'authenticated',email:'fixture@example.invalid',app_metadata:{},user_metadata:{},factors:verified?[{id:factor,status:'verified',factor_type:'totp'}]:[]});
const session=(aal,verified)=>({user:user(verified),access_token:token(aal),refresh_token:'synthetic-refresh-only',token_type:'bearer',expires_in:630,expires_at:Math.floor(Date.now()/1000)+630});
const guardRows=Array.from({length:23},(_,i)=>({reference:ref(23-i),kind:i%2?'contact':'registration',received_at:'2026-11-27T12:00:00Z'}));
async function scenario({existing=false,allowed=true,phone=false}={}){
 const ctx=await browser.newContext({viewport:phone?{width:320,height:740}:{width:1350,height:940},serviceWorkers:'block'});
 const p=await ctx.newPage(),calls=[],errors=[],unexpected=[];
 let verified=existing,deny=false;
 p.setDefaultTimeout(8000);
 p.on('pageerror',e=>errors.push(e.message));
 await ctx.route('**/*',async route=>{
   const q=route.request(),u=new URL(q.url());
   if(u.origin===url)return route.continue();
   if(u.origin!==host){unexpected.push(u.origin);return route.abort();}
   const h={'access-control-allow-origin':url,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':q.headers()['access-control-request-headers']||'*','cache-control':'no-store'};
   const finish=(json,status=200)=>route.fulfill({json,status,headers:h});
   if(q.method()==='OPTIONS')return route.fulfill({status:204,headers:h});
   const auth=(q.headers().authorization||'').slice(7);
   const claims=auth.includes('.')?JSON.parse(Buffer.from(auth.split('.')[1],'base64url')):{};
   const data=q.method()==='POST'&&q.postData()?q.postDataJSON():{};
   const name=u.pathname;
   calls.push({name,method:q.method(),aal:claims.aal,data});
   if(name==='/auth/v1/token')return finish(session('aal1',verified));
   if(name==='/auth/v1/user')return finish(user(verified));
   if(name==='/auth/v1/logout')return route.fulfill({status:204,headers:h});
   if(name==='/rest/v1/rpc/agry_may_enroll_workspace_mfa')return finish(allowed);
   if(name==='/auth/v1/factors')return finish({id:factor,type:'totp',totp:{secret:'FIXTURESYNTHETIC',qr_code:'<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="60" height="60"/></svg>'}});
   if(name.endsWith('/challenge'))return finish({id:'synthetic-challenge',type:'totp'});
   if(name.endsWith('/verify')){
     if(data.code!=='123456')return finish({msg:'fixture code rejected',code:'mfa_verification_failed'},422);
     verified=true;return finish(session('aal2',verified));
   }
   if(name==='/rest/v1/rpc/agry_workspace_role'){
     if(deny||claims.aal!=='aal2'||!allowed)return finish({code:'42501',message:'Not allowed'},403);
     return finish('owner');
   }
   if(name==='/rest/v1/rpc/agry_owner_overview_metrics'){
     if(deny||claims.aal!=='aal2'||!allowed)return finish({code:'42501',message:'Not allowed'},403);
     return finish({scope:'real-submissions-only',days:data.p_days,totals:{all:2,contact:1,registration:1,partnership:0},series:Array.from({length:data.p_days},(_,i)=>({date:new Date(Date.UTC(2026,8,i+1)).toISOString().slice(0,10),total:i<2?1:0}))});
   }
   if(name==='/rest/v1/rpc/agry_owner_inbox_page'||name==='/rest/v1/rpc/agry_owner_inbox_detail'){
     if(deny||claims.aal!=='aal2'||!allowed)return finish({code:'42501',message:'Not allowed'},403);
     if(name.endsWith('_detail'))return finish([{...guardRows.find(row=>row.reference===data.p_reference),privacy_notice_version:'fixture-only',fields:{name:'Synthetic Fixture',message:'<script>Never rendered as markup</script>'}}]);
     return finish(guardRows.filter(x=>(!data.p_kind||x.kind===data.p_kind)&&(!data.p_before_reference||x.reference<data.p_before_reference)).slice(0,data.p_limit));
   }
   unexpected.push(name);return finish({message:'Unexpected fixture endpoint'},404);
 });
 await p.goto(url+'/admin.html');
 const login=async()=>{
    await p.getByLabel('Owner email').fill('fixture@example.invalid');
    await p.getByLabel('Password').fill('synthetic-fixture-password');
    await p.getByRole('button',{name:'Sign in',exact:true}).click();
 };
 const verification=async code=>{await p.getByLabel('Authenticator code').fill(code);await p.getByRole('button',{name:'Verify code'}).click();};
 const openInbox=()=>p.getByRole('navigation',{name:'Owner workspace'}).getByRole('button',{name:'Submission inbox'}).click();
 const clean=async()=>{
   assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
   assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await ctx.close();
 };
 return {p,calls,login,verification,openInbox,clean,revoke:()=>{deny=true;}};
}
try{
 const a=await scenario({phone:true});
 await a.login();
 await a.p.getByRole('heading',{name:'Set up your authenticator'}).waitFor();
 assert.equal(a.calls.filter(x=>x.name.includes('inbox')).length,0);
 await a.p.getByRole('button',{name:'Set up authenticator'}).click();
 await a.p.getByRole('img',{name:'Authenticator QR code'}).waitFor();
 assert.ok(await a.p.getByRole('img').evaluate(async i=>{await i.decode();return i.naturalWidth>0;}));
 await a.verification('000000');
 await a.p.getByRole('alert').getByText(/could not be verified/).waitFor();
 assert.equal(a.calls.filter(x=>x.name.includes('inbox')).length,0);
 await a.verification('123456');
 await a.p.getByRole('heading',{name:'Overview',level:1}).waitFor();
 await a.p.getByRole('heading',{name:'Recent submissions'}).waitFor();
 await a.p.getByRole('button',{name:'View '+ref(23)}).waitFor();
 assert.equal(await a.p.locator('.overview-table tbody tr').count(),5);
 assert.ok(a.calls.some(x=>x.name.endsWith('_page')&&x.aal==='aal2'&&x.data.p_limit===5));
 await a.p.getByRole('img',{name:'2 real submissions in the selected period'}).waitFor();
 await a.p.getByRole('combobox',{name:'Reporting period'}).selectOption('7');
 await a.p.waitForFunction(()=>document.querySelector('svg.activity-chart'));
 assert.ok(a.calls.some(x=>x.name.endsWith('_metrics')&&x.aal==='aal2'&&x.data.p_days===7));
 const nav=a.p.getByRole('navigation',{name:'Owner workspace'});
 const tabs=[['Pages & notice','Public pages'],['Navigation menu','Public primary menu'],['Programmes & cohorts','Programme references'],['Media library','Website image attribution'],['URLs & redirects','Existing website URLs'],['Analytics','Analytics is not connected']];
 for(const [title,subheading] of tabs){
   await nav.getByRole('button',{name:title,exact:true}).click();
   await a.p.getByRole('heading',{name:title,level:1,exact:true}).waitFor();
   await a.p.getByRole('heading',{name:subheading,exact:true}).waitFor();
   await a.p.waitForFunction(name=>document.activeElement?.textContent===name,title);
   assert.equal(await a.p.getByText('Not connected',{exact:true}).count(),1);
   assert.equal(await a.p.getByRole('button',{name:/Save|Publish|Upload/}).count(),0);
   assert.ok(await a.p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 await nav.getByRole('button',{name:'Overview',exact:true}).click();
 await a.p.getByRole('button',{name:'Open inbox'}).click();
 await a.p.getByRole('heading',{name:'Submission inbox',level:1}).waitFor();
 await a.p.getByRole('button',{name:'View '+ref(23)}).waitFor();
 assert.equal(await a.p.locator('details').count(),0);
 assert.equal(await a.p.getByText('FIXTURESYNTHETIC').count(),0);
 assert.equal(await a.p.locator('.list li').count(),20);
 await a.p.getByRole('button',{name:'Next',exact:true}).click();
 await a.p.getByRole('button',{name:'View '+ref(3)}).waitFor();
 assert.deepEqual(a.calls.find(x=>x.data?.p_before_reference)?.data.p_before_reference,ref(4));
 assert.equal(await a.p.locator('.list li').count(),3);
 await a.p.getByRole('button',{name:'Previous',exact:true}).click();
 await a.p.getByRole('button',{name:'View '+ref(23)}).waitFor();
 await a.p.getByRole('combobox',{name:'Submission type'}).selectOption('contact');
 await a.p.getByRole('button',{name:'View '+ref(22)}).waitFor();
 const click=a.p.getByRole('button',{name:'View '+ref(22)});await click.click();
 const dlg=a.p.getByRole('dialog');await dlg.getByText('Synthetic Fixture').waitFor();
 await dlg.getByText('<script>Never rendered as markup</script>').waitFor();
 assert.equal(await dlg.locator('script').count(),0);
 await a.p.keyboard.press('Escape');await dlg.waitFor({state:'detached'});
 await a.p.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')?.startsWith('View AGRY-'));
 await a.p.getByRole('button',{name:'Sign out',exact:true}).click();
 await a.p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
 assert.ok(a.calls.filter(x=>x.name.includes('inbox')).every(x=>x.aal==='aal2'));
 await a.clean();

 const b=await scenario({existing:true});
 await b.login();await b.p.getByRole('heading',{name:'Verify your sign-in'}).waitFor();
 assert.equal(b.calls.filter(x=>x.name.endsWith('/factors')).length,0);
 await b.verification('123456');await b.openInbox();await b.p.getByRole('button',{name:'View '+ref(23)}).waitFor();
 b.revoke();await b.p.getByRole('button',{name:'Refresh',exact:true}).click();
 await b.p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
 await b.p.getByText('Your access changed. Sign in to continue.').waitFor();
 assert.equal(await b.p.getByText(ref(23)).count(),0);
 await b.clean();

 const c=await scenario({allowed:false});
 assert.equal(await c.p.getByRole('link',{name:'Back to the AGRYDEV website'}).getAttribute('href'),'https://agrydev.co.za/');
 await c.login();await c.p.getByText('This account does not have access to the owner workspace.').waitFor();
 assert.equal(c.calls.filter(x=>x.name.includes('factors')||x.name.includes('inbox')).length,0);
 await c.clean();
 console.log('PASS: real Overview + planned panels, correct public link, browser password gate, enrollment/retry, existing-factor challenge, pagination/filter, literal detail text and Escape, sign-out, revocation, non-owner denial, and no persisted tokens (all synthetic).');
}finally{await browser.close(); await new Promise(r=>srv.close(r));}
