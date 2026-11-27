import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchBuildSettings} from '../scripts/seo-build-retry.mjs';

test('temporary metadata failure produces a scoped warning and retries successfully', async()=>{
 let calls=0; const logs=[], waits=[];
 const result=await fetchBuildSettings('summit','test-publishable',{
  request:async (scope,key,signal)=>{
   assert.equal(scope,'summit');assert.equal(key,'test-publishable');assert.ok(signal instanceof AbortSignal);
   if(++calls===1)throw Error('upstream');
   return {summit:{title:'Published'}};
  },
  wait:async ms=>waits.push(ms),warn:s=>logs.push(s)
 });
 assert.deepEqual(result,{summit:{title:'Published'}});assert.deepEqual(waits,[300]);assert.match(logs[0],/summit.*attempt 1/);
});
test('persistent error aborts after a bounded retry, with scope and no default substitution', async()=>{
 let calls=0; const waits=[];
 await assert.rejects(fetchBuildSettings('home','test-publishable',{
  request:async()=>{calls++;throw Error('upstream');},wait:async ms=>waits.push(ms),warn:()=>{}
 }),/home.*3 attempts/);
 assert.equal(calls,3);assert.deepEqual(waits,[300,900]);
});
