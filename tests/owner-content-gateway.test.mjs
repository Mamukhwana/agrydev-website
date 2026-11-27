import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,origin,environment} from './fixtures/owner-session-provider.mjs';
import {contentDatabase} from './fixtures/content-postgres.mjs';
const target={p_page:'home',p_section:'hero'};
const opts={...environment,AGRY_OWNER_CONTENT_ENABLE:'1',AGRY_OWNER_CONTENT_RELEASE_ENABLE:'1'};
const cookie=r=>r.headers.get('set-cookie')?.split(';',1)[0];
test('real same-origin Worker + SQL saves, refuses stale revision and requires explicit release gate',async()=>{
 const pg=await contentDatabase({release:true});
 try{
  const f=fixture({contentRpc:pg.rpc});
  const send=(op,input,proof,env=opts,originHeader=origin)=>f.handle(new Request(origin+'/__owner-api/'+op,{
   method:'POST',headers:{origin:originHeader,'content-type':'application/json','x-agry-owner-request':'1',...(proof?{cookie:proof}:{})},
   body:JSON.stringify(input)
  }),env);
  assert.equal((await send('content-read',target)).status,401);
  const before=cookie(await send('login',{email:'fixture@example.invalid',password:'fixture-pass'}));
  assert.equal((await send('content-read',target,before)).status,401);
  const after=cookie(await send('verify',{code:'123456'},before));
  assert.equal((await send('content-read',target,after,opts,'https://unrelated.invalid')).status,403);
  assert.equal((await send('content-read',target,after,{...opts,AGRY_OWNER_CONTENT_ENABLE:'0'})).status,404);
  const snap=(await (await send('content-read',target,after)).json()).data;
  assert.equal(snap.revision,0);
  const proposal={...target,p_expected_revision:0,p_content:{...snap.content,heading:'Synthetic save through worker'}};
  const saved=(await (await send('content-save',proposal,after)).json()).data;
  assert.equal(saved.revision,1);
  assert.equal(saved.content.heading,proposal.p_content.heading);
  assert.equal((await send('content-save',proposal,after)).status,409);
  assert.equal((await send('content-save',{...proposal,p_expected_revision:1,p_content:{...proposal.p_content,linkPath:'javascript:fixture'}},after)).status,400);
  assert.equal((await send('content-prepare',{...target,p_expected_revision:1},after,{...opts,AGRY_OWNER_CONTENT_RELEASE_ENABLE:'0'})).status,423);
  const review=(await (await send('content-prepare',{...target,p_expected_revision:1},after)).json()).data;
  assert.equal(review.prepared,true);assert.equal(review.revision,1);
 }finally{await pg.db.close();}
});
