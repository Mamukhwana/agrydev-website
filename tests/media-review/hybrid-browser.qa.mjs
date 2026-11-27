import {db as mediaDb} from './browser-media-db.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep,join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:https';
import {fixture,origin,environment,reference} from './owner-session-provider.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const build=resolve(process.argv[2]||'dist-owner-session');
const provider='https://qjfjbfwuvwyholifdaon.supabase.co';
const workerOff=process.env.AGRY_ATTACH_WORKER_OFF==='1';
const noCookie=process.env.AGRY_MEDIA_NO_COOKIE==='1';
const direct=process.env.AGRY_MEDIA_DIRECT==='1';
const mediaTraffic=[];
const host=new URL(origin).hostname;
const responses={'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2'};
const tmp=await mkdtemp(join(tmpdir(),'agry-owner-chrome-profile-'));
let browser,server;
try {
  await writeFile(join(tmp,'tls.cnf'),
    '[req]\ndistinguished_name=dn\nprompt=no\nx509_extensions=v3\n[dn]\nCN='+host+'\n[v3]\nsubjectAltName=DNS:'+host+'\n');
  function openssl(args,input) {
    const p=spawnSync('/usr/bin/openssl',args,{cwd:tmp,input});
    assert.equal(p.status,0,'Create isolated HTTPS test certificate');
    return p.stdout;
  }
  openssl(['req','-newkey','rsa:2048','-nodes','-x509','-days','1','-config','tls.cnf','-keyout','key.pem','-out','cert.pem']);
  const pub=openssl(['x509','-in','cert.pem','-pubkey','-noout']);
  const der=openssl(['pkey','-pubin','-outform','DER'],pub);
  const spki=createHash('sha256').update(der).digest('base64');
  const f=fixture(),denied=[],external=[],attachedBodies=[],sdkCalls=[];
  let port;
  server=createServer({key:await readFile(join(tmp,'key.pem')),cert:await readFile(join(tmp,'cert.pem'))},
    async (req,res)=>{
      try {
        if(req.headers.host!==host+':'+port||req.socket.remoteAddress!=='127.0.0.1'||!req.url.startsWith('/')){
          res.writeHead(404).end();return;
        }
        const headers=new Headers(req.headers);
        if(headers.get('origin')===origin+':'+port)headers.set('origin',origin);
        const chunks=[];
        let n=0;
        for await(const chunk of req){
          n+=chunk.length;if(n>8192){res.writeHead(413).end();return;}
          chunks.push(chunk);
        }
        if(req.url==='/__owner-api/attach')attachedBodies.push(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        if(process.env.AGRY_ATTACH_SLOW==='1'&&['/__owner-api/attach','/__owner-api/session'].includes(req.url))await new Promise(resolve=>setTimeout(resolve,3200));
        const r=await f.worker.fetch(new Request(origin+req.url,{
          method:req.method,headers,...(n?{body:Buffer.concat(chunks)}:{}),
        }),{...environment,AGRY_OWNER_SESSION_MODE:'sdk-attach',
          AGRY_OWNER_SESSION_ENABLE:workerOff?'0':'1',ASSETS:{fetch:async req=>{
          const url=new URL(req.url);
          const p=resolve(build,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
          if(!p.startsWith(build+sep))return new Response(null,{status:400});
          try{return new Response(await readFile(p),{headers:{'content-type':responses[extname(p)]||'application/octet-stream'}});}
          catch{return new Response(null,{status:404});}
        }}});
        if(r.status>=400&&req.url.startsWith('/__owner-api/'))denied.push([req.url,r.status]);
        const replyHeaders=Object.fromEntries(r.headers);
        if(noCookie&&req.url==='/__owner-api/attach')delete replyHeaders['set-cookie'];
        if(req.url.startsWith('/__owner-api/media-'))mediaTraffic.push({
          route:req.url,status:r.status,bearer:headers.has('authorization'),cookie:headers.has('cookie')
        });
        res.writeHead(r.status,replyHeaders).end(Buffer.from(await r.arrayBuffer()));
      }catch (e){console.error('[fixture]',e.message);res.writeHead(503).end();}
    });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  port=server.address().port;
  const local=origin+':'+port;
  browser=await chromium.launch({channel:'chrome',headless:true,args:[
    '--disable-background-networking','--disable-component-update','--no-proxy-server',
    '--host-resolver-rules=MAP '+host+' 127.0.0.1, MAP * ~NOTFOUND',
    '--ignore-certificate-errors-spki-list='+spki,
  ]});
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:800}});
  await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin===local)return route.continue();
    if(u.origin===provider){
      const headers=await route.request().allHeaders();
      if(process.env.AGRY_ATTACH_SLOW==='1')headers.apikey=environment.AGRY_OWNER_SUPABASE_PUBLISHABLE_KEY;
      const cors={'access-control-allow-origin':local,'access-control-allow-methods':'GET,POST,OPTIONS',
        'access-control-allow-headers':headers['access-control-request-headers']||'*','cache-control':'no-store'};
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
      sdkCalls.push(u.pathname);
      const auth=headers.authorization;
      // The local synthetic gateway converts the SDK's publishable fallback
      // to an anonymous request; real Supabase owns that compatibility layer.
      if(!auth?.slice(7).includes('.'))delete headers.authorization;
      const reply=await f.provider(u,{method:route.request().method(),headers,
        ...(route.request().postData()?{body:route.request().postData()}:{}),redirect:'error'});
      return route.fulfill({status:reply.status,headers:{...Object.fromEntries(reply.headers),...cors},body:await reply.text()});
    }
    external.push(u.origin);return route.abort();
  });
  const p=await context.newPage();
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const at=path=>p.waitForURL(local+path);
  assert.equal((await p.goto(local+'/dashboard/')).status(),200);
  await at('/login/');
  await p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
  await p.getByLabel('Owner email').fill('owner@example.invalid');
  await p.getByLabel('Password',{exact:true}).fill('fixture-pass');
  await p.getByRole('button',{name:'Sign in',exact:true}).click();
  await p.getByRole('heading',{name:'Verify your sign-in'}).waitFor();
  await p.getByLabel('Authenticator code').fill('123456');
  await p.getByRole('button',{name:'Verify code'}).click();
  await at('/dashboard/');
  await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
  await p.getByText(reference,{exact:true}).first().waitFor();
  assert.equal(attachedBodies.length,1);
  assert.deepEqual(Object.keys(attachedBodies[0]),['accessToken']);
  assert.ok(!JSON.stringify(attachedBodies[0]).includes('fixture-pass')&&
    !JSON.stringify(attachedBodies[0]).includes('newer-never-forward'));
  const cookies=await context.cookies(local);
  const proofStorage=await p.evaluate(()=>({cookies:document.cookie,local:localStorage.length,box:JSON.parse(sessionStorage.getItem('agry.owner.reload.v1'))}));
  assert.equal(proofStorage.cookies,'');assert.equal(proofStorage.local,0);
  assert.deepEqual(Object.keys(proofStorage.box).sort(),['data','id','iv']);
  assert.ok(!JSON.stringify(proofStorage.box).includes(attachedBodies[0].accessToken));
  if(noCookie){
    assert.equal(cookies.length,0);
      await p.getByRole('button',{name:'Media library',exact:true}).click();
  try{await p.getByText('There are no uploaded images yet.',{exact:true}).waitFor({timeout:6000});}
  catch(e){console.error('Private list fixture failure:',(await p.locator('main').innerText().catch(()=>'' )).split('\n').slice(0,20),sdkCalls.slice(-15),errors);throw e;}
  const png = Array.from(await readFile(new URL('../fixtures/synthetic.png',import.meta.url)));
  const transferred = await p.evaluateHandle(bytes=>{
    const data=new DataTransfer();
    data.items.add(new File([Uint8Array.from(bytes)],'crop-rows.png',{type:'image/png'}));
    return data;
  },png);
  await p.locator('.media-drop').dispatchEvent('drop',{dataTransfer:transferred});
  await p.getByLabel('Alternative text').fill('Greenhouse crop rows');
  await p.getByLabel('Credit or rights record').fill('Synthetic test fixture only');
  await p.getByLabel('Rights status').selectOption('owned');
  await p.getByRole('button',{name:'Upload 1 privately'}).click();
  await p.getByRole('heading',{name:'crop-rows.png'}).waitFor();
  await p.getByText('1 image shown',{exact:true}).waitFor();
  await p.waitForFunction(()=>document.querySelector('.media-tile .media-visual img')?.naturalWidth>0);
  assert.match(await p.locator('.media-tile .media-visual img').getAttribute('src'),/^blob:/);
  const previewResponse=p.waitForResponse(r=>r.url().endsWith(direct?'/agry_owner_media_inline_read':'/__owner-api/media-preview'));
  await p.getByRole('button',{name:'Preview crop-rows.png'}).click();
  await p.waitForFunction(()=>document.querySelector('dialog img')?.naturalWidth>0);
  const imageResponse=await previewResponse;
  if(!direct)assert.match(imageResponse.headers()['cache-control'],/private/);
  assert.match(imageResponse.headers()['cache-control'],/no-store/);
  if(!direct)assert.equal(imageResponse.headers()['x-content-type-options'],'nosniff');
  assert.match(await p.locator('dialog img').getAttribute('src'),/^blob:/);
  await p.getByRole('button',{name:'Close',exact:true}).last().click();
  await p.getByRole('button',{name:'Edit crop-rows.png'}).click();
  await p.getByLabel('Alternative text').fill('Edited greenhouse crop rows');
  await p.getByRole('button',{name:'Save details'}).click();
  await p.getByText('Edited greenhouse crop rows',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Trash crop-rows.png'}).click();
  await p.getByRole('button',{name:'Move to Trash'}).click();
  await p.getByText('There are no uploaded images yet.',{exact:true}).waitFor();
  await p.getByRole('group',{name:'Media views'}).getByRole('button',{name:'Trash',exact:true}).click();
  await p.getByRole('button',{name:'Restore',exact:true}).click();
  await p.getByRole('button',{name:'Restore privately'}).click();
  await p.getByText('Trash is empty.',{exact:true}).waitFor();
  await p.getByRole('group',{name:'Media views'}).getByRole('button',{name:'Library',exact:true}).click();
  await p.getByRole('heading',{name:'crop-rows.png'}).waitFor();
  assert.equal(await p.locator('.owner-media').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);

  if(direct){assert.equal(mediaTraffic.length,0);assert.ok(sdkCalls.some(p=>p.endsWith('/agry_owner_media_inline_save')));}
  else{assert.ok(mediaTraffic.length>5);
  assert.ok(mediaTraffic.every(x=>noCookie?(!x.cookie&&((x.bearer&&x.status===200)||(!x.bearer&&x.status===401))):(x.cookie&&!x.bearer&&x.status===200)));}
    await p.reload();
    await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
    await p.getByRole('button',{name:'Media library',exact:true}).click();
    await p.getByRole('heading',{name:'crop-rows.png'}).waitFor();
    if(direct)assert.equal(mediaTraffic.length,0);
    else assert.deepEqual(mediaTraffic.slice(-2).map(x=>[x.status,x.bearer,x.cookie]),[[401,false,false],[200,true,false]]);
    await p.getByRole('button',{name:'Sign out'}).click();
    await at('/login/');
    await p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
    assert.equal(await p.evaluate(()=>sessionStorage.getItem('agry.owner.reload.v1')),null);
  }else if(workerOff){
    assert.equal(cookies.length,0);
    // No worker cookie: freshly reload and continue using verified, tab-scoped proof.
    await p.reload();
    await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
    await p.getByText(reference,{exact:true}).first().waitFor();
    assert.equal(sdkCalls.filter(p=>p==='/auth/v1/token').length,1);
    assert.equal(sdkCalls.filter(p=>p.endsWith('/verify')).length,1);
    await p.getByRole('button',{name:'Sign out'}).click();
    await at('/login/');
    await p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
    assert.ok(sdkCalls.includes('/auth/v1/logout'));
    assert.equal(await p.evaluate(()=>sessionStorage.getItem('agry.owner.reload.v1')),null);
    await p.goto(local+'/dashboard/');
    await at('/login/');
    await p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
    assert.ok(denied.some(([path,status])=>path==='/__owner-api/attach'&&status===404));
  }else{
    assert.equal(cookies.length,1);
    assert.deepEqual({
      name:cookies[0].name,httpOnly:cookies[0].httpOnly,secure:cookies[0].secure,
      sameSite:cookies[0].sameSite,expires:cookies[0].expires,
    },{name:'__Host-agry_owner_v1',httpOnly:true,secure:true,sameSite:'Strict',expires:-1});
    const providerCalls=sdkCalls.length;
    await p.reload();
    await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
    await p.getByText(reference,{exact:true}).first().waitFor();
    assert.equal(sdkCalls.length,providerCalls,'Restored app must use cookie RPC only');
  await p.getByRole('button',{name:'Media library',exact:true}).click();
  await p.getByText('There are no uploaded images yet.',{exact:true}).waitFor();
  const png = Array.from(await readFile(new URL('../fixtures/synthetic.png',import.meta.url)));
  const transferred = await p.evaluateHandle(bytes=>{
    const data=new DataTransfer();
    data.items.add(new File([Uint8Array.from(bytes)],'crop-rows.png',{type:'image/png'}));
    return data;
  },png);
  await p.locator('.media-drop').dispatchEvent('drop',{dataTransfer:transferred});
  await p.getByLabel('Alternative text').fill('Greenhouse crop rows');
  await p.getByLabel('Credit or rights record').fill('Synthetic test fixture only');
  await p.getByLabel('Rights status').selectOption('owned');
  await p.getByRole('button',{name:'Upload 1 privately'}).click();
  await p.getByRole('heading',{name:'crop-rows.png'}).waitFor();
  await p.getByText('1 image shown',{exact:true}).waitFor();
  await p.waitForFunction(()=>document.querySelector('.media-tile .media-visual img')?.naturalWidth>0);
  assert.match(await p.locator('.media-tile .media-visual img').getAttribute('src'),/^blob:/);
  const previewResponse=p.waitForResponse(r=>r.url().endsWith('/__owner-api/media-preview'));
  await p.getByRole('button',{name:'Preview crop-rows.png'}).click();
  await p.waitForFunction(()=>document.querySelector('dialog img')?.naturalWidth>0);
  const imageResponse=await previewResponse;
  assert.match(imageResponse.headers()['cache-control'],/private/);
  assert.match(imageResponse.headers()['cache-control'],/no-store/);
  assert.equal(imageResponse.headers()['x-content-type-options'],'nosniff');
  assert.match(await p.locator('dialog img').getAttribute('src'),/^blob:/);
  await p.getByRole('button',{name:'Close',exact:true}).last().click();
  await p.getByRole('button',{name:'Edit crop-rows.png'}).click();
  await p.getByLabel('Alternative text').fill('Edited greenhouse crop rows');
  await p.getByRole('button',{name:'Save details'}).click();
  await p.getByText('Edited greenhouse crop rows',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Trash crop-rows.png'}).click();
  await p.getByRole('button',{name:'Move to Trash'}).click();
  await p.getByText('There are no uploaded images yet.',{exact:true}).waitFor();
  await p.getByRole('group',{name:'Media views'}).getByRole('button',{name:'Trash',exact:true}).click();
  await p.getByRole('button',{name:'Restore',exact:true}).click();
  await p.getByRole('button',{name:'Restore privately'}).click();
  await p.getByText('Trash is empty.',{exact:true}).waitFor();
  await p.getByRole('group',{name:'Media views'}).getByRole('button',{name:'Library',exact:true}).click();
  await p.getByRole('heading',{name:'crop-rows.png'}).waitFor();
  assert.equal(await p.locator('.owner-media').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);

  assert.ok(mediaTraffic.length>5);
  assert.ok(mediaTraffic.every(x=>noCookie?(!x.cookie&&((x.bearer&&x.status===200)||(!x.bearer&&x.status===401))):(x.cookie&&!x.bearer&&x.status===200)));

    assert.equal(f.calls.filter(c=>c.p==='/auth/v1/token').length,1);
    assert.equal(f.calls.filter(c=>c.p.endsWith('/verify')).length,1);
    await p.getByRole('button',{name:'Sign out'}).click();
    await at('/login/');
    await p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
    assert.equal(sdkCalls.length,providerCalls,'A restored tab revokes through the Worker');
    assert.deepEqual(await context.cookies(local),[]);
    await p.goto(local+'/dashboard/');
    await at('/login/');
    await p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
    assert.ok(denied.some(([path,status])=>path==='/__owner-api/session'&&status===401));
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(external,[]);
  console.log('AGRYDEV hybrid Media browser verified; explicit bearer fallback '+noCookie);
} finally {
  await browser?.close();
  if(server?.listening){
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
  await mediaDb.close();
  await rm(tmp,{recursive:true,force:true});
}
