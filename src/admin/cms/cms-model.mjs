export const cmsLimits=Object.freeze({slug:80,title:140,excerpt:360,body:12000});
const kinds=['page','post'];
const actions=['publish','unpublish','restore'];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const within=(v,n)=>typeof v==='string'&&v.length<=n;
const rev=v=>Number.isSafeInteger(v)&&v>=0;
export const cmsKind=v=>kinds.includes(v);
export const validSlug=v=>within(v,cmsLimits.slug)&&slug.test(v);
export const cmsId=v=>typeof v==='string'&&uuid.test(v);
export const cmsEditable=(v)=>Boolean(v&&within(v.title,cmsLimits.title)&&v.title.trim()&&within(v.excerpt,cmsLimits.excerpt)&&within(v.body,cmsLimits.body));
export function parseRecord(value,kind,full=false){
 if(!value||typeof value!=='object'||Array.isArray(value)||!cmsId(value.id)||!cmsKind(value.kind)||(kind&&value.kind!==kind)||
   !validSlug(value.slug)||!within(value.title,cmsLimits.title)||!value.title.trim()||!rev(value.revision)||
   (value.publishedRevision!==null&&(!rev(value.publishedRevision)||value.publishedRevision>value.revision))||
   typeof value.updatedAt!=='string'||value.updatedAt.length>64||!Number.isFinite(Date.parse(value.updatedAt)))return null;
 const {id,kind:recordKind,slug,title,revision,publishedRevision,updatedAt}=value;
 const row={id,kind:recordKind,slug,title,revision,publishedRevision,updatedAt};
 if(!full)return row;
 return cmsEditable(value)?{...row,excerpt:value.excerpt,body:value.body}:null;
}
const map={list:'agry_owner_cms_list',read:'agry_owner_cms_read',create:'agry_owner_cms_create',save:'agry_owner_cms_save',release:'agry_owner_cms_release'};
export async function cmsCommand(client,op,input,{kind,signal}={}){
 if(!Object.hasOwn(map,op)||!client?.rpc)throw Error('CMS connection unavailable');
 if(op==='release'&&!actions.includes(input?.p_action))throw Error('Unrecognised release action');
 const pending=client.rpc(map[op],input);
 const timeout=AbortSignal.timeout(12000);
 const effectiveSignal=signal?AbortSignal.any([signal,timeout]):timeout;
 const r=await (typeof pending?.abortSignal==='function'?pending.abortSignal(effectiveSignal):pending);
 const status=r?.status??r?.error?.status;
 if(status===409||r?.data?.status==='conflict'||r?.data?.[0]?.status==='conflict')return {conflict:true};
 if(status===401||status===403||['42501','PGRST301','PGRST302'].includes(r?.error?.code))return {auth:true};
 if(r?.error||!r)return {failed:true};
 if(op==='list'){
  if(!Array.isArray(r.data))return {failed:true};
  const records=r.data.map(v=>parseRecord(v,kind));
  if(records.some(x=>!x)||new Set(records.map(x=>x.id)).size!==records.length)return {failed:true};
  return {data:records};
 }
 const row=parseRecord(Array.isArray(r.data)&&r.data.length===1?r.data[0]:r.data,kind,true);
 if(!row||(input?.p_id&&row.id!==input.p_id))return {failed:true};
 return {data:row};
}
export {markdownSegments} from '../../cms-markdown.mjs';
