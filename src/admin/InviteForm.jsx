import React,{useState} from 'react';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hashShape=/^[A-Za-z0-9_-]{32,256}$/;
export class InvitationProblem extends Error {}

export function readInvitation(win){
  if(!/^\/login(?:\/index\.html|\/)?$/.test(win.location.pathname))return null;
  const params=new URLSearchParams(win.location.hash.slice(1));
  if(!params.has('ticket'))return null;
  const ticket=params.get('ticket');
  win.history.replaceState(null,'',win.location.pathname);
  return params.size===1&&uuid.test(ticket)?{ticket,stage:'redeem'}:{stage:'invalid'};
}

// A successful invite OTP is single-use. Keep completed steps in this tab's
// memory so a failed OTP or membership request can retry from that step.
export async function completeInvitation(flow,client,{email,password,resume},valid,onSession){
  if(resume&&flow.stage==='redeem'){
    const result=await client.auth.signInWithPassword({email,password});
    if(!valid())return;
    if(result.error||!result.data.session)throw new InvitationProblem('Sign in with the invited email address and the password you set.');
    onSession(result.data.session);
    flow.stage='membership';
  }
  if(flow.stage==='redeem'){
    const result=await client.functions.invoke('agry-team-redeem',{body:{ticket:flow.ticket,password}});
    if(!valid())return;
    if(result.error||!hashShape.test(result.data?.tokenHash||'')||typeof result.data.passwordPreviouslySet!=='boolean')throw new InvitationProblem('Could not open this invitation. If you already set a password, use the sign-in option below. Otherwise ask your workspace owner for a fresh link.');
    flow.tokenHash=result.data.tokenHash;
    flow.passwordPreviouslySet=result.data.passwordPreviouslySet;
    flow.stage='verify';
  }
  if(flow.stage==='verify'){
    const result=await client.auth.verifyOtp({type:'invite',token_hash:flow.tokenHash});
    if(!valid())return;
    if(result.error||!result.data.session)throw new InvitationProblem('Could not verify this invitation. Try again or ask the workspace owner for a fresh link.');
    delete flow.tokenHash;
    onSession(result.data.session);
    flow.stage=flow.passwordPreviouslySet?'password':'membership';
  }
  if(flow.stage==='password'){
    const result=await client.auth.updateUser({password});
    if(!valid())return;
    if(result.error&&result.error.code!=='same_password')throw new InvitationProblem('Could not save your password. Choose a different password and try again.');
    flow.stage='membership';
  }
  if(flow.stage==='membership'){
    const result=await client.rpc('agry_team_accept_invite',{p_ticket:flow.ticket});
    if(!valid())return;
    if(result.error||result.data!==true)throw new InvitationProblem('Could not activate access. Retry in this tab, or ask your workspace owner to check the invitation and assign your account a role.');
    flow.stage='mfa';
  }
}

export function InviteForm({flow,busy,onContinue}){
  const [resume,setResume]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState('');
  if(!flow?.ticket)return <p className="error" role="alert">This invitation link is incomplete. Ask the workspace owner for a new link.</p>;
  const saved=['membership','mfa'].includes(flow.stage)||(flow.stage==='verify'&&!flow.passwordPreviouslySet);
  const returning=resume&&flow.stage==='redeem';
  const tooLong=!saved&&!returning&&new TextEncoder().encode(password).length>72;
  return <>
    <form onSubmit={event=>{
      event.preventDefault();
      const value=password;
      setPassword('');setConfirm('');
      void onContinue({email:email.trim(),password:value,resume:returning});
    }}>
      {returning&&<label>Invited email address<input required type="email" autoComplete="username" maxLength={254} value={email} onChange={event=>setEmail(event.target.value)}/></label>}
      {!saved&&<label>{returning?'Password':'New password'}<input required type="password" autoComplete={returning?'current-password':'new-password'} minLength={returning?undefined:8} maxLength={1024} value={password} onChange={event=>setPassword(event.target.value)}/></label>}
      {!saved&&!returning&&<p>Use at least 8 characters.</p>}
      {!saved&&!returning&&<label>Confirm new password<input required type="password" autoComplete="new-password" maxLength={1024} value={confirm} onChange={event=>setConfirm(event.target.value)}/></label>}
      {!saved&&!returning&&confirm&&confirm!==password&&<p role="status">Enter the same password in both fields.</p>}
      {tooLong&&<p role="status">Choose a shorter password. The maximum is 72 bytes.</p>}
      <button className="primary" type="submit" disabled={busy||tooLong||(!saved&&!returning&&password!==confirm)}>{busy?'Checking invitation…':saved?'Continue setup':returning?'Sign in and continue':'Accept invitation'}</button>
    </form>
    {!busy&&flow.stage==='redeem'&&<button className="secondary gate-logout" type="button" onClick={()=>{setResume(!resume);setPassword('');setConfirm('');}}>{returning?'Set a new password':'I already set a password'}</button>}
  </>;
}
