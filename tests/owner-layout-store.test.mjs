import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {contentDatabase,fakeOwner} from './fixtures/content-postgres.mjs';

test('owner-only layouts preserve opaque code, isolate pages, check boundaries and prevent stale overwrites',async()=>{
 const f=await contentDatabase();
 try{
  const read=(page='home',claims=fakeOwner,role='authenticated')=>f.withRole(role,claims,async db=>
    (await db.query('select public.agry_owner_layout_read($1) as result',[page])).rows[0].result);
  const save=(layout,rev=0,claims=fakeOwner,role='authenticated')=>f.withRole(role,claims,async db=>
    (await db.query("select public.agry_owner_layout_save('home',$1,$2) as result",[rev,layout])).rows[0].result);
  const code={type:'code',id:randomUUID(),html:'<p>Hello</p>',css:'p {color: green}'};
  const row={id:randomUUID(),columns:[{id:randomUUID(),span:12,blocks:[code]}]};
  const layout={version:1,rows:[row]};
  await assert.rejects(read('home',{},'anon'),{code:'42501'});
  await assert.rejects(save(layout,0,{...fakeOwner,aal:'aal1'}),{code:'42501'});
  await assert.rejects(f.withRole('authenticated',fakeOwner,db=>db.query('select * from agry_private.page_layout_drafts')),{code:'42501'});
  for(const input of [
    {...layout,excess:true}, {...layout,rows:[{...row,columns:[{...row.columns[0],span:8}]}]},
    {...layout,rows:[row,row]}, {...layout,rows:[{...row,columns:[{...row.columns[0],blocks:[{...code,unexpected:true}]}]}]},
    {...layout,rows:[{...row,columns:[{...row.columns[0],blocks:[{...code,css:'a'.repeat(16001)}]}]}]},
  ]) await assert.rejects(save(input),{code:'22023'});
  assert.deepEqual(await read(),{page:'home',revision:0,layout:{version:1,rows:[]}});
  const saved={page:'home',revision:1,layout};
  assert.deepEqual(await save(layout),saved);
  assert.deepEqual(await read(),saved);
  assert.deepEqual(await read('camps'),{page:'camps',revision:0,layout:{version:1,rows:[]}});
  assert.deepEqual(await save(layout),{status:'conflict'});
  assert.deepEqual(await save(layout,1),saved);
  await f.db.query('delete from auth.sessions');
  await assert.rejects(read(),{code:'42501'});
 }finally{await f.db.close();}
});

test('same-origin edge gateway retains authorization and handles layout revision/validation',async()=>{
 const {fixture,origin,environment}=await import('./fixtures/owner-session-provider.mjs');
 const pg=await contentDatabase();
 try{
  const f=fixture({layoutRpc:pg.layoutRpc});
  const env={...environment,AGRY_OWNER_LAYOUT_ENABLE:'1'};
  const send=(op,body,proof,settings=env,originHeader=origin)=>f.handle(new Request(origin+'/__owner-api/'+op,{
   method:'POST',headers:{origin:originHeader,'content-type':'application/json','x-agry-owner-request':'1',...(proof?{cookie:proof}:{})},
   body:JSON.stringify(body)
  }),settings);
  const read={p_page:'home'};
  const token=r=>r.headers.get('set-cookie')?.split(';',1)[0];
  assert.equal((await send('layout-read',read)).status,401);
  const incomplete=token(await send('login',{email:'fixture@example.invalid',password:'fixture-pass'}));
  assert.equal((await send('layout-read',read,incomplete)).status,401);
  const verified=token(await send('verify',{code:'123456'},incomplete));
  assert.equal((await send('layout-read',read,verified,env,'https://other.invalid')).status,403);
  assert.equal((await send('layout-read',read,verified,{...env,AGRY_OWNER_LAYOUT_ENABLE:'0'})).status,404);
  const start=await send('layout-read',read,verified);
  assert.equal(start.status,200);
  assert.match(start.headers.get('cache-control'),/no-store/);
  assert.deepEqual((await start.json()).data.layout,{version:1,rows:[]});
  const doc={version:1,rows:[{id:randomUUID(),columns:[{id:randomUUID(),span:12,blocks:[]}]}]};
  const save={...read,p_expected_revision:0,p_layout:doc};
  assert.equal((await send('layout-save',{...save,p_layout:{...doc,rows:[{}]}},verified)).status,400);
  const saved=await send('layout-save',save,verified);
  assert.equal(saved.status,200);
  assert.deepEqual((await saved.json()).data,{page:'home',revision:1,layout:doc});
  assert.equal((await send('layout-save',save,verified)).status,409);
 }finally{await pg.db.close();}
});
