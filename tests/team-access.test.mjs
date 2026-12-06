import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {after, test} from 'node:test';
import {contentDatabase, fakeOwner, ownerId, sessionId} from './fixtures/content-postgres.mjs';
import {makeIssueInvite, makeRedeemInvite} from '../supabase/functions/_shared/team.mjs';

const fixture = await contentDatabase();
const {db, withRole} = fixture;
after(() => db.close());
const ownerEmail = 'owner@example.test';
await db.exec(`
 alter table auth.users add email text unique, add encrypted_password text, add invited_at timestamptz,
   add raw_app_meta_data jsonb default '{}';
 alter table auth.sessions add factor_id uuid, add aal text default 'aal1', add not_after timestamptz;
 alter table auth.mfa_factors add id uuid default gen_random_uuid();
 update auth.users set email='owner@example.test', encrypted_password='fixture';
 update auth.sessions set factor_id=(select id from auth.mfa_factors),aal='aal2';
`);
async function migration(name) {
  await db.exec(await readFile(new URL('../supabase/pending/' + name, import.meta.url), 'utf8'));
}
await migration('202611270010_agry_cms.sql');
await migration('202612060014_agry_team.sql');
await migration('202612060014_agry_team.sql');

async function rpc(name, args = [], claims = fakeOwner, role = 'authenticated') {
  const placeholders = args.map((_, index) => '$' + (index + 1)).join(',');
  return withRole(role, claims, async pg =>
    (await pg.query('select public.agry_' + name + '(' + placeholders + ') as result', args)).rows[0]?.result);
}
const server = (name, args) => rpc(name, args, {}, 'service_role');
async function member(email, role) {
  const uid = randomUUID(), sid = randomUUID(), factor = randomUUID();
  await db.query("insert into auth.users(id,email,email_confirmed_at,encrypted_password) values ($1,$2,now(),'fixture')", [uid,email]);
  await db.query("insert into auth.sessions(id,user_id,aal,factor_id) values($1,$2,'aal2',$3)", [sid,uid,factor]);
  await db.query("insert into auth.mfa_factors(id,user_id,factor_type,status) values($1,$2,'totp','verified')", [factor,uid]);
  if (role) await rpc('team_set_role',[email,role]);
  return {...fakeOwner, sub: uid, session_id: sid};
}
const denied = (p) => assert.rejects(p, {code: '42501'});
const invalid = (p) => assert.rejects(p, {code: '22023'});
const unavailable = (p) => assert.rejects(p, {code: '42501'});
const readTeam = () => rpc('team_list');
const pending = async (email, role = 'editor') => rpc('team_issue_invite', [email, role]);
async function invitedUser(email, marker) {
  const uid = randomUUID();
  await db.query("insert into auth.users(id,email,invited_at,raw_app_meta_data) values($1,$2,now(),$3)",
    [uid,email,{agry_team_invitation: marker}]);
  return uid;
}

