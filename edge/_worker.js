import {isOwnerMediaAction,handleOwnerMedia} from './owner-media.mjs';
import {adminWebsite,isAdminOrigin,publicOrigin,publicWebsite as publicSite} from '../src/domains.mjs';
// Same-origin owner session gateway. Disabled unless both the cookie-mode UI
// and explicitly configured worker are deployed together.
const project = 'https://qjfjbfwuvwyholifdaon.supabase.co';
const prefix = '/__owner-api/';
const cookie = '__Host-agry_owner_v1';
const marker = 'x-agry-owner-request';
const standardSeconds = 20 * 60;
const pendingSeconds = 5 * 60;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const publishable = /^sb_publishable_[A-Za-z0-9_-]{15,}$/;
const jwt = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const encode = new TextEncoder();
const decode = new TextDecoder('utf-8',{fatal:true});
const workspaceRoles = new Set(['owner', 'editor', 'reviewer']);
const limits = {"team-list":2, "team-invite":512, "team-set-role":512, "team-revoke":128, "site-settings":4500,attach:2600, login:6144, session:2, enroll:2, verify:64, signout:2, page:512, detail:192, metrics:32, "section-release":240, "assembly-read":100,"assembly-save":205120,"assembly-release":240, "cms-list":100,"cms-read":120,"cms-create":900,"cms-save":65000,"cms-release":240, "layout-read":90, "layout-save":205120, "content-read":180, "content-save":6200, "content-prepare":240};
const noCache = {
  'cache-control':'private, no-store, max-age=0',pragma:'no-cache',
  'referrer-policy':'no-referrer','x-content-type-options':'nosniff',
  'x-robots-tag':'noindex, nofollow, noarchive','x-frame-options':'DENY',
  'content-security-policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
};
const liquidate = cookie+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0';
const denied = (clear=true) => answer(401,{error:'sign_in_required'},clear?liquidate:undefined);
const malformed = () => answer(400,{error:'invalid_request'});
const unavailable = (clear=false) => answer(503,{error:'unavailable'},clear?liquidate:undefined);
const answer = (status,data,cookieHeader) => Response.json(data,{
  status,headers:{...noCache,...(cookieHeader?{'set-cookie':cookieHeader}:{})},
});
const nowSeconds = () => Math.floor(Date.now()/1000);
const b64 = a => btoa(String.fromCharCode(...a)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const bytes = s => Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
const plain = x => x && Object.getPrototypeOf(x)===Object.prototype;
const isSubmission = x => typeof x==='string' && /^AGRY-[A-F0-9]{24}$/.test(x);
const isRef = x => typeof x==='string' && x.length===36 && uuid.test(x);
const validToken = x => typeof x==='string' && x.length<=2400 && jwt.test(x);

function readAccess(token) {
  if (!validToken(token)) return null;
  try {
    const claims=JSON.parse(decode.decode(bytes(token.split('.')[1])));
    return plain(claims) && claims.iss===project+'/auth/v1' && (claims.aud==='authenticated'||(Array.isArray(claims.aud)&&claims.aud.length===1&&claims.aud[0]==='authenticated')) &&
      claims.role==='authenticated' && claims.is_anonymous===false && isRef(claims.sub) &&
      isRef(claims.session_id) && Number.isSafeInteger(claims.exp) &&
      ['aal1','aal2'].includes(claims.aal) ? claims : null;
  } catch { return null; }
}

// The protected provider RPC verifies signature, owner status, session and MFA.
function sdkExpiryClaims(token) {
  if (!validToken(token)) return null;
  try {
    const claims=JSON.parse(decode.decode(bytes(token.split('.')[1])));
    return plain(claims)&&claims.aal==='aal2'&&Number.isSafeInteger(claims.exp)?claims:null;
  } catch { return null; }
}

function aad(origin) { return encode.encode(origin+'|'+cookie); }
async function importKey(value) {
  if (typeof value!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(value)) return null;
  const raw=bytes(value);
  return raw.length===32 && b64(raw)===value ?
    crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']) : null;
}
async function openCookie(request,key,origin,now,sdkAttach=false) {
  const header=request.headers.get('cookie');
  if (!header||header.length>8192) return null;
  const matching=header.split(';').map(part=>part.trim())
    .filter(part=>part.slice(0,part.indexOf('='))===cookie);
  if (matching.length!==1) return null;
  const value=matching[0].slice(cookie.length+1).split('.');
  if (value.length!==3|| value[0]!=='1'|| !/^[A-Za-z0-9_-]{16}$/.test(value[1]) ||
      !/^[A-Za-z0-9_-]{30,3600}$/.test(value[2])) return null;
  try {
    const serialized=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(value[1]),additionalData:aad(origin)},key,bytes(value[2]));
    const owner=JSON.parse(decode.decode(serialized));
    const claims=sdkAttach?sdkExpiryClaims(owner?.token):readAccess(owner?.token);
    if (!plain(owner)||!claims||!Number.isSafeInteger(owner.expires)|| owner.expires<=now ||
        owner.expires>claims.exp|| (!['start','challenge','inbox'].includes(owner.phase)) ||
        (owner.phase==='inbox'?claims.aal!=='aal2':claims.aal!=='aal1') ||
        (owner.phase==='challenge'?!isRef(owner.factor):owner.factor!==null)) return null;
    return { ...owner, claims };
  } catch { return null; }
}
async function seal(owner,key,origin) {
  const data=encode.encode(JSON.stringify(owner));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(origin)},key,data));
  const value='1.'+b64(iv)+'.'+b64(encrypted);
  if (value.length>3600) throw Error('Cookie exceeds review limit');
  // Session cookie: no persistent lifetime; signed payload has fixed hard expiry.
  return cookie+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict';
}
async function body(request,limit) {
  if (!request.body||request.headers.get('content-type')?.split(';',1)[0].trim().toLowerCase()!=='application/json') return null;
  const length=request.headers.get('content-length');
  if (length!==null&&(!/^\d+$/.test(length)||Number(length)>limit)) return null;
  const reader=request.body.getReader();
  const chunks=[];
  let done=false,size=0,timer;
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error()),3000);});
  try {
    while (true) {
      const part=await Promise.race([reader.read(),timeout]);
      if (part.done){done=true;break;}
      size+=part.value.length;
      if (size>limit) return null;
      chunks.push(part.value);
    }
    const input=new Uint8Array(size);
    let offset=0;
    for (const chunk of chunks){input.set(chunk,offset);offset+=chunk.length;}
    const parsed=JSON.parse(decode.decode(input));
    return plain(parsed)?parsed:null;
  } catch { return null; }
  finally {
    clearTimeout(timer);
    if (!done) void reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}
