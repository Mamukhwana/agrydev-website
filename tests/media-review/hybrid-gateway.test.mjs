import assert from 'node:assert/strict';
import {test,after} from 'node:test';
import {db} from './browser-media-db.mjs';
import {fixture,origin,environment} from './owner-session-provider.mjs';
const env={...environment,AGRY_OWNER_SESSION_MODE:'sdk-attach'};
const listing={archived:false,at:null,id:null};
function request(f,name='media-list',additional={},e=env,body=listing,method='POST'){
 const headers={origin,'sec-fetch-site':'same-origin','x-agry-owner-request':'1','content-type':'application/json',...additional};
 return f.handle(new Request(origin+'/__owner-api/'+name,{method,headers,...(method==='POST'?{body:JSON.stringify(body)}:{})}),e);
}
after(()=>db.close());
test('fallback is limited to configured same-origin marked media POST; rejects mixed credentials and projected malformed claims up front',async()=>{
 const f=fixture();
 const token={authorization:'Bearer '+f.token('aal2')};
 const missing=await request(f);
 assert.equal(missing.status,401);
 assert.equal((await missing.json()).error,'owner_cookie_missing');
 for(const [op,h,config,method,status] of [
  ['media-list',{...token,origin:'https://other.invalid'},env,'POST',403],
  ['media-list',{...token,'x-agry-owner-request':'0'},env,'POST',403],
  ['media-list',{...token,'sec-fetch-site':'cross-site'},env,'POST',403],
  ['media-list',token,env,'GET',404],
  ['media-list',token,env,'OPTIONS',404],
  ['media-list',token,{...env,AGRY_OWNER_SESSION_MODE:''},'POST',403],
  ['media-list',token,{...env,AGRY_OWNER_MEDIA_BEARER_ENABLE:'0'},'POST',403],
  ['media-list',token,{...env,AGRY_OWNER_MEDIA_ENABLE:'0'},'POST',404],
  ['media-list',{authorization:'Bearer '+f.token('aal1')},env,'POST',401],
  ['media-list',{authorization:'Bearer refresh-is-not-a-jwt'},env,'POST',403],
  ['media-publish',token,env,'POST',404],
  ['page',token,env,'POST',403],
  ['attach',token,env,'POST',403],
  ['signout',token,env,'POST',403],
 ])assert.equal((await request(f,op,h,config,listing,method)).status,status,op);
 assert.equal(f.calls.length,0);
 const attached=await request(f,'attach',{},env,{accessToken:f.token('aal2')});
 assert.equal(attached.status,200);
 const cookie=attached.headers.get('set-cookie').split(';',1)[0];
 assert.equal((await request(f,'media-list',{cookie,...token})).status,403);
 assert.equal((await request(f,'media-list',{cookie})).status,200);
 assert.equal((await request(f,'media-list',token)).status,200);
 f.member=false;
 const refused=await request(f,'media-list',{cookie});
 assert.equal(refused.status,401);
 assert.notEqual((await refused.json()).error,'owner_cookie_missing');
 assert.notEqual((await request(f,'media-list',token)).status,200);
});