test('live team roles and CMS permissions stay bound to the current MFA session', async () => {
  const editor = await member('edit@example.test', 'editor');
  const reviewer = await member('read@example.test', 'reviewer');
  assert.equal(await rpc('workspace_role'), 'owner');
  assert.equal(await rpc('workspace_role', [], reviewer), 'reviewer');
  assert.equal(await rpc('may_enroll_workspace_mfa', [], {...reviewer,aal:'aal1',amr:[]}), true);
  assert.equal(await rpc('may_enroll_owner_mfa', [], {...reviewer,aal:'aal1',amr:[]}), false);
  const doc = await rpc('owner_cms_create', ['page','team-fixture','Private draft'], editor);
  assert.equal((await rpc('owner_cms_list', ['page'], reviewer))[0].id,doc.id);
  assert.equal((await rpc('owner_cms_read', [doc.id], reviewer)).title,'Private draft');
  assert.equal((await rpc('owner_cms_save', [doc.id,0,'Changed','','draft body'], editor)).revision, 1);
  await denied(rpc('owner_cms_create',['page','unavailable','Paper'],reviewer));
  await denied(rpc('owner_cms_save',[doc.id,1,'No','',''],reviewer));
  for (const caller of [editor, reviewer]) {
    for (const [name,args] of [
      ['owner_inbox_page',[]],['owner_cms_release',[doc.id,1,'publish']],['team_list',[]],
      ['team_set_role',[ownerEmail,'editor']],['team_revoke',[ownerId]],['team_issue_invite',['new@example.test','editor']],
    ]) await denied(rpc(name, args, caller));
  }
  assert.deepEqual(await rpc('public_cms_read',['page','team-fixture'],{},'anon'), []);
  await denied(rpc('workspace_role',[],{...editor, aal:'aal1'}));
  await denied(rpc('workspace_role',[],{...editor, amr:[]}));
  await denied(rpc('workspace_role',[],{...editor, session_id:sessionId}));
  await db.query("update auth.sessions set not_after=now() where id=$1",[editor.session_id]);
  await denied(rpc('workspace_role',[],editor));
  await db.query("update auth.sessions set not_after=null, factor_id=$1 where id=$2",[randomUUID(),editor.session_id]);
  await denied(rpc('workspace_role',[],editor));
  await denied(rpc('team_set_role',[ownerEmail,'reviewer']));
  await denied(rpc('team_revoke',[ownerId]));
  await invalid(rpc('team_set_role',['read@example.test','owner']));
  await rpc('team_set_role',[' READ@example.test ','editor']);
  assert.equal(await rpc('workspace_role',[],reviewer),'editor');
  await rpc('team_revoke',[reviewer.sub]);
  assert.equal(await rpc('may_enroll_workspace_mfa',[],reviewer),false);
  await denied(rpc('owner_cms_read',[doc.id],reviewer));
  await rpc('team_set_role',['read@example.test','reviewer']);
  assert.equal(await rpc('workspace_role',[],reviewer),'reviewer');
  await db.query("update auth.users set banned_until=now()+interval '1 day' where id=$1",[reviewer.sub]);
  await denied(rpc('workspace_role',[],reviewer));
  for (const role of ['service_role','anon','authenticated']) {
    await denied(withRole(role,fakeOwner, pg => pg.query('select * from agry_private.team_invitations')));
    if (role !== 'authenticated') await denied(rpc('team_list',[],fakeOwner,role));
    if (role !== 'service_role') await denied(rpc('team_claim_invite',[randomUUID()],fakeOwner,role));
  }
  assert.equal(await rpc('workspace_role'),'owner');
});

test('a private invite grants only after recipient establishes a password on the bound Auth identity', async () => {
  const email = 'invited@example.test', {ticket} = await pending(email);
  const rows = await readTeam();
  const listed = rows.find(row => row.email === email);
  assert.deepEqual(Object.keys(listed).sort(),['active','email','id','role','status']);
  assert.equal(listed.status,'invited');
  const claim = await server('team_claim_invite',[ticket]);
  await unavailable(server('team_claim_invite',[ticket]));
  const uid = await invitedUser(email,claim.marker);
  await unavailable(server('team_bind_invite',[claim.id,randomUUID(),uid]));
  assert.equal(await server('team_bind_invite',[claim.id,claim.attempt,uid]), true);
  await unavailable(server('team_claim_invite',[ticket]));
  const caller = {sub:uid,session_id:randomUUID(),aal:'aal1',amr:[]};
  await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[caller.session_id,uid]);
  await unavailable(rpc('team_accept_invite',[ticket],caller));
  await db.query('update auth.users set email_confirmed_at=now() where id=$1',[uid]);
  await unavailable(rpc('team_accept_invite',[ticket],caller));
  await invalid(rpc('team_set_role',[email,'editor']));
  await invalid(pending(email));
  await db.query("update auth.users set encrypted_password='fixture' where id=$1",[uid]);
  await unavailable(rpc('team_accept_invite',[ticket],fakeOwner));
  await unavailable(rpc('team_accept_invite',[ticket],{...caller,session_id:sessionId}));
  assert.equal(await rpc('team_accept_invite',[ticket],caller), true);
  assert.equal(await rpc('team_accept_invite',[ticket],caller), true); // Delivery of first success may have failed.
  await unavailable(server('team_claim_invite',[ticket]));
  assert.equal(await rpc('may_enroll_workspace_mfa',[],caller), true);
  await denied(rpc('workspace_role',[],caller));
  assert.deepEqual((await readTeam()).find(row=>row.email===email), {id:uid,email,role:'editor',active:true,status:'active'});
  await rpc('team_revoke',[uid]);
  await unavailable(rpc('team_accept_invite',[ticket],caller));
  assert.equal(await rpc('may_enroll_workspace_mfa',[],caller), false);
});