const keys = (o,...shape) => Object.keys(o).length===shape.length && shape.every(k=>Object.hasOwn(o,k));
const code = x => typeof x==='string' && /^[0-9]{6}$/.test(x);
function authFault(status) { return [401,403].includes(status); }
function fixtureClock(now) { return Number.isSafeInteger(now) && now>0; }

function projectRows(data,detail=false) {
  if (!Array.isArray(data)||data.length>(detail?1:21)) throw Error();
  const safeFields = ['name','email','phone','track','category','age','location','stage','landAccess','growingSize','priorities',
    'bottleneck','organization','role','partnershipType','cohortScale','meetingFormat','message'];
  return data.map(r=>{
    if (!plain(r)||!isSubmission(r.reference)||
       !['contact','registration','partnership'].includes(r.kind)||
       typeof r.received_at!=='string'||!Number.isFinite(Date.parse(r.received_at))) throw Error();
    const out={reference:r.reference,kind:r.kind,received_at:r.received_at};
    if (!detail) return out;
    if (typeof r.privacy_notice_version!=='string'||r.privacy_notice_version.length>100||
        !plain(r.fields)) throw Error();
    out.privacy_notice_version=r.privacy_notice_version;
    out.fields={};
    for (const k of safeFields) {
      const v=r.fields[k];
      if (typeof v==='string'&&v.length<=8000) out.fields[k]=v;
      if (Array.isArray(v)&&v.length<=50&&v.every(x=>typeof x==='string'&&x.length<=256)) out.fields[k]=v;
    }
    return out;
  });
}

function metricsProjection(data,days){
  const count=x=>Number.isSafeInteger(x)&&x>=0;
  const totals=data?.totals;
  if (!plain(data)||data.scope!=='real-submissions-only'||data.days!==days||
      !plain(totals)||!['all','contact','registration','partnership'].every(k=>count(totals[k]))||
      totals.all!==totals.contact+totals.registration+totals.partnership||
      !Array.isArray(data.series)||data.series.length!==days) throw Error();
  let previous=null,sum=0;
  const series=data.series.map(row=>{
    if(!plain(row)||!count(row.total)||typeof row.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(row.date))throw Error();
    const date=new Date(row.date+'T00:00:00Z');
    const time=date.getTime();
    if(!Number.isFinite(time)||date.toISOString().slice(0,10)!==row.date||
       (previous!==null&&time!==previous+86400000))throw Error();
    previous=time;sum+=row.total;
    if(!Number.isSafeInteger(sum))throw Error();
    return {date:row.date,total:row.total};
  });
  if(sum!==totals.all)throw Error();
  return {scope:data.scope,days,totals:{all:totals.all,contact:totals.contact,
    registration:totals.registration,partnership:totals.partnership},series};
}

