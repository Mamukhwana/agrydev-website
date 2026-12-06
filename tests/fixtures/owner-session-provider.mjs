import assert from 'node:assert/strict';
import {createOwnerWorker} from '../../edge/_worker.js';
export const origin='https://agrydev-owner-inbox.pages.dev';
const upstream='https://qjfjbfwuvwyholifdaon.supabase.co';
const owner='eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaaaa', factor='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const session='cccccccc-aaaa-4aaa-8aaa-aaaaaaaaaaaa', challenge='bbbbbbbb-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const reference='AGRY-000000000000000000000001';
export const environment={
  AGRY_OWNER_SESSION_ENABLE:'1',
  AGRY_OWNER_SESSION_KEY:Buffer.alloc(32,153).toString('base64url'),
  AGRY_OWNER_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture_abcdefghijklmnopqrst',
};
export function fixture({providersNow=Math.floor(Date.now()/1000),verified=true,contentRpc=null,layoutRpc=null,cmsRpc=null,assemblyRpc=null}={}){
  const f={now:providersNow,verified,role:'owner',member:true,revocationWorks:true,providerSession:true,calls:[],
    factorActive:true,expectedSession:session,badMetrics:false};
  const token=(aal,id=owner,sid=session)=>{
    const b=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
    return b({alg:'ES256',typ:'JWT'})+'.'+b({iss:upstream+'/auth/v1',aud:'authenticated',
      role:'authenticated',is_anonymous:false,exp:f.now+3600,
      sub:id,session_id:sid,aal,amr:[{method:aal==='aal2'?'totp':'password'}]})+'.Zml4dHVyZQ';
  };
  const reply=(data,status=200)=>Response.json(data,{status});
  let generation=0, refreshToken=null, assurance='aal1';
  const user=()=>({id:owner,aud:'authenticated',role:'authenticated',email:'owner@example.invalid',
    app_metadata:{},user_metadata:{},factors:f.verified?[{id:factor,status:'verified',factor_type:'totp'}]:[]});
  const sessionResponse=(aal,sid=session)=>{
    assurance=aal;
    refreshToken='rotating-fixture-only-'+(++generation);
    return reply({access_token:token(aal,owner,sid),refresh_token:refreshToken,token_type:'bearer',
      expires_in:3600,expires_at:f.now+3600,user:user()});
  };
  f.token=token;
  f.provider=async (target,options)=>{
    const parsed=new URL(target);
    assert.equal(parsed.origin,upstream);
    assert.equal(options.headers.apikey,environment.AGRY_OWNER_SUPABASE_PUBLISHABLE_KEY);
    const claims=options.headers.authorization ?
      JSON.parse(Buffer.from(options.headers.authorization.split('.')[1],'base64url')) : null;
    const p=parsed.pathname;
    const data=options.body?JSON.parse(options.body):null;
    f.calls.push({p,query:parsed.search,method:options.method,aal:claims?.aal});
    if(p==='/auth/v1/token'){
      if(parsed.searchParams.get('grant_type')==='refresh_token'){
        if(!f.providerSession||!refreshToken||data?.refresh_token!==refreshToken)
          return reply({error_code:'refresh_token_not_found',message:'The synthetic session ended'},400);
        return sessionResponse(assurance,f.expectedSession);
      }
      assert.equal(parsed.search,'?grant_type=password');
      if(data?.password!=='fixture-pass')return reply(null,400);
      f.providerSession=true;
      return sessionResponse('aal1');
    }
    if(p==='/auth/v1/logout'){
      assert.equal(parsed.search,'?scope=local');
      if(!f.revocationWorks)return reply(null,503);
      f.providerSession=false;
      return new Response(null,{status:204});
    }
    if(!f.providerSession)return reply(null,401);
    if(claims&&claims.exp<=f.now)return reply({code:'PGRST303'},401);
    if(p==='/auth/v1/user')return reply(user());
    if(p.endsWith('agry_may_enroll_workspace_mfa'))return reply(f.member);
    if(p==='/auth/v1/factors')return reply({id:factor,
      totp:{secret:'ABCDEFGHIJKLMNOPQRSTUVWX',qr_code:'<svg xmlns="http://www.w3.org/2000/svg"></svg>'}});
    if(p.endsWith('/challenge'))return reply({id:challenge});
    if(p.endsWith('/verify')){
      if(data?.code!=='123456')return reply(null,422);
      assert.deepEqual(data,{code:'123456',challenge_id:challenge});
      f.verified=true;
      return sessionResponse('aal2',f.expectedSession);
    }
    if(!f.member||!f.factorActive||!f.verified||claims?.aal!=='aal2')return reply({code:'42501'},403);
    if(p.endsWith('/agry_workspace_role'))return reply(f.role);
    const cmsRead=p.endsWith('agry_owner_cms_list')||p.endsWith('agry_owner_cms_read');
    const cmsEdit=p.endsWith('agry_owner_cms_create')||p.endsWith('agry_owner_cms_save');
    if(f.role!=='owner'&&!cmsRead&&!(f.role==='editor'&&cmsEdit))return reply({code:'42501'},403);
    if(p==='/rest/v1/rpc/agry_team_list')return reply([{id:owner,email:'owner@example.invalid',role:'owner',active:true,status:'active'}]);
    if(p==='/rest/v1/rpc/agry_team_set_role'||p==='/rest/v1/rpc/agry_team_revoke')return new Response(null,{status:204});
    if(p==='/functions/v1/agry-team-invite')return reply({url:'https://admin.agrydev.co.za/login/#ticket='+challenge,expiresAt:'2026-12-06T12:15:00Z'});

    if(p.startsWith('/rest/v1/rpc/agry_owner_assembly_')&&assemblyRpc){
      if(!claims)return reply({},401);
      try{return reply(await assemblyRpc(p.split('_').at(-1),data,claims));}
      catch(e){return reply({code:e.code},e.code==='42501'?403:400);}
    }
    if(p.startsWith('/rest/v1/rpc/agry_owner_cms_')&&cmsRpc){
      if(!claims)return reply({},401);
      try{return reply(await cmsRpc(p.split('_').at(-1),data,claims));}
      catch(e){return reply({code:e.code},e.code==='42501'?403:400);}
    }
    if(p.startsWith('/rest/v1/rpc/agry_owner_layout_')&&layoutRpc){
      if(!claims)return reply({},401);
      try{return reply(await layoutRpc(p.split('_').at(-1),data,claims));}
      catch(e){return reply({code:e.code},e.code==='42501'?403:400);}
    }
    if(p.startsWith('/rest/v1/rpc/agry_owner_content_')&&contentRpc){
      const mode=p.split('agry_owner_content_')[1];
      try{return reply(await contentRpc(mode,data,claims));}
      catch(error){return reply({code:error.code??'unavailable'},error.code==='42501'?403:error.code==='22023'?400:503);}
    }
    if(p.endsWith('agry_owner_overview_metrics')){
      assert.ok([7,30,90].includes(data.p_days));
      return reply({scope:'real-submissions-only',days:data.p_days,raw_identifier:'not-for-browser',
        totals:{all:f.badMetrics?99:1,contact:1,registration:0,partnership:0,raw_count:22},
        series:Array.from({length:data.p_days},(_,i)=>({
          date:new Date(Date.UTC(2026,6,1+i)).toISOString().slice(0,10),total:i===0?1:0,raw_id:'hidden',
        }))});
    }
    if(p.endsWith('agry_owner_inbox_page'))return reply([{reference,kind:'contact',
      received_at:'2026-11-27T12:00:00.000Z',fields:{name:'Not part of index'}}]);
    if(p.endsWith('agry_owner_inbox_detail'))return reply([{reference,kind:'contact',received_at:'2026-11-27T12:00:00.000Z',
      privacy_notice_version:'fixture',fields:{name:'Synthetic tester',not_allowed:'secret'}}]);
    assert.fail('Unexpected provider path '+p);
  };
  f.worker=createOwnerWorker({clock:()=>f.now,fetchProvider:f.provider});
  f.handle=(request,env)=>f.worker.fetch(request,env);
  return f;
}