test('rotation, expiry, revocation and provider failures preserve existing accounts', async () => {
  await invalid(pending(ownerEmail));
  const email = 'retry@example.test';
  const first = await pending(email);
  const replacement = await pending(email, 'reviewer');
  await unavailable(server('team_claim_invite',[first.ticket]));
  const listed = (await readTeam()).find(row=>row.email===email);
  const claim = await server('team_claim_invite',[replacement.ticket]);
  await invalid(pending(email));
  // Auth created the user but the network failed before binding the identity.
  const uid = await invitedUser(email, claim.marker);
  await db.query("update agry_private.team_invitations set lease_until=now()-interval '1 second' where id=$1",[listed.id]);
  const retry = await server('team_claim_invite',[replacement.ticket]);
  assert.equal(retry.userId,uid);
  assert.notEqual(retry.attempt,claim.attempt);
  await unavailable(server('team_bind_invite',[claim.id,claim.attempt,uid]));
  assert.equal(await server('team_bind_invite',[retry.id,retry.attempt,uid]),true);
  await rpc('team_revoke',[listed.id]);
  await unavailable(server('team_claim_invite',[replacement.ticket]));
  assert.equal((await readTeam()).find(row=>row.email===email).status,'revoked');
  const fresh = await pending(email);
  await db.query("update agry_private.team_invitations set expires_at=now()-interval '1 second' where id=$1",[listed.id]);
  await unavailable(server('team_claim_invite',[fresh.ticket]));
  assert.equal((await readTeam()).find(row=>row.email===email).status,'expired');

  const racedEmail = 'raced@example.test';
  const raced = await pending(racedEmail);
  const inFlight = await server('team_claim_invite',[raced.ticket]);
  const unrelated = await invitedUser(racedEmail,randomUUID());
  await unavailable(server('team_bind_invite',[inFlight.id,inFlight.attempt,unrelated]));
  await rpc('team_revoke',[inFlight.id]);
  await invalid(pending(racedEmail));
});

