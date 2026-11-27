import {setTimeout as delay} from 'node:timers/promises';
import {fetchSettings} from '../src/seo.mjs';

// Public build only. If all attempts fail, keep the last successful
// deployment live instead of replacing its settings with defaults.
export async function fetchBuildSettings(scope,key,{request=fetchSettings,wait=delay,warn=console.warn}={}){
 const backoff=[300,900];
 for(let attempt=0;;attempt++){
  try{
   return await request(scope,key,AbortSignal.timeout(7000));
  }catch(error){
   if(attempt>=backoff.length)throw Error(`Published SEO fetch failed for "${scope}" after ${attempt+1} attempts`,{cause:error});
   warn(`Published SEO fetch failed for "${scope}" (attempt ${attempt+1}); retrying.`);
   await wait(backoff[attempt]);
  }
 }
}