const contentSections={home:['hero','programmes'],camps:['hero','tracks'],summit:['hero','agenda'],corporate:['hero','enterprise']};
const contentFields={eyebrow:140,heading:160,body:900,linkLabel:80,linkPath:9};
function validContentTarget(p,s){return Object.hasOwn(contentSections,p)&&contentSections[p].includes(s);}
function projectContentInput(value,page,section){
  if(!keys(value,...Object.keys(contentFields)))return null;
  for(const [field,maximum] of Object.entries(contentFields)){
    if(typeof value[field]!=='string'||Array.from(value[field]).length>maximum||
       /[<>\u0000-\u001f\u007f]/u.test(value[field]))return null;
  }
  if(!value.heading.trim())return null;
  if(page==='home'&&section==='hero'){
    if(!value.linkLabel.trim()||!Object.hasOwn(contentSections,value.linkPath))return null;
  }else if(value.linkLabel!==''||value.linkPath!=='')return null;
  if(['tracks','agenda'].includes(section)&&value.body!=='')return null;
  return Object.fromEntries(Object.keys(contentFields).map(k=>[k,value[k]]));
}
function contentReply(value,page,section,release){
  const content=projectContentInput(value?.content,page,section);
  const expectedLink=page==='home'&&section==='hero';
  const expectedBody=!['tracks','agenda'].includes(section);
  if(!content||value.page!==page||value.section!==section||
     !Number.isInteger(value.revision)||value.revision<0||
     value.hasLink!==expectedLink||value.hasBody!==expectedBody||
     typeof value.prepared!=='boolean'||typeof value.canPrepare!=='boolean')throw Error('Unexpected content response');
  return {page,section,revision:value.revision,hasBody:expectedBody,hasLink:expectedLink,
    canPrepare:release&&value.canPrepare,prepared:value.prepared,content,
    ...(value.publishedRevision===null||Number.isSafeInteger(value.publishedRevision)&&value.publishedRevision>=0?{publishedRevision:value.publishedRevision}:{})};
}
export function createOwnerGateway({fetchProvider=fetch, clock=nowSeconds}={}) {
  return async function handle(request,env) {
    const uri=new URL(request.url);
    const origin=uri.origin;
    if (!uri.pathname.startsWith(prefix)) return null;
    const op=uri.pathname.slice(prefix.length);
    const attachMode=env?.AGRY_OWNER_SESSION_MODE==='sdk-attach';
    const media=isOwnerMediaAction(op);
    if ((op==='attach'&&!attachMode)||(attachMode&&['login','enroll','verify'].includes(op))||
        (!Object.hasOwn(limits,op)&&!media)||(media&&env?.AGRY_OWNER_MEDIA_ENABLE!=='1')||!isAdminOrigin(origin)|| uri.search||uri.hash||
        request.method!=='POST'||env?.AGRY_OWNER_SESSION_ENABLE!=='1') {
      return answer(404,{error:'not_found'});
    }
    if (request.headers.get('origin')!==origin||request.headers.get(marker)!=='1'||
        (request.headers.has('sec-fetch-site')&&request.headers.get('sec-fetch-site')!=='same-origin')||
        (!media&&request.headers.has('authorization'))) return answer(403,{error:'denied'});
    const providerKey=env.AGRY_OWNER_SUPABASE_PUBLISHABLE_KEY;
    if (typeof providerKey!=='string'||!publishable.test(providerKey)) return unavailable();
    try {
      const key=await importKey(env.AGRY_OWNER_SESSION_KEY);
      const now=clock();
      if (!key||!fixtureClock(now)) return unavailable();
      const upstream=async(method,path,token,body,showCode=false)=>{
        const res=await fetchProvider(project+path,{
          method,headers:{apikey:providerKey,accept:'application/json',
            ...(path.startsWith('/auth/v1/')?{'x-supabase-api-version':'2024-01-01'}:{}),
            ...(token?{authorization:'Bearer '+token}:{}),
            ...(body?{'content-type':'application/json'}:{})},
          ...(body?{body:JSON.stringify(body)}:{}),redirect:'error',
          signal:AbortSignal.timeout(8000),
        });
        let data=null;
        if (res.ok&&res.status!==204) data=await res.json();
        const rawCode=showCode&&!res.ok?(await res.json().catch(()=>null))?.code:null;
        const code=typeof rawCode==='string'&&/^[A-Z0-9]{5}$/.test(rawCode)?rawCode:null;
        return {status:res.status,ok:res.ok,data,code};
      };
      const eligibility=token=>upstream('POST','/rest/v1/rpc/agry_may_enroll_workspace_mfa',token,{});
      const workspaceRole=token=>upstream('POST','/rest/v1/rpc/agry_workspace_role',token,{});
      const page=(token,params)=>upstream('POST','/rest/v1/rpc/agry_owner_inbox_page',token,params);
      const requestOwner=()=>openCookie(request,key,origin,now,attachMode);
      if(media){
        const header=request.headers.get('authorization');
        const sessionCookie=await requestOwner();
        if(header!==null&&(!attachMode||env.AGRY_OWNER_MEDIA_BEARER_ENABLE!=='1'||sessionCookie||
          !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(header)||header.length>2407))
          return answer(403,{error:'denied'});
        if(!sessionCookie&&header===null)
          return answer(401,{error:'owner_cookie_missing'});
        const token=sessionCookie?.token??header.slice(7);
        // Decoded claims only reject invalid input; the pinned provider and
        // every Media RPC independently verify the signature and current MFA.
        const claims=attachMode?sdkExpiryClaims(token):readAccess(token);
        if(!claims||!isRef(claims.sub)||claims.aal!=='aal2'||claims.exp<=now||sessionCookie&&sessionCookie.phase!=='inbox')
          return denied(false);
        const session={phase:'inbox',token,claims};
        return handleOwnerMedia(request,env,{origin,session,checkedBearer:header!==null,rpc:(name,params)=>{
          if(!/^agry_owner_media_(list|read|update|archive|inline_save|inline_read|reserve|finish)$/.test(name))
            return {ok:false,status:400};
          return upstream('POST','/rest/v1/rpc/'+name,session.token,params,true);
        }});
      }
      const input=await body(request,limits[op]);
      if (!input) return malformed();
      const setOwner=async (owner,role)=>answer(200,{phase:owner.phase,...(owner.phase==='inbox'?{expires:owner.expires,role}:{} )},
        await seal(owner,key,origin));
      if(op==='attach'){
        if(!keys(input,'accessToken')||!validToken(input.accessToken))return malformed();
        const token=input.accessToken, claims=sdkExpiryClaims(token);
        if(!claims||claims.exp<=now) return denied(false);
        // Never grant authority based on unverified decoded claims. The only
        // authenticating action here is the provider/PostgREST protected RPC.
        const allowed=await workspaceRole(token);
        if(!allowed.ok)return authFault(allowed.status)?denied(false):unavailable();
        if(!workspaceRoles.has(allowed.data))return denied();
        return setOwner({phase:'inbox',factor:null,token,expires:Math.min(now+standardSeconds,claims.exp)},allowed.data);
      }
      if (op==='login'){
        if (!keys(input,'email','password')||typeof input.email!=='string'||input.email.length>254||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)||typeof input.password!=='string'||
            !input.password.length||input.password.length>1024) return malformed();
        const sign=await upstream('POST','/auth/v1/token?grant_type=password',null,input);
        if (!sign.ok) return sign.status===429?answer(429,{error:'try_later'},liquidate):
          sign.status>=500?unavailable(true):denied();
        const token=sign.data?.access_token;
        const claims=readAccess(token);
        if (!claims||claims.aal!=='aal1'||claims.exp<=now) return denied();
        const allowed=await eligibility(token);
        if (!allowed.ok||allowed.data!==true) return allowed.status>=500?unavailable(true):denied();
        const user=await upstream('GET','/auth/v1/user',token);
        if (!user.ok||user.data?.id!==claims.sub) return user.status>=500?unavailable(true):denied();
        const factor=user.data?.factors?.find?.(f=>f.factor_type==='totp'&&f.status==='verified'&&isRef(f.id));
        return setOwner({ phase:factor?'challenge':'start',token,factor:factor?.id??null,
          expires:Math.min(now+pendingSeconds,claims.exp) });
      }
      const session=await requestOwner();
      if (op==='signout'){
        if (!keys(input)) return malformed();
        if (!session) return answer(200,{phase:'login',revoked:false},liquidate);
        try {
          const revoked=await upstream('POST','/auth/v1/logout?scope=local',session.token);
          return answer(revoked.ok?200:503,{phase:'login',revoked:revoked.ok},liquidate);
        } catch { return answer(503,{phase:'login',revoked:false},liquidate); }
      }
      if (!session) return denied();
      if (op==='session'){
        if (!keys(input)) return malformed();
        const check=session.phase==='inbox'?await workspaceRole(session.token):await eligibility(session.token);
        if (!check.ok) return authFault(check.status)?denied():unavailable();
        if (session.phase==='inbox'?!workspaceRoles.has(check.data):check.data!==true) return denied();
        return answer(200,{phase:session.phase,
          ...(session.phase==='inbox'?{expires:session.expires,role:check.data}:{})});
      }
      if (op==='enroll'){
        if (session.phase!=='start'||!keys(input)) return malformed();
        const allowed=await eligibility(session.token);
        if (!allowed.ok||allowed.data!==true) return allowed.status>=500?unavailable():denied();
        const result=await upstream('POST','/auth/v1/factors',session.token,{
          factor_type:'totp',issuer:'AGRYDEV',friendly_name:'AGRYDEV owner '+new Date(now*1000).toISOString().slice(0,19),
        });
        const {id,totp}=result.data??{};
        if (!result.ok||!isRef(id)||typeof totp?.secret!=='string'||
            !/^[A-Z2-7]{16,100}$/.test(totp.secret)||typeof totp?.qr_code!=='string'||
            !totp.qr_code.startsWith('<svg')||totp.qr_code.length>200000)
          return result.status===429?answer(429,{error:'try_later'}):unavailable();
        return answer(200,{phase:'enroll',secret:totp.secret,qr:'data:image/svg+xml;utf-8,'+totp.qr_code},
          await seal({phase:'challenge',token:session.token,factor:id,expires:session.expires},key,origin));
      }
      if (op==='verify'){
        if (session.phase!=='challenge'||!keys(input,'code')||!code(input.code)) return malformed();
        const allowed=await eligibility(session.token);
        if (!allowed.ok||allowed.data!==true) return allowed.status>=500?unavailable():denied();
        const factorPath='/auth/v1/factors/'+session.factor;
        const challenge=await upstream('POST',factorPath+'/challenge',session.token,{factorId:session.factor});
        if (!challenge.ok||!isRef(challenge.data?.id)) return challenge.status===429?
          answer(429,{error:'try_later'}):unavailable();
        const verify=await upstream('POST',factorPath+'/verify',session.token,{
          challenge_id:challenge.data.id,code:input.code,
        });
        if (!verify.ok) return verify.status===429?answer(429,{error:'try_later'}):
          verify.status>=500?unavailable():answer(400,{error:'code_not_verified'});
        const token=verify.data?.access_token;
        const claims=readAccess(token);
        if (!claims||claims.sub!==session.claims.sub||claims.session_id!==session.claims.session_id||claims.aal!=='aal2'||claims.exp<=now) return denied();
        const gate=await workspaceRole(token);
        if (!gate.ok) return authFault(gate.status)?denied():unavailable();
        if(!workspaceRoles.has(gate.data))return denied();
        return setOwner({phase:'inbox',factor:null,token,expires:Math.min(now+standardSeconds,claims.exp)},gate.data);
      }
      if (session.phase!=='inbox') return denied(false);
      if(op.startsWith('team-')){
        const invite=op==='team-invite';
        const change=op==='team-set-role';
        const expected=invite?['email','role']:change?['p_email','p_role']:op==='team-revoke'?['p_user_id']:[];
        if(!keys(input,...expected))return malformed();
        if(invite||change){
          const email=invite?input.email:input.p_email;
          const role=invite?input.role:input.p_role;
          if(typeof email!=='string'||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||
            !['editor','reviewer'].includes(role))return malformed();
        }
        if(op==='team-revoke'&&!isRef(input.p_user_id))return malformed();
        const path=invite?'/functions/v1/agry-team-invite':'/rest/v1/rpc/agry_team_'+{
          'team-list':'list','team-set-role':'set_role','team-revoke':'revoke'
        }[op];
        const result=await upstream('POST',path,session.token,input,true);
        if(!result.ok){
          if(authFault(result.status))return answer(403,{error:'denied'});
          if(result.status===429)return answer(429,{error:'try_later'});
          if(result.status<500)return answer(result.status,{error:'team_request_failed'});
          return unavailable();
        }
        return answer(200,{data:result.data});
      }
      if(op==='site-settings'){
        if(env.AGRY_OWNER_CMS_ENABLE!=='1')return answer(404,{error:'not_found'});
        const mode=input.p_action;
        const fields=mode==='read'?['p_scope','p_action']:mode==='save'?['p_scope','p_action','p_revision','p_data']:['p_scope','p_action','p_revision'];
        if(!['read','save','publish'].includes(mode)||!keys(input,...fields)||typeof input.p_scope!=='string'||input.p_scope.length>85)return malformed();
        const result=await upstream('POST','/rest/v1/rpc/agry_owner_settings',session.token,input,true);
        if(!result.ok)return authFault(result.status)?denied():result.code==='22023'?malformed():unavailable();
        if(result.data?.status==='conflict')return answer(409,{error:'revision_conflict'});
        if(result.data?.scope!==input.p_scope||!Number.isSafeInteger(result.data.revision))return unavailable();
        return answer(200,{data:result.data});
      }
      if(op.startsWith('assembly-')){
        if(env.AGRY_OWNER_ASSEMBLY_ENABLE!=='1')return answer(404,{error:'not_found'});
        const operation=op.slice(9);
        const fields=operation==='read'?['p_page']:operation==='save'?['p_page','p_expected_revision','p_draft']:['p_page','p_expected_revision','p_action'];
        if(!keys(input,...fields)||!Object.hasOwn(contentSections,input.p_page)||
           (operation!=='read'&&(!Number.isSafeInteger(input.p_expected_revision)||input.p_expected_revision<0||input.p_expected_revision>=2147483647))||
           (operation==='save'&&input.p_draft!==null&&!Array.isArray(input.p_draft))||
           (operation==='release'&&!['publish','reset'].includes(input.p_action)))return malformed();
        const result=await upstream('POST','/rest/v1/rpc/agry_owner_assembly_'+operation,session.token,input,true);
        if(!result.ok)return authFault(result.status)?denied():result.code==='22023'?malformed():unavailable();
        if(result.data?.status==='conflict')return answer(409,{error:'revision_conflict'});
        const {page,revision,draft,publishedRevision,published}=result.data||{};
        if(page!==input.p_page||!Number.isSafeInteger(revision)||revision<0||
          (draft!==null&&!Array.isArray(draft))||(published!==null&&!Array.isArray(published)))return unavailable();
        return answer(200,{data:{page,revision,draft,publishedRevision,published}});
      }
      if(op==='section-release'){
        if(env.AGRY_OWNER_CMS_ENABLE!=='1')return answer(404,{error:'not_found'});
        if(!keys(input,'p_page','p_section','p_expected_revision','p_action')||
           !validContentTarget(input.p_page,input.p_section)||!['publish','reset'].includes(input.p_action)||
           !Number.isInteger(input.p_expected_revision)||input.p_expected_revision<0||input.p_expected_revision>=2147483647)
          return malformed();
        const result=await upstream('POST','/rest/v1/rpc/agry_owner_section_release',session.token,input,true);
        if(!result.ok)return authFault(result.status)?denied():result.code==='22023'?malformed():unavailable();
        if(result.data?.status==='conflict')return answer(409,{error:'revision_conflict'});
        const data=contentReply(result.data,input.p_page,input.p_section,false);
        const publishedRevision=result.data.publishedRevision;
        if(publishedRevision!==null&&(!Number.isSafeInteger(publishedRevision)||publishedRevision<0))return unavailable();
        return answer(200,{data:{...data,publishedRevision}});
      }
      if(op.startsWith('cms-')){
        if(env.AGRY_OWNER_CMS_ENABLE!=='1')return answer(404,{error:'not_found'});
        const mode=op.slice(4);
        const expected={
         list:['p_kind'],read:['p_id'],create:['p_kind','p_slug','p_title'],
         save:['p_id','p_expected_revision','p_title','p_excerpt','p_body'],
         release:['p_id','p_expected_revision','p_action'],
        }[mode];
        if(!expected||!keys(input,...expected)||
          (Object.hasOwn(input,'p_kind')&&!cmsKind(input.p_kind))||
          (Object.hasOwn(input,'p_id')&&!isRef(input.p_id))||
          (Object.hasOwn(input,'p_slug')&&!cmsSlug(input.p_slug))||
          (Object.hasOwn(input,'p_title')&&(!boundedText(input.p_title,140)||!input.p_title.trim()))||
          (Object.hasOwn(input,'p_excerpt')&&!boundedText(input.p_excerpt,360))||
          (Object.hasOwn(input,'p_body')&&!boundedText(input.p_body,12000))||
          (Object.hasOwn(input,'p_expected_revision')&&(!Number.isInteger(input.p_expected_revision)||
             input.p_expected_revision<0||input.p_expected_revision>=2147483647))||
          (Object.hasOwn(input,'p_action')&&!['publish','unpublish','restore'].includes(input.p_action)))
          return malformed();
        const result=await upstream('POST','/rest/v1/rpc/agry_owner_cms_'+mode,session.token,input,true);
        if(!result.ok){
          if(authFault(result.status))return denied();
          if(result.code==='23505')return answer(409,{error:'slug_conflict'});
          if(result.code==='22023')return malformed();
          return unavailable();
        }
        if(result.data?.status==='conflict')return answer(409,{error:'revision_conflict'});
        const value=result.data;
        if(mode==='list'&&!Array.isArray(value))return unavailable();
        if(mode!=='list'&&(!plain(value)||!Object.hasOwn(value,'id')))return unavailable();
        return answer(200,{data:value});
      }
      if (op==='layout-read'||op==='layout-save'){
        if(env.AGRY_OWNER_LAYOUT_ENABLE!=='1')return answer(404,{error:'not_found'});
        const save=op==='layout-save';
        if(!keys(input,'p_page',...(save?['p_expected_revision','p_layout']:[]))||
          !Object.hasOwn(contentSections,input.p_page)||(save&&
           (!Number.isInteger(input.p_expected_revision)||input.p_expected_revision<0||input.p_expected_revision>=2147483647||
            !plain(input.p_layout)||input.p_layout.version!==1||!Array.isArray(input.p_layout.rows))))
          return malformed();
        const result=await upstream('POST','/rest/v1/rpc/agry_owner_layout_'+(save?'save':'read'),session.token,input,true);
        if(!result.ok)return authFault(result.status)?denied():result.code==='22023'?malformed():unavailable();
        if(save&&result.data?.status==='conflict')return answer(409,{error:'revision_conflict'});
        const value=result.data;
        if(value?.page!==input.p_page||!Number.isInteger(value.revision)||value.revision<0||
           !plain(value.layout)||value.layout.version!==1||!Array.isArray(value.layout.rows))
          return unavailable();
        return answer(200,{data:{page:value.page,revision:value.revision,layout:value.layout}});
      }
      if (op.startsWith('content-')){
        if(env.AGRY_OWNER_CONTENT_ENABLE!=='1')return answer(404,{error:'not_found'});
        const mode=op.slice('content-'.length);
        const release=env.AGRY_OWNER_CONTENT_RELEASE_ENABLE==='1';
        const expected=['p_page','p_section',...(mode==='read'?[]:['p_expected_revision']),...(mode==='save'?['p_content']:[])];
        if(!keys(input,...expected)||!validContentTarget(input.p_page,input.p_section)||
            (mode!=='read'&&(!Number.isInteger(input.p_expected_revision)||input.p_expected_revision<0||
             input.p_expected_revision>=2147483647)))return malformed();
        if(mode==='prepare'&&!release)return answer(423,{error:'release_disabled'});
        if(mode==='save'){
          const clean=projectContentInput(input.p_content,input.p_page,input.p_section);
          if(!clean)return malformed();
          input.p_content=clean;
        }
        const result=await upstream('POST','/rest/v1/rpc/agry_owner_content_'+mode,session.token,input);
        if(!result.ok)return authFault(result.status)?denied():unavailable();
        if(result.data?.status==='conflict'&&mode!=='read')return answer(409,{error:'revision_conflict'});
        return answer(200,{data:contentReply(result.data,input.p_page,input.p_section,release)});
      }
      if (op==='metrics'){
        if (!keys(input,'p_days')||![7,30,90].includes(input.p_days)) return malformed();
        const result=await upstream('POST','/rest/v1/rpc/agry_owner_overview_metrics',session.token,input);
        if (!result.ok) return authFault(result.status)?denied():unavailable();
        return answer(200,{data:metricsProjection(result.data,input.p_days)});
      }
      if (op==='page'){
        if (keys(input,'p_limit')) Object.assign(input,{p_kind:null,p_before_received_at:null,p_before_reference:null});
        if (!keys(input,'p_limit','p_kind','p_before_received_at','p_before_reference') ||
            !Number.isInteger(input.p_limit)||input.p_limit<1||input.p_limit>21||
            ![null,'contact','registration','partnership'].includes(input.p_kind)||
            ((input.p_before_received_at===null)!==(input.p_before_reference===null))||
            (input.p_before_received_at!==null&&
              (typeof input.p_before_received_at!=='string'||input.p_before_received_at.length>60||
               !Number.isFinite(Date.parse(input.p_before_received_at))||
               !isSubmission(input.p_before_reference)))) return malformed();
        const result=await page(session.token,input);
        if (!result.ok) return authFault(result.status)?denied():unavailable();
        return answer(200,{data:projectRows(result.data)});
      }
      if (!keys(input,'p_reference')||!isSubmission(input.p_reference)) return malformed();
      const result=await upstream('POST','/rest/v1/rpc/agry_owner_inbox_detail',session.token,input);
      if (!result.ok) return authFault(result.status)?denied():unavailable();
      return answer(200,{data:projectRows(result.data,true)});
    } catch { return unavailable(op==='signout'); }
  };
}