const http = (body, authorization='Bearer fixture') => new Request('https://function.example.test', {
  method: 'POST', headers: {'content-type':'application/json', authorization,origin:'https://admin.agrydev.co.za'}, body:JSON.stringify(body),
});
test('Edge returns only a branded ticket, then a single bound Supabase invite token to the recipient', async () => {
  const email = 'edge@example.test';
  const ticket = randomUUID(), id = randomUUID(), attempt = randomUUID(), marker = randomUUID(), uid = randomUUID();
  const expiresAt = new Date(Date.now()+900000).toISOString();
  const issue = makeIssueInvite(async(path,body,auth) => {
    assert.equal(auth,'Bearer fixture');
    assert.equal(path,'/rest/v1/rpc/agry_team_issue_invite');
    assert.deepEqual(body,{p_email:email,p_role:'editor'});
    return {ticket,expiresAt};
  });
  const response = await issue(http({email,role:'editor'}));
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual(await response.json(),{url:'https://admin.agrydev.co.za/login/#ticket='+ticket,expiresAt});
  assert.equal((await issue(http({email,role:'owner'}))).status,400);

  const token = 'a'.repeat(64);
  let phase = 0;
  const redeem = makeRedeemInvite(async(path,args) => {
    phase++;
    if (phase===1) { assert.equal(path,'/rest/v1/rpc/agry_team_claim_invite'); assert.deepEqual(args,{p_ticket:ticket}); return {email,id,marker,attempt}; }
    if (phase===2) { assert.equal(path,'/auth/v1/admin/users'); assert.deepEqual(args,{email,password:'original fixture password',email_confirm:false,app_metadata:{agry_team_invitation:marker}});
      return {id:uid,email,app_metadata:{agry_team_invitation:marker}}; }
    if (phase===3) { assert.equal(path,'/auth/v1/admin/generate_link'); assert.deepEqual(args,{type:'invite',email});
      return {id:uid,email,verification_type:'invite',hashed_token:token,app_metadata:{agry_team_invitation:marker},email_otp:'never-return-this'}; }
    assert.equal(path,'/rest/v1/rpc/agry_team_bind_invite'); assert.deepEqual(args,{p_id:id,p_attempt:attempt,p_user_id:uid}); return true;
  });
  assert.deepEqual(await (await redeem(http({ticket,password:'original fixture password'}))).json(),{tokenHash:token,passwordPreviouslySet:false});
  assert.equal(phase,4);
  const wrongProvider = makeRedeemInvite(async path=>path.endsWith('claim_invite') ? {email,id,marker,attempt} :
    {id:uid,email,verification_type:'recovery',hashed_token:token,app_metadata:{agry_team_invitation:marker}});
  assert.equal((await wrongProvider(http({ticket,password:'fixture password'}))).status,410);
});

test('reissued invitations reuse only their unconfirmed identity without replacing its password', async () => {
  const email = 'resume@example.test', ticket = randomUUID(), userId = randomUUID(), id = randomUUID();
  const marker = randomUUID(), attempt = randomUUID(), hash = 'b'.repeat(64), calls = [];
  const handler = makeRedeemInvite(async (path, args) => {
    calls.push(path);
    if (path.endsWith('claim_invite')) return {id,userId,marker,attempt,email};
    if (path.endsWith('generate_link')) {
      assert.deepEqual(args,{type:'invite',email});
      return {id:userId,email,app_metadata:{agry_team_invitation:marker},hashed_token:hash,verification_type:'invite'};
    }
    if (path.endsWith('bind_invite')) return true;
    assert.fail('Unexpected provider step '+path);
  });
  assert.deepEqual(await (await handler(http({ticket,password:'recipient retry password'}))).json(),
    {tokenHash:hash,passwordPreviouslySet:true});
  assert.equal(calls.length,3);
  assert.equal((await handler(http({ticket,password:'short'}))).status,422);
  assert.equal(calls.length,3);
});

test('a password-policy rejection releases only the current attempt for a clean retry', async () => {
  const email = 'policy@example.test', {ticket} = await pending(email);
  const first = await server('team_claim_invite',[ticket]);
  await server('team_retry_invite',[first.id,randomUUID()]);
  await unavailable(server('team_claim_invite',[ticket]));
  await server('team_retry_invite',[first.id,first.attempt]);
  const next = await server('team_claim_invite',[ticket]);
  assert.notEqual(next.attempt,first.attempt);
  // Provider created a password account but stopped before generating the invite OTP.
  const uid = randomUUID();
  await db.query('insert into auth.users(id,email,encrypted_password,raw_app_meta_data) values($1,$2,$3,$4)',
    [uid,email,'fixture',{agry_team_invitation:next.marker}]);
  await server('team_retry_invite',[next.id,next.attempt]);
  const resumed = await server('team_claim_invite',[ticket]);
  assert.equal(resumed.userId,uid);
  await unavailable(server('team_bind_invite',[resumed.id,resumed.attempt,uid])); // No provider invite yet.
});
