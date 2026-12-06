import React, {useEffect, useRef, useState} from 'react';
import {Copy, RefreshCw} from 'lucide-react';
import './team.css';

const roleNames={owner:'Owner',editor:'Editor',reviewer:'Reviewer'};
const statusNames={active:'Active',invited:'Invited',revoked:'Revoked',expired:'Expired'};
const expires=new Intl.DateTimeFormat('en-ZA',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Johannesburg'});
const accessExpired=err=>[401,403].includes(err?.status)||['42501','PGRST301','PGRST302'].includes(err?.code);

async function teamRpc(client,name,args,signal){
 const {data,error}=await client.rpc(name,args).abortSignal(signal);
 if(error)throw error;
 return data;
}

export default function TeamPage({client,invite,onLock}){
 const [members,setMembers]=useState(null),[listError,setListError]=useState(false),[refresh,setRefresh]=useState(0);
 const [email,setEmail]=useState(''),[role,setRole]=useState('reviewer'),[method,setMethod]=useState('invite');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [invitation,setInvitation]=useState(null),[copied,setCopied]=useState(false),[confirm,setConfirm]=useState(null);
 const action=useRef(null),roleField=useRef(null),urlField=useRef(null),lock=useRef(onLock);
 lock.current=onLock;
 useEffect(()=>()=>action.current?.abort(),[]);
 useEffect(()=>{
  const controller=new AbortController();
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]);
  setListError(false);
  teamRpc(client,'agry_team_list',{},signal).then(rows=>{
   if(controller.signal.aborted)return;
   if(!Array.isArray(rows))throw Error('Invalid team list');
   setMembers(rows);
  }).catch(err=>{
   if(controller.signal.aborted)return;
   setListError(true);
   if(accessExpired(err)){setMembers(null);setInvitation(null);lock.current?.('Sign in again to manage team access.');}
  });
  return ()=>controller.abort();
 },[client,refresh]);

 function prepare(member){
  setEmail(member.email);setRole(member.role);setMethod(member.status==='invited'||member.status==='expired'?'invite':'existing');
  setInvitation(null);setNotice('');setError('');setConfirm(null);
  roleField.current?.focus();
 }
 async function apply(change,member){
  if(action.current)return;
  const address=(member?.email??email).trim().toLowerCase();
  if(members?.some(row=>row.email.toLowerCase()===address&&row.role==='owner')){setError('Owner access is protected.');return;}
  const controller=new AbortController();
  action.current=controller;setBusy(true);setError('');setNotice('');setInvitation(null);setCopied(false);
  try{
   const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]);
   if(change==='invite'){
    const result=await invite(address,role);
    if(controller.signal.aborted)return;
    if(!result?.url||!Number.isFinite(Date.parse(result.expiresAt)))throw Error('Invalid invitation');
    setInvitation({...result,email:address,role});
   }else{
    if(change==='revoke')await teamRpc(client,'agry_team_revoke',{p_user_id:member.id},signal);
    else await teamRpc(client,'agry_team_set_role',{p_email:address,p_role:role},signal);
    if(controller.signal.aborted)return;
    setNotice(change==='revoke'?`Access revoked for ${address}.`:`${address} now has ${roleNames[role]} access.`);
   }
   setEmail('');setConfirm(null);setRefresh(count=>count+1);
  }catch(err){
   if(controller.signal.aborted)return;
   if(accessExpired(err)){setMembers(null);lock.current?.('Sign in again to manage team access.');return;}
   if(change==='existing'&&err?.code==='22023')setError('A confirmed account with a password is required. For a new user, choose Invitation link.');
   else setError(change==='invite'?'The invitation could not be created. For someone who already has a confirmed account, choose Existing account. Otherwise refresh the list and try again.':'The change could not be confirmed. Refresh the team list and check access before trying again.');
  }finally{
   action.current=null;
   if(!controller.signal.aborted)setBusy(false);
  }
 }
 async function copy(){
  try{await navigator.clipboard.writeText(invitation.url);setCopied(true);}
  catch{urlField.current?.select();setNotice('The link is selected. Copy it using your device’s copy command.');}
 }
 return <div className="team-workspace">
  <section className="card team-form-card" aria-labelledby="team-access-title"><header className="card-head"><h2 id="team-access-title">Manage access</h2></header>
   <form onSubmit={event=>{event.preventDefault();void apply(method);}}>
    <label>Email address<input type="email" value={email} onChange={event=>setEmail(event.target.value)} autoComplete="off" required maxLength={254} disabled={busy}/></label>
    <label><span id="team-role-label">Role</span><select aria-labelledby="team-role-label" value={role} ref={roleField} onChange={event=>setRole(event.target.value)} disabled={busy} aria-describedby="team-role-help"><option value="reviewer">Reviewer</option><option value="editor">Editor</option></select></label>
    <p id="team-role-help" className="team-help">{role==='editor'?'Editors can create and save page and journal drafts. The owner publishes them.':'Reviewers can read and preview saved page and journal drafts.'}</p>
    <label><span id="team-method-label">Access method</span><select aria-labelledby="team-method-label" value={method} onChange={event=>setMethod(event.target.value)} disabled={busy} aria-describedby="team-method-help"><option value="invite">Invitation link</option><option value="existing">Existing account</option></select></label>
    <p id="team-method-help" className="team-help">{method==='invite'?'Share the private link directly with your new team member. A new link replaces any earlier invitation for that address.':'Grant or update access for someone with a confirmed account.'}</p>
    <button type="submit" className="primary" disabled={busy}>{method==='invite'?'Create invitation link':'Save role'}</button>
   </form>
   {error&&<p className="team-feedback error" role="alert">{error}</p>}
   {notice&&<p className="team-feedback message" role="status">{notice}</p>}
   {invitation&&<section className="team-invitation" aria-label="Private invitation"><h3>Private invitation link</h3>
    <p role="status">Share this {roleNames[invitation.role]} invitation with <strong>{invitation.email}</strong>. It expires {expires.format(new Date(invitation.expiresAt))} SAST.</p>
    <label>Invitation link<input ref={urlField} value={invitation.url} readOnly autoComplete="off" onFocus={e=>e.target.select()}/></label>
    <div className="team-actions"><button type="button" className="secondary" onClick={copy}><Copy size={16} aria-hidden="true"/>{copied?'Copied':'Copy link'}</button><button type="button" className="secondary" onClick={()=>{setInvitation(null);setNotice('');}}>Dismiss</button></div>
   </section>}
  </section>
  <section className="card team-list" aria-labelledby="team-list-title"><header className="card-head"><h2 id="team-list-title">Team members</h2><button type="button" className="square" aria-label="Refresh team members" disabled={busy} onClick={()=>setRefresh(count=>count+1)}><RefreshCw size={17} aria-hidden="true"/></button></header>
   {listError&&<p className="team-list-state error" role="alert">Could not refresh the team list. Try Refresh team members.</p>}
   {members===null?!listError&&<p className="team-list-state" role="status">Loading team members…</p>:members.length===0?<p className="team-list-state">No team members yet.</p>:<ul>{members.map(member=><li key={member.id}>
    <div className="team-member"><div><strong>{member.email}</strong><span>{roleNames[member.role]} · {statusNames[member.status]}</span></div>
     {member.role!=='owner'&&<div className="team-actions"><button type="button" className="secondary" disabled={busy} onClick={()=>prepare(member)}>{member.status==='active'?'Change role':member.status==='invited'||member.status==='expired'?'New link':'Manage access'}</button>
      {(member.status==='active'||member.status==='invited')&&<button type="button" className="secondary team-revoke" disabled={busy} onClick={()=>{setConfirm(member.id);setError('');setNotice('');}}>Revoke</button>}</div>}
    </div>
    {confirm===member.id&&<div className="team-confirm"><p>{member.status==='invited'?'Revoke the invitation for':'Remove workspace access for'} <strong>{member.email}</strong>?</p><div className="team-actions"><button type="button" className="secondary" disabled={busy} onClick={()=>setConfirm(null)}>Cancel</button><button type="button" className="secondary team-revoke" disabled={busy} onClick={()=>void apply('revoke',member)}>Confirm revocation</button></div></div>}
   </li>)}</ul>}
  </section>
 </div>;
}
export {TeamPage};
