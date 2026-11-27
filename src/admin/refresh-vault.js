// Same-tab refresh fallback. Stores only AES-GCM ciphertext in sessionStorage;
// the browser-held key is non-extractable. No refresh token enters this vault.
// This is not a long-lived credential or a substitute for the protected owner RPC.
const slot='agry.owner.reload.v1', dbName='agry-owner-reload-v1';
const encoding=new TextEncoder(), decoding=new TextDecoder();
const ttl=10*60*1000;
const tokenShape=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const b64=bytes=>btoa(String.fromCharCode(...bytes));
const bytes=encoded=>Uint8Array.from(atob(encoded),x=>x.charCodeAt(0));
const localAAD=id=>encoding.encode(location.origin+'|'+slot+'|'+id);
function db(){
 return new Promise((resolve,reject)=>{
   const r=indexedDB.open(dbName,1);
   r.onupgradeneeded=()=>{r.result.createObjectStore('keys',{keyPath:'id'});};
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Vault unavailable'));
 });
}
async function change(mode,callback){
 const conn=await db();
 try{return await new Promise((resolve,reject)=>{
   const tx=conn.transaction('keys',mode);let r;
   tx.oncomplete=()=>resolve(r?.result);tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
   r=callback(tx.objectStore('keys'));
 });}finally{conn.close();}
}
function getBox(){
 try{const data=sessionStorage.getItem(slot);return data&&data.length<5100?JSON.parse(data):null;}catch{return null;}
}
export async function clearReloadProof(){
 const prior=getBox();
 try{sessionStorage.removeItem(slot);}catch{}
 if(prior?.id&&/^[0-9a-f-]{36}$/.test(prior.id))
   try{await change('readwrite',store=>store.delete(prior.id));}catch{}
}
export async function saveReloadProof(token,providerExpiry){
 if(typeof token!=='string'||token.length>3000||!tokenShape.test(token)||!Number.isSafeInteger(providerExpiry))return null;
 const expires=Math.min(Date.now()+ttl,providerExpiry);
 if(expires<=Date.now())return null;
 const id=crypto.randomUUID(), iv=crypto.getRandomValues(new Uint8Array(12));
 await clearReloadProof();
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:localAAD(id)},key,encoding.encode(JSON.stringify({token,expires}))));
 await change('readwrite',store=>{
   // Purge expired keys without touching another live tab's key.
   const c=store.openCursor();c.onsuccess=()=>{const row=c.result;if(row){if(row.value.expires<=Date.now())row.delete();row.continue();}};
   return store.put({id,key,expires});
 });
 try{sessionStorage.setItem(slot,JSON.stringify({id,iv:b64(iv),data:b64(data)}));return expires;}
 catch(e){try{await change('readwrite',store=>store.delete(id));}catch{}throw e;}
}
export async function loadReloadProof(){
 const box=getBox();
 if(!box||!/^[0-9a-f-]{36}$/.test(box.id)||typeof box.iv!=='string'||typeof box.data!=='string')return null;
 try{
   const row=await change('readonly',store=>store.get(box.id));
   if(!row||!Number.isSafeInteger(row.expires)||row.expires<=Date.now())throw Error('Expired');
   const iv=bytes(box.iv);if(iv.byteLength!==12)throw Error('Invalid proof');
   const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:localAAD(box.id)},row.key,bytes(box.data));
   const value=JSON.parse(decoding.decode(raw));
   if(value.expires!==row.expires||value.expires<=Date.now()||typeof value.token!=='string'||!tokenShape.test(value.token))throw Error('Invalid proof');
   return value;
 }catch{await clearReloadProof();return null;}
}
