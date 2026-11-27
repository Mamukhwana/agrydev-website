import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep,join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:https';
import {fixture,origin,environment,reference} from './fixtures/owner-session-provider.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const build=resolve(process.argv[2]||'dist-owner-session');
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
  const f=fixture(),denied=[],external=[];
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
        const r=await f.worker.fetch(new Request(origin+req.url,{
          method:req.method,headers,...(n?{body:Buffer.concat(chunks)}:{}),
        }),{...environment,ASSETS:{fetch:async req=>{
          const url=new URL(req.url);
          const p=resolve(build,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
          if(!p.startsWith(build+sep))return new Response(null,{status:400});
          try{return new Response(await readFile(p),{headers:{'content-type':responses[extname(p)]||'application/octet-stream'}});}
          catch{return new Response(null,{status:404});}
        }}});
        if(r.status>=400&&req.url.startsWith('/__owner-api/'))denied.push([req.url,r.status]);
        res.writeHead(r.status,Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()));
      }catch {res.writeHead(503).end();}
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
    external.push(u.origin);return route.abort();
  });
  const p=await context.newPage();
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const at=path=>p.waitForURL(local+path);
  await p.goto(local+'/dashboard/');
  await at('/login/');
  await p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
  await p.getByLabel('Owner email').fill('owner@example.invalid');
  await p.getByLabel('Password',{exact:true}).fill('fixture-pass');
  await p.getByRole('button',{name:'Sign in',exact:true}).click();
  await p.getByRole('heading',{name:'Verify your sign-in'}).waitFor();
  await p.reload();
  await p.getByRole('heading',{name:'Verify your sign-in'}).waitFor();
  await p.getByLabel('Authenticator code').fill('123456');
  await p.getByRole('button',{name:'Verify code'}).click();
  await at('/dashboard/');
  await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
  await p.getByText(reference,{exact:true}).first().waitFor();
  const cookies=await context.cookies(local);
  assert.equal(cookies.length,1);
  assert.deepEqual({
    name:cookies[0].name,httpOnly:cookies[0].httpOnly,secure:cookies[0].secure,
    sameSite:cookies[0].sameSite,expires:cookies[0].expires,
  },{name:'__Host-agry_owner_v1',httpOnly:true,secure:true,sameSite:'Strict',expires:-1});
  assert.deepEqual(await p.evaluate(()=>[document.cookie,localStorage.length,sessionStorage.length]),['',0,0]);
  await p.reload();
  await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
  await p.getByText(reference,{exact:true}).first().waitFor();
  assert.equal(f.calls.filter(c=>c.p==='/auth/v1/token').length,1);
  assert.equal(f.calls.filter(c=>c.p.endsWith('/verify')).length,1);
  const tab=await context.newPage();
  await tab.goto(local+'/login/');
  await tab.waitForURL(local+'/dashboard/');
  await tab.getByRole('heading',{name:'Overview',exact:true}).waitFor();
  await tab.close();
  await p.getByRole('button',{name:'Sign out'}).click();
  await at('/login/');
  await p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
  assert.deepEqual(await context.cookies(local),[]);
  await p.goto(local+'/dashboard/');
  await at('/login/');
  await p.getByRole('heading',{name:'Owner sign-in'}).waitFor();
  assert.ok(denied.some(([path,status])=>path==='/__owner-api/session'&&status===401));
  assert.deepEqual(errors,[]);
  assert.deepEqual(external,[]);
  console.log('AGRYDEV split routes, actual Worker auth, real browser cookie, reload and sign-out passed');
} finally {
  await browser?.close();
  if(server?.listening){
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
  await rm(tmp,{recursive:true,force:true});
}
