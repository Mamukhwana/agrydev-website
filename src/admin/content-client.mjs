const operations={
 read:'agry_owner_content_read',save:'agry_owner_content_save',prepare:'agry_owner_content_prepare',release:'agry_owner_section_release',
};
export async function contentCommand(client,op,input,{signal,allowPrepare=false}={}){
 if(!client||!Object.hasOwn(operations,op))throw Error('Content connection unavailable');
 if(op==='prepare'&&!allowPrepare)return {disabled:true};
 // Uses the same verified client and bound token as Inbox; never switches
 // transport or retries an ambiguous write, even if the worker is down.
 const {data,error,status}=await client.rpc(operations[op],input).abortSignal(signal);
 const code=status??error?.status;
 if(error){
  if(code===401||code===403||error.code==='42501'||error.code==='PGRST301')return {auth:true};
  if(code===409)return {conflict:true};
  if(code===423)return {disabled:true};
  throw Error('Content request unconfirmed');
 }
 if(data?.status==='conflict')return {conflict:true};
 if(!data||typeof data!=='object'||Array.isArray(data))return {data:null};
 const {page,section,revision,hasBody,hasLink,prepared,content,publishedRevision}=data;
 return {data:{page,section,revision,hasBody,hasLink,prepared,publishedRevision,
  canPrepare:allowPrepare&&data.canPrepare===true,
  content:content&&Object.fromEntries(
   ['eyebrow','heading','body','linkLabel','linkPath'].map(field=>[field,content[field]])),
 }};
}
