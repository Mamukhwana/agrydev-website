import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep,join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:https';
import {fixture,origin,environment,reference} from './fixtures/owner-session-provider.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
let build=resolve(process.argv[2]||'dist-owner-session');
const nextBuild=process.env.AGRY_QA_NEXT_RELEASE?resolve(process.env.AGRY_QA_NEXT_RELEASE):null;
const provider='https://qjfjbfwuvwyholifdaon.supabase.co';
const workerOff=process.env.AGRY_ATTACH_WORKER_OFF==='1';
const contentMode=process.env.AGRY_QA_CONTENT==='1';
const layoutMode=contentMode&&process.env.AGRY_QA_LAYOUT==='1';
const assemblyMode=contentMode&&process.env.AGRY_QA_ASSEMBLY==='1';
const cmsMode=contentMode&&process.env.AGRY_QA_CMS==='1';
const host=contentMode?'127.0.0.1':new URL(origin).hostname;
const browserOrigin='https://'+host;
const responses={'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2'};
const tmp=await mkdtemp(join(tmpdir(),'agry-owner-chrome-profile-'));
let browser,server,content;
try {
  await writeFile(join(tmp,'tls.cnf'),
    '[req]\ndistinguished_name=dn\nprompt=no\nx509_extensions=v3\n[dn]\nCN='+host+'\n[v3]\nsubjectAltName='+(contentMode?'IP:':'DNS:')+host+'\n');
  function openssl(args,input) {
    const p=spawnSync('/usr/bin/openssl',args,{cwd:tmp,input});
    assert.equal(p.status,0,'Create isolated HTTPS test certificate');
    return p.stdout;
  }
  openssl(['req','-newkey','rsa:2048','-nodes','-x509','-days','1','-config','tls.cnf','-keyout','key.pem','-out','cert.pem']);
  const pub=openssl(['x509','-in','cert.pem','-pubkey','-noout']);
  const der=openssl(['pkey','-pubin','-outform','DER'],pub);
  const spki=createHash('sha256').update(der).digest('base64');
  if(contentMode)content=await (await import('./fixtures/content-postgres.mjs')).contentDatabase({release:true});
  if(cmsMode){
    for(const name of ['202611270010_agry_cms.sql','202611270011_agry_live_sections.sql'])
      await content.db.exec(await readFile(new URL('../supabase/pending/'+name,import.meta.url),'utf8'));
  }
  const cmsArgs={list:['p_kind'],read:['p_id'],create:['p_kind','p_slug','p_title'],save:['p_id','p_expected_revision','p_title','p_excerpt','p_body'],release:['p_id','p_expected_revision','p_action']};
  const cmsRpc=cmsMode?(op,body,claims)=>content.withRole('authenticated',claims,async db=>{
    const args=cmsArgs[op].map(k=>body[k]);
    return (await db.query('select public.agry_owner_cms_'+op+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as value',args)).rows[0].value;
  }):null;
  if(assemblyMode)await content.db.exec(await readFile(new URL('../supabase/pending/202611270012_agry_owner_assembly.sql',import.meta.url),'utf8'));
  const assemblyArgs={read:['p_page'],save:['p_page','p_expected_revision','p_draft'],release:['p_page','p_expected_revision','p_action']};
  const assemblyRpc=assemblyMode?(op,body,claims)=>content.withRole('authenticated',claims,async db=>{
    const args=assemblyArgs[op].map(k=>body[k]);
    return (await db.query('select public.agry_owner_assembly_'+op+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as value',args)).rows[0].value;
  }):null;
  const f=fixture({contentRpc:content?.rpc,layoutRpc:content?.layoutRpc,cmsRpc,assemblyRpc}),denied=[],external=[],attachedBodies=[],sdkCalls=[],contentEdgeCalls=[];
  let port;
  server=createServer({key:await readFile(join(tmp,'key.pem')),cert:await readFile(join(tmp,'cert.pem'))},
    async (req,res)=>{
      try {
        if(req.headers.host!==host+':'+port||req.socket.remoteAddress!=='127.0.0.1'||!req.url.startsWith('/')){
          res.writeHead(404).end();return;
        }
        const headers=new Headers(req.headers);
        if(headers.get('origin')===browserOrigin+':'+port)headers.set('origin',origin);
        const chunks=[];
        let n=0;
        for await(const chunk of req){
          n+=chunk.length;if(n>8192){res.writeHead(413).end();return;}
          chunks.push(chunk);
        }
        if(req.url.startsWith('/__owner-api/content-'))contentEdgeCalls.push(req.url);
        if(req.url==='/__owner-api/attach')attachedBodies.push(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        if(process.env.AGRY_ATTACH_SLOW==='1'&&['/__owner-api/attach','/__owner-api/session'].includes(req.url))await new Promise(resolve=>setTimeout(resolve,3200));
        const r=await f.worker.fetch(new Request(origin+req.url,{
          method:req.method,headers,...(n?{body:Buffer.concat(chunks)}:{}),
        }),{...environment,AGRY_OWNER_SESSION_MODE:'sdk-attach',
          AGRY_OWNER_SESSION_ENABLE:workerOff?'0':'1',AGRY_OWNER_CONTENT_ENABLE:contentMode?'1':'0',AGRY_OWNER_LAYOUT_ENABLE:layoutMode?'1':'0',AGRY_OWNER_ASSEMBLY_ENABLE:assemblyMode?'1':'0',AGRY_OWNER_CMS_ENABLE:cmsMode?'1':'0',ASSETS:{fetch:async req=>{
          const url=new URL(req.url);
          const p=resolve(build,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
          if(!p.startsWith(build+sep))return new Response(null,{status:400});
          try{return new Response(await readFile(p),{headers:{'content-type':responses[extname(p)]||'application/octet-stream'}});}
          catch{return new Response(null,{status:404});}
        }}});
        if(r.status>=400&&req.url.startsWith('/__owner-api/'))denied.push([req.url,r.status]);
        const responseHeaders=Object.fromEntries(r.headers);
        if((layoutMode||assemblyMode)&&responseHeaders['content-security-policy'])
          responseHeaders['content-security-policy']=responseHeaders['content-security-policy'].replace(origin+'/builder-preview.html',local+'/builder-preview.html').replace(origin+'/page-preview/',local+'/page-preview/');
        res.writeHead(r.status,responseHeaders).end(Buffer.from(await r.arrayBuffer()));
      }catch {res.writeHead(503).end();}
    });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  port=server.address().port;
  const local=browserOrigin+':'+port;
  browser=await chromium.launch({channel:'chrome',headless:true,args:[
    '--disable-background-networking','--disable-component-update','--no-proxy-server',
    ...(!contentMode?['--host-resolver-rules=MAP '+host+' 127.0.0.1, MAP * ~NOTFOUND']:[]),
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
    if(u.origin==='https://agrydev.co.za'&&['/','/camps/'].includes(u.pathname)){
      const selection=u.searchParams.get('post')==='field-notes'?{kind:'post',slug:'field-notes'}:
        {kind:'section',page:u.pathname==='/camps/'?'camps':'home'};
      return route.fulfill({contentType:'text/html',body:`<h1>Public AGRYDEV fixture</h1>
        <a href="/?post=field-notes">Read field notes</a>
        <script>
          window.addEventListener('message',event=>{
            if(event.source!==parent||event.origin!==${JSON.stringify(local)}||
               event.data?.type!=='agrydev.site-location.request.v1')return;
            parent.postMessage({type:'agrydev.site-location.v1',location:${JSON.stringify(selection)}},event.origin);
          });
        </script>`});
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
  if(nextBuild){
   const bundle=()=>p.locator('script[type=module]').first().getAttribute('src');
   const previous=await bundle();
   build=nextBuild;
   assert.equal(await bundle(),previous,'A deployment must not replace the page under a signed-in admin');
   await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
   await p.reload(); // The user chooses to refresh; the release does not do it.
   await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
   assert.notEqual(await bundle(),previous,'The intentional refresh must load the new release');
   assert.equal(sdkCalls.filter(path=>path==='/auth/v1/logout').length,0);
   assert.equal(f.calls.filter(call=>call.p==='/auth/v1/logout').length,0);
   assert.equal(await p.getByRole('heading',{name:'Owner sign-in'}).count(),0);
  }
  const target={p_page:'home',p_section:'hero'};
  const go=async()=>{
    await p.getByRole('button',{name:'Pages & notice'}).click();
    await p.getByRole('heading',{name:'Page content drafts'}).waitFor();
    return p.getByRole('textbox',{name:'Heading',exact:true});
  };
  const persisted='Synthetic draft survives the same-tab reload';
  const contentSdkCalls=()=>sdkCalls.filter(path=>path.includes('agry_owner_content_'));
  if(content){
    const input=await go();
    await input.waitFor();
    assert.equal(await input.inputValue(),'Cultivating the Future of Agribusiness.');
    await input.fill(persisted);
    await p.getByRole('button',{name:'Save draft',exact:true}).click();
    await p.getByText('Draft saved. The public site is unchanged.').waitFor();
    assert.equal((await content.rpc('read',target)).content.heading,persisted);
    assert.equal(await p.getByRole('button',{name:'Review for publication'}).count(),0);
    // The shipped app deliberately stays on SDK immediately after login.
    assert.ok(contentSdkCalls().some(path=>path.endsWith('_save')));
    assert.deepEqual(contentEdgeCalls,[]);
  }
  const verifyContentAfterReload=async()=>{
    if(!content)return;
    const directCalls=contentSdkCalls().length;
    const input=await go();
    await input.waitFor();
    assert.equal(await input.inputValue(),persisted);
    await input.fill('Saved through restored owner session');
    await p.getByRole('button',{name:'Save draft',exact:true}).click();
    await p.getByText('Draft saved. The public site is unchanged.').waitFor();
    const saved=await content.rpc('read',target);
    assert.equal(saved.revision,2);
    assert.equal(saved.content.heading,'Saved through restored owner session');
    if(workerOff){
      assert.ok(contentSdkCalls().length>directCalls);
      assert.deepEqual(contentEdgeCalls,[]);
    }else{
      assert.ok(contentEdgeCalls.includes('/__owner-api/content-read')&&contentEdgeCalls.includes('/__owner-api/content-save'));
      assert.equal(contentSdkCalls().length,directCalls,'No SDK content call after cookie restoration');
    }
    await input.fill('Uncommitted local text');
    await content.rpc('save',{...target,p_expected_revision:2,p_content:{...saved.content,heading:'Separate browser revision'}});
    await p.getByRole('button',{name:'Save draft',exact:true}).click();
    await p.getByText('Another session changed this section. Your local edits are still here.').waitFor();
    assert.equal(await input.inputValue(),'Uncommitted local text');
    assert.equal(Number((await content.db.query('select count(*) from agry_private.content_release_reviews')).rows[0].count),0);
  };
  assert.equal(attachedBodies.length,1);
  assert.deepEqual(Object.keys(attachedBodies[0]),['accessToken']);
  assert.ok(!JSON.stringify(attachedBodies[0]).includes('fixture-pass')&&
    !JSON.stringify(attachedBodies[0]).includes('newer-never-forward'));
  // Even if an active owner browses directly to the login URL, restore first and
  // replace it with the dashboard. The owner-facing view never frames private data.
  await p.goto(local+'/login/');
  await at('/dashboard/');
  await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
  await p.getByRole('link',{name:'Back to the AGRYDEV website'}).first().click();
  await at('/site/');
  const toolbar=p.getByRole('navigation',{name:'Admin toolbar'});
  await toolbar.waitFor();
  const publicFrame=p.frameLocator('iframe[title="AGRYDEV public website"]');
  await publicFrame.getByRole('heading',{name:'Public AGRYDEV fixture'}).waitFor();
  const editLink=toolbar.getByRole('link',{name:'Edit this page'});
  await editLink.waitFor();
  assert.equal(await editLink.getAttribute('href'),'/dashboard/?edit=home');
  await publicFrame.getByRole('link',{name:'Read field notes'}).click();
  const postLink=editLink.and(toolbar.locator('a[href="/dashboard/?edit_kind=post&edit_slug=field-notes"]'));
  await postLink.waitFor();
  assert.equal(await p.url(),local+'/site/');
  for(const [selection,expected] of [
    ['kind=section&page=camps','https://agrydev.co.za/camps/'],
    ['kind=post&slug=field-notes','https://agrydev.co.za/?post=field-notes'],
  ]){
    await p.goto(local+'/site/?'+selection);
    await publicFrame.getByRole('heading',{name:'Public AGRYDEV fixture'}).waitFor();
    assert.equal(await p.locator('iframe[title="AGRYDEV public website"]').getAttribute('src'),expected);
  }
  await p.reload();
  await toolbar.waitFor();
  await toolbar.getByRole('link',{name:'Dashboard'}).click();
  await at('/dashboard/');
  await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
  if(layoutMode){
    const goLayout=async()=>{
      await p.getByRole('button',{name:'Pages & notice'}).click();
      await p.getByRole('button',{name:'Visual builder'}).click();
      await p.getByRole('heading',{name:'Layout drafts'}).waitFor();
    };
    await goLayout();
    await p.getByRole('button',{name:'Start with existing section copy'}).click();
    await p.getByText('Editable section copy added', {exact:false}).waitFor();
    const firstHeading=p.getByLabel('Heading text',{exact:true}).first();
    const newHeading='Synthetic layout draft title';
    await firstHeading.fill(newHeading);
    await p.getByRole('button',{name:'HTML / CSS',exact:true}).first().click();
    await p.getByLabel('HTML',{exact:true}).fill('<p class="fixture-report">Local layout preview</p>');
    await p.getByLabel('CSS',{exact:true}).fill('.fixture-report{color:rgb(12, 44, 66)}');
    await p.getByRole('button',{name:'Preview code'}).click();
    const preview=p.frameLocator('iframe[title="Sandboxed custom HTML and CSS preview"]').getByText('Local layout preview');
    await preview.waitFor();
    assert.equal(await preview.evaluate(el=>getComputedStyle(el).color),'rgb(12, 44, 66)');
    await p.getByRole('button',{name:'Save layout draft'}).click();
    await p.getByText('Layout draft saved. The public page is unchanged.').waitFor();
    await p.reload();
    await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
    await goLayout();
    await p.getByLabel('Heading text',{exact:true}).first().waitFor();
    assert.equal(await p.getByLabel('Heading text',{exact:true}).first().inputValue(),newHeading);
    const snap=await content.layoutRpc('read',{p_page:'home'});
    assert.equal(snap.revision,1);
    assert.equal(snap.layout.rows[0].columns[0].blocks.at(-1).css,'.fixture-report{color:rgb(12, 44, 66)}');
  }
  if(cmsMode){
   const goCms=async()=>{
    await p.getByRole('button',{name:'Pages & notice'}).click();
    await p.getByRole('button',{name:'Pages and blog'}).click();
   };
   await goCms();
   await p.getByRole('button',{name:'Blog posts',exact:true}).click();
   await p.getByRole('button',{name:'New post',exact:true}).click();
   await p.getByLabel('Title',{exact:true}).fill('Synthetic AGRYDEV post');
   await p.getByLabel('Slug',{exact:true}).fill('synthetic-agrydev-post');
   await p.getByRole('button',{name:'Create draft',exact:true}).click();
   try{await p.getByRole('heading',{name:'Edit post',exact:true}).waitFor({timeout:3800});}
   catch(e){console.log('Synthetic CMS state:',(await p.locator('.cms').innerText()).slice(0,2500),f.calls.slice(-10).map(c=>c.p));throw e;}
   await p.getByLabel('Markdown body',{exact:true}).fill('# A heading\n\nOnly synthetic test content.');
   await p.getByRole('button',{name:'Save draft',exact:true}).click();
   await p.getByText('Draft saved. The public version was not changed.',{exact:true}).waitFor();
   const publicRecord=()=>content.withRole('anon',{},async db=>
    (await db.query("select public.agry_public_cms_read('post','synthetic-agrydev-post') as value")).rows[0].value);
   assert.deepEqual(await publicRecord(),[]);
   await p.getByRole('button',{name:'Publish',exact:true}).click();
   await p.getByRole('dialog').getByRole('button',{name:'Publish saved revision'}).click();
   await p.getByRole('link',{name:'Open the published version'}).waitFor();
   assert.equal((await publicRecord())[0].body,'# A heading\n\nOnly synthetic test content.');
   await p.reload();
   await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
  }
  if(assemblyMode){
   await p.getByRole('button',{name:'Pages & notice'}).click();
   await p.getByRole('button',{name:'Live page editor',exact:true}).click();
   await p.locator('.assembly-workspace select').first().selectOption('camps');
   const preview=p.frameLocator('iframe[title="AGRYDEV live page preview"]');
   try{await preview.getByRole('button',{name:'Edit Hero banner',exact:true}).waitFor({timeout:8500});}
   catch(e){console.log('synthetic preview:',p.frames().map(f=>f.url()),errors);throw e;}
   await preview.getByRole('button',{name:'Edit Hero banner',exact:true}).click();
   await p.getByRole('textbox',{name:'Heading',exact:true}).last().fill('New temporary hero copy');
   await preview.getByRole('heading',{name:'New temporary hero copy'}).waitFor();
   await p.getByRole('button',{name:'Save section copy',exact:true}).click();
   await p.getByText('Section copy saved privately.').waitFor();
   await p.getByRole('button',{name:'Move section 1 down',exact:true}).click();
   await p.getByRole('button',{name:/Add .*callout.*preset/i}).click();
   await preview.getByRole('button',{name:/Edit .*callout/i}).waitFor();
   await p.getByRole('button',{name:'Save page layout',exact:true}).click();
   await p.getByText('Layout saved privately.').waitFor();
   const publicRows=()=>content.withRole('anon',{},async db=>(await db.query("select public.agry_public_assembly_read('camps') as value")).rows[0].value);
   assert.equal(await publicRows(),null);
   await p.getByRole('button',{name:'Publish saved layout…',exact:true}).click();
   await p.getByRole('button',{name:'Confirm public change',exact:true}).click();
   await p.getByText('The saved layout was published.').waitFor();
   assert.equal((await publicRows())[0].section,'tracks');
   assert.ok((await publicRows()).some(r=>r.kind==='preset'&&r.preset==='callout'));
   await p.getByRole('button',{name:'Restore original layout…',exact:true}).click();
   await p.getByRole('button',{name:'Confirm public change',exact:true}).click();
   await p.getByText('The site now uses its original section order. Your draft is kept.').waitFor();
   assert.equal(await publicRows(),null);
   await p.reload();
   await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
  }
  const cookies=await context.cookies(local);
  const proofStorage=await p.evaluate(()=>({cookies:document.cookie,local:localStorage.length,box:JSON.parse(sessionStorage.getItem('agry.owner.reload.v1'))}));
  assert.equal(proofStorage.cookies,'');assert.equal(proofStorage.local,0);
  assert.deepEqual(Object.keys(proofStorage.box).sort(),['data','id','iv']);
  assert.ok(!JSON.stringify(proofStorage.box).includes(attachedBodies[0].accessToken));
  if(workerOff){
    assert.equal(cookies.length,0);
    // No worker cookie: freshly reload and continue using verified, tab-scoped proof.
    await p.reload();
    await p.getByRole('heading',{name:'Overview',exact:true}).waitFor();
    await p.getByText(reference,{exact:true}).first().waitFor();
    assert.equal(sdkCalls.filter(p=>p==='/auth/v1/token').length,1);
    assert.equal(sdkCalls.filter(p=>p.endsWith('/verify')).length,1);
    await verifyContentAfterReload();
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
    assert.equal(f.calls.filter(c=>c.p==='/auth/v1/token').length,1);
    assert.equal(f.calls.filter(c=>c.p.endsWith('/verify')).length,1);
    await verifyContentAfterReload();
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
  await p.goto(local+'/site/');
  await p.waitForURL('https://agrydev.co.za/');
  await p.getByRole('heading',{name:'Public AGRYDEV fixture'}).waitFor();
  assert.equal(await p.getByRole('navigation',{name:'Admin toolbar'}).count(),0);
  assert.deepEqual(errors,[]);
  assert.deepEqual(external,[]);
  console.log('AGRYDEV SDK/MFA attach browser verified; worker off='+workerOff);
} finally {
  await browser?.close();
  if(server?.listening){
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
  await content?.db.close();
  await rm(tmp,{recursive:true,force:true});
}
