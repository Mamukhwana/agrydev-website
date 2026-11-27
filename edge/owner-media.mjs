// Optional same-origin owner module. Install only within the verified session
// edge gateway. No direct bucket URLs, public transformations or service key.
const mediaActions=new Set(['media-list','media-upload','media-preview','media-update','media-archive']);
export const isOwnerMediaAction=op=>mediaActions.has(op);
const mimeSet=new Set(['image/jpeg','image/png','image/webp']);
const rightsSet=new Set(['owned','licensed','review']);
const uuid= /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const sha= /^[a-f0-9]{64}$/;
const filenamePattern= /^[A-Za-z0-9][A-Za-z0-9._ -]{0,116}\.(jpg|png|webp)$/;
const MAX=3*1024*1024;
const inlineMax=1572864;
function payloadText(b){let out='';for(let i=0;i<b.length;i+=24576)out+=btoa(String.fromCharCode(...b.subarray(i,i+24576)));return out;}
function payloadBytes(s){
 if(typeof s!=='string'||s.length>2097152||s.length%4!==0||! /^[A-Za-z0-9+/]*={0,2}$/.test(s))return null;
 try{return Uint8Array.from(atob(s),x=>x.charCodeAt(0))}catch{return null}
}
const bounds=(w,h)=>Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>0&&h>0&&w<=4096&&h<=4096&&w*h<=8500000;
const four=(a,i)=>String.fromCharCode(a[i],a[i+1],a[i+2],a[i+3]);
const u16=(a,i)=>a[i]*256+a[i+1];
const u24le=(a,i)=>a[i]+256*a[i+1]+65536*a[i+2];
function concat(parts){
 const out=new Uint8Array(parts.reduce((n,a)=>n+a.length,0));let off=0;
 for(const p of parts){out.set(p,off);off+=p.length}return out;
}
const crcTable=Uint32Array.from({length:256},(_,i)=>{
 for(let n=0;n<8;n++)i=(i&1)?(0xedb88320^(i>>>1)):i>>>1;return i;
});
const crc=(b,s,n)=>{let c=0xffffffff;for(let i=s;i<s+n;i++)c=crcTable[(c^b[i])&255]^(c>>>8);return (c^0xffffffff)>>>0;};
function png(a){
 if(a.length<45||![137,80,78,71,13,10,26,10].every((v,i)=>a[i]===v))return null;
 const d=new DataView(a.buffer,a.byteOffset,a.byteLength),parts=[a.slice(0,8)];let p=8,w=0,h=0,started=false,ended=false,palette=false,transparent=false,color=-1,count=0;
 while(p<a.length&&++count<=3000){
  if(p+12>a.length)return null;
  const size=d.getUint32(p),name=four(a,p+4),q=p+12+size;
  if(q>a.length||! /^[A-Za-z]{4}$/.test(name)||crc(a,p+4,4+size)!==d.getUint32(p+8+size))return null;
  if(p===8){
   if(name!=='IHDR'||size!==13)return null;
   w=d.getUint32(p+8);h=d.getUint32(p+12);color=a[p+17];
   const depth=a[p+16],valid={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};
   if(!bounds(w,h)||!valid[color]?.includes(depth)||a[p+18]||a[p+19]||a[p+20]>1)return null;
   parts.push(a.slice(p,q));
  }else if(name==='PLTE'){
   if(started||palette||transparent||[0,4].includes(color)||!size||size>768||size%3)return null;
   palette=true;parts.push(a.slice(p,q));
  }else if(name==='tRNS'){
   if(started||transparent||!size||![0,2,3].includes(color)||(color===0&&size!==2)||(color===2&&size!==6)||(color===3&&(!palette||size>256)))return null;
   transparent=true;parts.push(a.slice(p,q));
  }else if(name==='IDAT'){
   if(ended||(color===3&&!palette))return null;
   started=true;parts.push(a.slice(p,q));
  }else if(name==='IEND'){
   if(!started||size||q!==a.length)return null;
   parts.push(a.slice(p,q));return {w,h,bytes:concat(parts)};
  }else{
   if(/^(IHDR|acTL|fcTL|fdAT)$/.test(name)||name[0]===name[0].toUpperCase())return null;
   if(started)ended=true;
  }
  p=q;
 }
 return null;
}
function jpeg(a){
 if(a.length<24||a[0]!==255||a[1]!==216)return null;
 let p=2,w=0,h=0,sawScan=false,count=0; const parts=[a.slice(0,2)];
 const allowed=new Set([192,194,196,219,221,218]);
 while(p<a.length&&++count<=1000){
  const start=p;
  if(a[p++]!==255)return null;
  while(a[p]===255)p++;
  const type=a[p++];
  if(type===217){
   if(p!==a.length||!sawScan||!bounds(w,h))return null;
   parts.push(Uint8Array.of(255,217));return {w,h,bytes:concat(parts)};
  }
  if(p+2>a.length)return null;
  const size=u16(a,p),q=p+size;
  if(size<2||q>a.length)return null;
  if(type>=224&&type<=239||type===254){p=q;continue;} // strip APP/EXIF/ICC/COM
  if(!allowed.has(type))return null;
  if(type===192||type===194){
   if(w||size<11||a[p+2]!==8)return null;
   h=u16(a,p+3);w=u16(a,p+5);const n=a[p+7];
   if(!bounds(w,h)||![1,3].includes(n)||size!==8+n*3)return null;
  }
  if(type===221&&size!==4)return null;
  parts.push(a.slice(start,q));p=q;
  if(type===218){
   if(!w||size<8||size!==6+2*a[q-size+2])return null;
   sawScan=true;const off=p;
   while(p<a.length){
    if(a[p++]!==255)continue;
    if(a[p]===0||a[p]>=208&&a[p]<=215){p++;continue;}
    p--;break;
   }
   if(p<=off||p>=a.length)return null;
   parts.push(a.slice(off,p));
  }
 }
 return null;
}
function webp(a){
 if(a.length<24||four(a,0)!=='RIFF'||four(a,8)!=='WEBP')return null;
 const d=new DataView(a.buffer,a.byteOffset,a.byteLength);
 if(d.getUint32(4,true)+8!==a.length)return null;
 const parts=[];let p=12,w=0,h=0,canvas=null,vp8x=null,alpha=null,kind='',count=0;
 while(p<a.length&&++count<=60){
  if(p+8>a.length)return null;
  const name=four(a,p),size=d.getUint32(p+4,true),s=p+8,q=s+size+(size%2);
  if(q>a.length||(size%2&&a[q-1]!==0))return null;
  if(name==='VP8X'){
   if(p!==12||size!==10||(a[s]&0xc3)!==0||a[s+1]||a[s+2]||a[s+3])return null;
   canvas=[u24le(a,s+4)+1,u24le(a,s+7)+1];if(!bounds(...canvas))return null;
   vp8x=a.slice(p,q);
  }else if(name==='ALPH'){
   if(!vp8x||alpha||kind||size<2)return null;
   alpha=a.slice(p,q);
  }else if(name==='VP8 '){
   if(kind||size<11||(a[s]&1)||a[s+3]!==157||a[s+4]!==1||a[s+5]!==42)return null;
   w=d.getUint16(s+6,true)&16383;h=d.getUint16(s+8,true)&16383;kind=name;parts.push(a.slice(p,q));
  }else if(name==='VP8L'){
   if(kind||alpha||size<6||a[s]!==47)return null;
   const dims=d.getUint32(s+1,true);if(dims>>>29)return null;
   w=1+(dims&16383);h=1+((dims>>>14)&16383);kind=name;parts.push(a.slice(p,q));
  }else if(!['ICCP','EXIF','XMP '].includes(name)||!vp8x)return null;
  p=q;
 }
 if(p!==a.length||!kind||!bounds(w,h)||(canvas&&(canvas[0]!==w||canvas[1]!==h)))return null;
 if(vp8x){vp8x[8]&=0x10;if(alpha)vp8x[8]|=0x10;parts.unshift(vp8x,...(alpha?[alpha]:[]));}
 const out=concat([a.slice(0,12),...parts]);new DataView(out.buffer).setUint32(4,out.length-8,true);
 return {w,h,bytes:out};
}
export function canonicalImage(a,type){
 if(!(a instanceof Uint8Array)||a.length<24||a.length>MAX||!mimeSet.has(type))return null;
 try{return ({'image/jpeg':jpeg,'image/png':png,'image/webp':webp}[type])(a)}catch{return null}
}
const noCache={'cache-control':'private, no-store, max-age=0',pragma:'no-cache','referrer-policy':'no-referrer',
 'x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow, noarchive','x-frame-options':'DENY',
 'cross-origin-resource-policy':'same-origin','content-security-policy':"default-src 'none'; frame-ancestors 'none'; sandbox"};