const cmsKind=kind=>kind==='page'||kind==='post';
const cmsSlug=text=>typeof text==='string'&&text.length<=80&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text);
const boundedText=(value,len)=>typeof value==='string'&&Array.from(value).length<=len;
async function publicCms(request,env,fetchProvider){
 const uri=new URL(request.url);
 const caller=request.headers.get('origin');
 const output=(status,data)=>Response.json(data,{status,headers:{...noCache,
  ...(caller===publicOrigin?{'access-control-allow-origin':publicOrigin}:{}),vary:'Origin'}});
 if(env.AGRY_PUBLIC_CMS_ENABLE!=='1'||!isAdminOrigin(uri.origin)||request.method!=='GET'||
   (caller&&caller!==publicOrigin))return output(404,{error:'not_found'});
 const kind=uri.searchParams.get('kind'),slug=uri.searchParams.get('slug');
 const sections=kind==='sections';
 if((!sections&&!cmsKind(kind))||(slug!==null&&(!cmsSlug(slug)||sections))||
   uri.searchParams.size!==(slug===null?1:2))return output(400,{error:'invalid_request'});
 const providerKey=env.AGRY_OWNER_SUPABASE_PUBLISHABLE_KEY;
 if(typeof providerKey!=='string'||!publishable.test(providerKey))return output(503,{error:'unavailable'});
 try{
  const r=await fetchProvider(project+'/rest/v1/rpc/'+(sections?'agry_public_sections_read':'agry_public_cms_read'),{
    method:'POST',headers:{apikey:providerKey,'content-type':'application/json',accept:'application/json'},
    body:JSON.stringify(sections?{}:{p_kind:kind,p_slug:slug}),redirect:'error',signal:AbortSignal.timeout(7000)
  });
  if(!r.ok)throw Error();
  const rows=await r.json();
  if(!Array.isArray(rows)||rows.length>(sections?8:slug?1:50))throw Error();
  const data=rows.map(row=>{
   if(!plain(row))throw Error();
   if(sections){
    if(!validContentTarget(row.page,row.section))throw Error();
    const content=projectContentInput(row.content,row.page,row.section);
    if(!content)throw Error();
    return {page:row.page,section:row.section,content};
   }
   if(row.kind!==kind||!cmsSlug(row.slug)||(slug&&slug!==row.slug)||!boundedText(row.title,140)||
     !boundedText(row.excerpt,360)||(slug&&!boundedText(row.body,12000))||
     typeof row.publishedAt!=='string'||!Number.isFinite(Date.parse(row.publishedAt)))throw Error();
   return {kind,slug:row.slug,title:row.title,excerpt:row.excerpt,publishedAt:row.publishedAt,...(slug?{body:row.body}:{})};
  });
  return output(200,{data});
 }catch{return output(503,{error:'unavailable'});}
}
export function createOwnerWorker(options){
const ownerApi=createOwnerGateway(options);
return {async fetch(request,env){
  const response=await ownerApi(request,env);
  if (response) return response;
  const url=new URL(request.url);
  const path=url.pathname;
  if(path==='/public-cms')return publicCms(request,env,options?.fetchProvider??fetch);
  const nav=['GET','HEAD'].includes(request.method);
  const redirect=(to)=>new Response(null,{status:303,headers:{...noCache,location:to}});
  if(path==='/page-preview/'||path==='/page-preview'||path==='/page-preview/index.html'){
    if(!nav||!isAdminOrigin(url.origin)||env.AGRY_OWNER_ASSEMBLY_ENABLE!=='1')return answer(404,{error:'not_found'});
    const page=await env.ASSETS.fetch(request);
    const headers=new Headers(page.headers);
    for(const [name,value] of Object.entries(noCache))headers.set(name,value);
    headers.set('x-frame-options','SAMEORIGIN');
    headers.set('content-security-policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; frame-ancestors 'self'; sandbox allow-scripts; form-action 'none'; base-uri 'none'");
    return new Response(page.body,{status:page.status,headers});
  }
  if(path==='/builder-preview.html'){
    if(!nav||!isAdminOrigin(url.origin)||env.AGRY_OWNER_LAYOUT_ENABLE!=='1')return answer(404,{error:'not_found'});
    const page=await env.ASSETS.fetch(request);
    const headers=new Headers(page.headers);
    for(const [name,value] of Object.entries(noCache))headers.set(name,value);
    headers.set('x-frame-options','SAMEORIGIN');
    headers.set('content-security-policy',"frame-ancestors 'self'; sandbox allow-scripts");
    headers.set('permissions-policy','camera=(), microphone=(), geolocation=()');
    return new Response(page.body,{status:page.status,headers});
  }
  if (nav&&path==='/'&&isAdminOrigin(url.origin)) return redirect(url.origin===adminWebsite?'/login/':publicSite);
  const dashboard=['/dashboard','/dashboard/','/dashboard/index.html'].includes(path);
  const login=['/login','/login/','/login/index.html','/admin.html','/admin','/admin/'].includes(path);
  const site=['/site','/site/','/site/index.html'].includes(path);
  if (nav&&(dashboard||site)&&isAdminOrigin(url.origin)&&env.AGRY_OWNER_SESSION_MODE!=='sdk-attach') {
    let session=null;
    try {
      if (env.AGRY_OWNER_SESSION_ENABLE==='1') {
        const key=await importKey(env.AGRY_OWNER_SESSION_KEY);
        if (key) session=await openCookie(request,key,url.origin,(options?.clock??nowSeconds)());
      }
    } catch {}
    if (session?.phase!=='inbox') return redirect(site?publicSite:'/login/');
  }
  const page=await env.ASSETS.fetch(request);
  if (!dashboard&&!login&&!site){
    if(env.AGRY_OWNER_ASSEMBLY_ENABLE==='1'&&nav&&path.startsWith('/assets/')&&request.headers.get('origin')==='null'){
      const headers=new Headers(page.headers);headers.set('access-control-allow-origin','*');headers.set('vary','Origin');
      return new Response(page.body,{status:page.status,headers});
    }
    return page;
  }
  const headers=new Headers(page.headers);
  for (const [name,value] of Object.entries(noCache)) headers.set(name,value);
  const connect=env.AGRY_OWNER_SESSION_MODE==='sdk-attach'?"'self' "+project:"'self'";
  const mediaBlob=env.AGRY_OWNER_MEDIA_ENABLE==='1'?' blob:':'';
  headers.set('content-security-policy',
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:"+mediaBlob+"; font-src 'self'; connect-src "+connect+"; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; worker-src 'none'");
  if(site)headers.set('content-security-policy',headers.get('content-security-policy')+'; frame-src '+publicOrigin);
  else{
    const sources=[...(env.AGRY_OWNER_LAYOUT_ENABLE==='1'?[url.origin+'/builder-preview.html']:[]),
      ...(env.AGRY_OWNER_ASSEMBLY_ENABLE==='1'?[url.origin+'/page-preview/']:[])];
    if(sources.length)headers.set('content-security-policy',headers.get('content-security-policy')+'; frame-src '+sources.join(' '));
  }
  return new Response(page.body,{status:page.status,headers});
}};
}
export default createOwnerWorker();
