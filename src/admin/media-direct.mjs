// Private inline mode using the same pinned Supabase owner client that already
// loaded the dashboard. Choose before issuing a request, never retry mutations.
import {handleOwnerMedia,isOwnerMediaAction} from '../../edge/owner-media.mjs';
export async function privateOwnerMedia({op,data,signal,client,getAccessToken,origin}){
 const token=await getAccessToken();
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 if(!token||!isOwnerMediaAction(op))return Response.json({error:'sign_in_required'},{status:401});
 let sub;
 try{
  const claims=JSON.parse(atob(token.split('.')[1].replaceAll('-','+').replaceAll('_','/')));
  if(claims.aal!=='aal2'||claims.exp*1000<=Date.now())throw Error();
  sub=claims.sub;
 }catch{return Response.json({error:'sign_in_required'},{status:401});}
 const form=data instanceof FormData;
 const req=new Request(origin+'/__owner-api/'+op,{method:'POST',signal,body:form?data:JSON.stringify(data),
  headers:{origin,'x-agry-owner-request':'1',...(form?{}:{'content-type':'application/json'})}});
 return handleOwnerMedia(req,{AGRY_OWNER_MEDIA_ENABLE:'1',AGRY_OWNER_SESSION_ENABLE:'1',AGRY_OWNER_MEDIA_STORAGE:'supabase-inline'},{
   origin,session:{phase:'inbox',claims:{aal:'aal2',sub}},
   rpc:async(name,params)=>{
    if(!/^agry_owner_media_(list|read|update|archive|inline_save|inline_read)$/.test(name))return {ok:false,status:400};
    const result=await client.rpc(name,params).abortSignal(signal);
    return {ok:!result.error,status:result.status|| (result.error?503:200),data:result.data,code:result.error?.code};
   }
 });
}