const reply=(code,result)=>Response.json(result,{status:code,headers:noCache});
const bad=()=>reply(400,{error:'invalid_request'});
const denied=()=>reply(401,{error:'sign_in_required'});
const unavailable=()=>reply(503,{error:'media_unavailable'});
const missing=()=>reply(404,{error:'media_not_found'});
const fileName=(f,mime)=>{
 const stem=f.normalize('NFKD').replace(/\.[^.]+$/,'').replace(/[^A-Za-z0-9._ -]+/g,'_').replace(/\.{2,}/g,'_').trim().replace(/^[^A-Za-z0-9]+/,'').slice(0,110)||'image';
 return stem+({ 'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp' }[mime]);
};
const safeText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&! /[\u0000-\u001f\u007f]/.test(v);
const validAsset=a=>Boolean(a&&uuid.test(a.id)&&['pending','ready','archived'].includes(a.state)&&mimeSet.has(a.mime)
 &&Number.isSafeInteger(a.size)&&a.size>=24&&a.size<=MAX&&bounds(a.width,a.height)&&typeof a.filename==='string'&&filenamePattern.test(a.filename)
 &&safeText(a.alt,180)&&safeText(a.credit,220)&&rightsSet.has(a.rights)&&validDate(a.createdAt)&&validDate(a.updatedAt)
 &&Number.isSafeInteger(a.references)&&a.references>=0);
const validDate=d=>typeof d==='string'&&d.length<=48&&Number.isFinite(Date.parse(d));
const asset=a=>({id:a.id,state:a.state,mime:a.mime,size:a.size,width:a.width,height:a.height,filename:a.filename,
 alt:a.alt,credit:a.credit,rights:a.rights,createdAt:a.createdAt,updatedAt:a.updatedAt,references:a.references});
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),i=>i.toString(16).padStart(2,'0')).join('');
async function bounded(request,limit){
 const n=request.headers.get('content-length');
 if(n!==null&&(!/^\d+$/.test(n)||Number(n)>limit)||!request.body)return null;
 const reader=request.body.getReader();let all=[],size=0,done=false,timer;
 const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error()),5000)});
 try{
  while(true){const m=await Promise.race([reader.read(),deadline]);if(m.done){done=true;break;}size+=m.value.length;if(size>limit)return null;all.push(m.value);}
  return concat(all);
 }catch{return null}finally{clearTimeout(timer);if(!done)void reader.cancel().catch(()=>{});reader.releaseLock();}
}
function inputKeys(body,...keys){return body&&Object.getPrototypeOf(body)===Object.prototype&&Object.keys(body).length===keys.length&&keys.every(p=>Object.hasOwn(body,p));}
function failure(r){
 if(r.status===401||r.status===403||r.code==='42501')return denied();
 if(r.code==='22023'||r.code==='23514'||r.code==='23502')return bad();
 return unavailable();
}
function checkResult(r){
 if(!r.ok)return failure(r);
 if(r.data===null)return missing();
 const flag=r.data?.error;
 if(['media_stale','media_in_use','media_quota','media_archived'].includes(flag))return reply(409,{error:flag});
 if(!validAsset(r.data))return unavailable();
 return null;
}
async function verifiedBytes(b,record,digest){
 if(!b||b.length!==record.size||await hash(b)!==digest)return null;
 const canonical=canonicalImage(b,record.mime);
 if(!canonical||canonical.bytes.length!==b.length||canonical.w!==record.width||canonical.h!==record.height||await hash(canonical.bytes)!==digest)return null;
 return b;
}
async function existingBytes(bucket,key,record,digest){
 const object=await bucket.get(key);
 if(!object||object.size!==record.size)return null;
 return verifiedBytes(new Uint8Array(await object.arrayBuffer()),record,digest);
}
// rpc(name, params) is provided by the owner worker: pinned provider, verified
// current owner token only. All RPCs also recheck membership/AAL2 in PostgreSQL.
export async function handleOwnerMedia(request,env,{origin,session,rpc,checkedBearer=false,browserInline=false}){
 const u=new URL(request.url), op=u.pathname.slice('/__owner-api/'.length);
 if(!isOwnerMediaAction(op)||env?.AGRY_OWNER_MEDIA_ENABLE!=='1'||env?.AGRY_OWNER_SESSION_ENABLE!=='1'||u.origin!==origin
   ||u.search||u.hash||request.method!=='POST')return missing();
 // The browser reuses only the file-validation logic through an in-memory
 // call. Its actual network calls still go through the pinned, owner-only DB
 // RPCs. The server never sets browserInline for any incoming HTTP request.
 if(!browserInline&&(request.headers.get('origin')!==origin||request.headers.get('x-agry-owner-request')!=='1'||(request.headers.has('authorization')&&!checkedBearer)||
   request.headers.has('sec-fetch-site')&&request.headers.get('sec-fetch-site')!=='same-origin'))return reply(403,{error:'denied'});
 if(session?.phase!=='inbox'||session?.claims?.aal!=='aal2'||!uuid.test(session?.claims?.sub||''))return denied();
 const bucket=env.AGRY_OWNER_MEDIA_BUCKET,mode=env.AGRY_OWNER_MEDIA_STORAGE;
 if(!['r2','supabase-inline'].includes(mode)||browserInline&&mode!=='supabase-inline'||mode==='r2'&&(typeof bucket?.put!=='function'||typeof bucket?.get!=='function')||typeof rpc!=='function')return unavailable();
 const maxUpload=mode==='r2'?MAX:inlineMax;
 const owner=session.claims.sub;
 const db=(n,p)=>rpc('agry_owner_media_'+n,p);
 const keyFor=id=>'quarantine/v1/'+owner+'/'+id;
 const ct=request.headers.get('content-type')||'';
 try{
  if(op==='media-upload'){
   if(!/^multipart\/form-data;\s*boundary=[\x21-\x7e]+$/i.test(ct)||ct.length>160)return bad();
   const gate=await db('list',{p_archived:false,p_limit:1,p_at:null,p_id:null});
   if(!gate.ok)return failure(gate);
   const bytes=await bounded(request,maxUpload+12288);if(!bytes)return reply(413,{error:'media_too_large'});
   const form=await new Response(bytes,{headers:{'content-type':ct}}).formData().catch(()=>null);
   if(!form||Array.from(form).length!==4||!['file','alt','credit','rights'].every(k=>form.getAll(k).length===1))return bad();
   const file=form.get('file'),alt=form.get('alt'),credit=form.get('credit'),rights=form.get('rights');
   if(!file||typeof file==='string'||file.name.length>255||!safeText(alt,180)||!safeText(credit,220)||!rightsSet.has(rights))return bad();
   if(file.size>maxUpload)return reply(413,{error:'media_too_large'});
   const image=canonicalImage(new Uint8Array(await file.arrayBuffer()),file.type);
   if(!image)return reply(415,{error:'media_invalid_image'});
   const digest=await hash(image.bytes);
   const put={p_sha:digest,p_mime:file.type,p_size:image.bytes.length,p_width:image.w,p_height:image.h,
    p_filename:fileName(file.name,file.type),p_alt:alt.trim(),p_credit:credit.trim(),p_rights:rights};
   if(mode==='supabase-inline'){
    const saved=await db('inline_save',{...put,p_payload:payloadText(image.bytes)}),err=checkResult(saved);
    return err||reply(200,{data:asset(saved.data),deduplicated:saved.data.deduplicated===true});
   }
   const reserve=await db('reserve',put),err=checkResult(reserve);
   if(err)return err;
   const a=reserve.data;
   if(a.state==='archived')return reply(409,{error:'media_archived'});
   const k=keyFor(a.id);
   const opts={onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:a.mime,cacheControl:'private, no-store'},sha256:digest};
   if(a.state==='pending'){
    const saved=await bucket.put(k,image.bytes,opts);
    if(!saved&&!await existingBytes(bucket,k,a,digest))return unavailable();
   }else if(!await existingBytes(bucket,k,a,digest)){
    // Never overwrite or silently recreate a recorded ready object.
    return unavailable();
   }
   const ready=await db('finish',{p_id:a.id,p_sha:digest}),readyErr=checkResult(ready);
   if(readyErr)return readyErr;
   if(ready.data.state!=='ready')return unavailable();
   return reply(200,{data:asset(ready.data),deduplicated:a.state==='ready'});
  }
  if(ct.toLowerCase().split(';')[0].trim()!=='application/json')return bad();
  const bytes=await bounded(request,1536);
  if(!bytes)return bad();
  let input;try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{return bad()}
  if(op==='media-list'){
   if(!inputKeys(input,'archived','at','id')||typeof input.archived!=='boolean'||(input.at===null)!==(input.id===null)
     ||input.at!==null&&(!validDate(input.at)||!uuid.test(input.id)))return bad();
   const r=await db('list',{p_archived:input.archived,p_limit:25,p_at:input.at,p_id:input.id});
   if(!r.ok)return failure(r);
   if(!Array.isArray(r.data)||r.data.length>25||!r.data.every(validAsset))return unavailable();
   return reply(200,{data:r.data.slice(0,24).map(asset),more:r.data.length===25});
  }
  if(op==='media-preview'){
   if(!inputKeys(input,'id')||!uuid.test(input.id))return bad();
   const first=await db(mode==='r2'?'read':'inline_read',{p_id:input.id}),err=checkResult(first);if(err)return err;
   if(first.data.state!=='ready'||!sha.test(first.data.sha256))return unavailable();
   const object=mode==='r2'?await existingBytes(bucket,keyFor(first.data.id),first.data,first.data.sha256):
    await verifiedBytes(payloadBytes(first.data.payload),first.data,first.data.sha256);
   if(!object)return unavailable();
   const last=await db('read',{p_id:input.id}),gone=checkResult(last);if(gone)return gone;
   if(last.data.state!=='ready'||last.data.sha256!==first.data.sha256)return unavailable();
   return new Response(object,{headers:{...noCache,'content-type':last.data.mime,'content-disposition':'inline','content-length':String(object.length)}});
  }
  let r;
  if(op==='media-update'){
   if(!inputKeys(input,'id','updatedAt','alt','credit','rights')||!uuid.test(input.id)||!validDate(input.updatedAt)||
     !safeText(input.alt,180)||!safeText(input.credit,220)||!rightsSet.has(input.rights))return bad();
   r=await db('update',{p_id:input.id,p_expected_at:input.updatedAt,p_alt:input.alt.trim(),p_credit:input.credit.trim(),p_rights:input.rights});
  }else {
   if(!inputKeys(input,'id','archived')||!uuid.test(input.id)||typeof input.archived!=='boolean')return bad();
   r=await db('archive',{p_id:input.id,p_archived:input.archived});
  }
  const err=checkResult(r);return err||reply(200,{data:asset(r.data)});
 }catch{return unavailable();}
}
