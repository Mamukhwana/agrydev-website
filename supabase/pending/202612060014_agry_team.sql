-- Existing owner memberships are protected. Apply after the 010 CMS release.
begin;

create table if not exists agry_private.team_invitations (
 id uuid primary key default gen_random_uuid(),
 email text unique not null,
 role text not null check (role in ('editor','reviewer')),
 issuer uuid not null references auth.users(id) on delete cascade,
 -- Random collision marker supplied only when Auth Admin creates a new identity.
 creation_marker uuid not null default gen_random_uuid(),
 user_id uuid unique references auth.users(id) on delete cascade,
 ticket_hash bytea unique,
 expires_at timestamptz not null,
 state text not null check (state in ('pending','issuing','issued','accepted','revoked')),
 attempt uuid,
 lease_until timestamptz
);
alter table agry_private.team_invitations enable row level security;
revoke all on agry_private.team_invitations from public,anon,authenticated,service_role;

create or replace function agry_private.live_workspace_role()
returns text language sql stable security definer set search_path='' as $$
 select m.role from agry_private.admin_memberships m
 join auth.users u on u.id=m.user_id
 join auth.sessions s on s.user_id=m.user_id and s.id::text=auth.jwt()->>'session_id'
 where m.user_id=auth.uid() and m.active and u.email_confirmed_at is not null
   and (u.banned_until is null or u.banned_until <= now())
   and (s.not_after is null or s.not_after > now())
   and auth.jwt()->>'aal' in ('aal1','aal2')
$$;

create or replace function public.agry_may_enroll_workspace_mfa()
returns boolean language sql stable security definer set search_path='' as $$
 select agry_private.live_workspace_role() is not null
$$;

create or replace function agry_private.require_workspace_role(p_roles text[])
returns text language plpgsql stable security definer set search_path='' as $$
declare member_role text := agry_private.live_workspace_role();
begin
 if member_role is null or not (member_role = any(p_roles))
   or (auth.jwt()->>'aal') is distinct from 'aal2'
   or not (coalesce(auth.jwt()->'amr','[]'::jsonb) @> '[{"method":"totp"}]'::jsonb)
   or not exists (
    select 1 from auth.sessions s join auth.mfa_factors f on f.id=s.factor_id and f.user_id=s.user_id
    where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
      and s.aal='aal2' and f.factor_type='totp' and f.status='verified'
   )
 then raise insufficient_privilege using message='Current workspace membership and verified MFA required'; end if;
 return member_role;
end $$;

create or replace function public.agry_workspace_role()
returns text language sql stable security definer set search_path='' as $$
 select agry_private.require_workspace_role(array['owner','editor','reviewer'])
$$;

create or replace function agry_private.assert_owner_aal2()
returns void language plpgsql stable security definer set search_path='' as $$
begin
 perform agry_private.require_workspace_role(array['owner']);
end $$;

revoke all on function agry_private.live_workspace_role(),agry_private.require_workspace_role(text[]),
 agry_private.assert_owner_aal2(),public.agry_workspace_role(),public.agry_may_enroll_workspace_mfa()
 from public,anon,authenticated,service_role;
grant execute on function public.agry_workspace_role(),public.agry_may_enroll_workspace_mfa() to authenticated;

-- Preserve the existing CMS projections and optimistic revision checks.
create or replace function public.agry_owner_cms_list(p_kind text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform agry_private.require_workspace_role(array['owner','editor','reviewer']);
 perform agry_private.cms_valid_kind(p_kind);
 return coalesce((
  select jsonb_agg(agry_private.cms_owner_projection(d,false) order by d.updated_at desc,d.slug)
  from agry_private.cms_documents d where d.kind=p_kind
 ),'[]'::jsonb);
end $$;

create or replace function public.agry_owner_cms_read(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare d agry_private.cms_documents;
begin
 perform agry_private.require_workspace_role(array['owner','editor','reviewer']);
 if p_id is null then raise invalid_parameter_value using message='Invalid CMS identifier'; end if;
 select * into d from agry_private.cms_documents where id=p_id;
 if not found then return null; end if;
 return agry_private.cms_owner_projection(d,true);
end $$;

create or replace function public.agry_owner_cms_create(p_kind text,p_slug text,p_title text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare d agry_private.cms_documents;
begin
 perform agry_private.require_workspace_role(array['owner','editor']);
 perform agry_private.cms_valid_kind(p_kind);
 perform agry_private.cms_valid_slug(p_slug);
 perform agry_private.cms_valid_text(p_title,'','');
 insert into agry_private.cms_documents(kind,slug,title) values(p_kind,p_slug,p_title)
  on conflict (kind,slug) do nothing returning * into d;
 if not found then return '{"status":"conflict"}'::jsonb; end if;
 return agry_private.cms_owner_projection(d,true);
end $$;

create or replace function public.agry_owner_cms_save(
 p_id uuid,p_expected_revision integer,p_title text,p_excerpt text,p_body text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare d agry_private.cms_documents;
begin
 perform agry_private.require_workspace_role(array['owner','editor']);
 if p_id is null or p_expected_revision is null or p_expected_revision<0 then
  raise invalid_parameter_value using message='Invalid CMS change';
 end if;
 select * into d from agry_private.cms_documents where id=p_id for update;
 if not found then return null; end if;
 if d.revision<>p_expected_revision then return '{"status":"conflict"}'::jsonb; end if;
 perform agry_private.cms_valid_text(p_title,p_excerpt,p_body);
 if (d.title,d.excerpt,d.body) is distinct from (p_title,p_excerpt,p_body) then
  update agry_private.cms_documents set title=p_title,excerpt=p_excerpt,body=p_body,revision=revision+1,
   updated_at=clock_timestamp() where id=p_id returning * into d;
 end if;
 return agry_private.cms_owner_projection(d,true);
end $$;

create or replace function agry_private.team_email(p_email text,p_role text)
returns text language plpgsql immutable set search_path='' as $$
declare address text := lower(btrim(p_email));
begin
 if p_role is null or p_role not in ('editor','reviewer') or address is null
  or char_length(address)>254 or address !~ '^[^@[:space:][:cntrl:]]+@[^@[:space:][:cntrl:]]+[.][^@[:space:][:cntrl:]]+$'
 then raise invalid_parameter_value using message='Enter a valid email address and team role'; end if;
 return address;
end $$;

create or replace function public.agry_team_list()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform agry_private.assert_owner_aal2();
 return coalesce((select jsonb_agg(to_jsonb(team) order by team.email) from (
  select m.user_id id,u.email,m.role,m.active,case when m.active then 'active' else 'revoked' end status
   from agry_private.admin_memberships m join auth.users u on u.id=m.user_id
  union all
  select i.id,i.email,i.role,false,case when i.state='revoked' then 'revoked'
    when i.expires_at<=now() then 'expired' else 'invited' end
   from agry_private.team_invitations i where i.state<>'accepted'
   and not exists(select 1 from agry_private.admin_memberships m where m.user_id=i.user_id)
 ) team),'[]'::jsonb);
end $$;

create or replace function public.agry_team_set_role(p_email text,p_role text)
returns void language plpgsql security definer set search_path='' as $$
declare address text; person uuid;
begin
 perform agry_private.assert_owner_aal2();
 address:=agry_private.team_email(p_email,p_role);
 perform pg_advisory_xact_lock(hashtextextended(address,0));
 -- Serialize role writes with invite acceptance and revocation.
 perform 1 from agry_private.team_invitations where email=address for update;
 select u.id into strict person from auth.users u where lower(u.email)=address
  and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now());
 if exists(select 1 from agry_private.team_invitations i join auth.users u on u.id=person
   where i.email=address and i.state<>'accepted' and coalesce(u.encrypted_password,'')='')
 then raise invalid_parameter_value using message='Recipient must finish setting a password first'; end if;
 insert into agry_private.admin_memberships(user_id,role,active) values(person,p_role,true)
  on conflict(user_id) do update set role=excluded.role,active=true
   where agry_private.admin_memberships.role<>'owner';
 if not found then raise insufficient_privilege using message='Owner memberships are protected'; end if;
 update agry_private.team_invitations set state='accepted',user_id=person,ticket_hash=null,attempt=null,lease_until=null
  where email=address;
exception when no_data_found or too_many_rows then
 raise invalid_parameter_value using message='No unique confirmed account for this email';
end $$;

create or replace function public.agry_team_revoke(p_user_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare address text; target uuid;
begin
 perform agry_private.assert_owner_aal2();
 select i.email into address from agry_private.team_invitations i where i.id=p_user_id;
 if not found then select lower(u.email) into address from auth.users u
  join agry_private.admin_memberships m on m.user_id=u.id where u.id=p_user_id; end if;
 if address is null then raise invalid_parameter_value using message='Unknown team member'; end if;
 perform pg_advisory_xact_lock(hashtextextended(address,0));
 perform 1 from agry_private.team_invitations where email=address for update;
 select m.user_id into target from agry_private.admin_memberships m join auth.users u on u.id=m.user_id
  where m.user_id=p_user_id or (lower(u.email)=address and m.user_id in
   (select i.user_id from agry_private.team_invitations i where i.id=p_user_id)) for update of m;
 if found then
  update agry_private.admin_memberships set active=false where user_id=target and role<>'owner';
  if not found then raise insufficient_privilege using message='Owner memberships are protected'; end if;
 end if;
 update agry_private.team_invitations set state='revoked',ticket_hash=null,attempt=null,lease_until=null where email=address;
end $$;

-- A previous unsuccessful delivery may be retried only for an unconfirmed
-- identity created by this invitation. Existing credentials are never replaced.
create or replace function agry_private.invite_target_allowed(p_email text,p_marker uuid,p_user_id uuid)
returns boolean language sql stable set search_path='' as $$
 select not exists (
  select 1 from auth.users u where lower(u.email)=p_email and (
   p_marker is null or u.email_confirmed_at is not null
   or (u.banned_until is not null and u.banned_until>now())
   or (p_user_id is not null and p_user_id<>u.id)
   or (u.raw_app_meta_data->>'agry_team_invitation') is distinct from p_marker::text
   or exists(select 1 from agry_private.admin_memberships m where m.user_id=u.id)
  )
 )
$$;

-- Creation requires a live owner. Only a digest of the short-lived ticket is kept.
create or replace function public.agry_team_issue_invite(p_email text,p_role text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare address text; i agry_private.team_invitations; ticket uuid:=gen_random_uuid();
 deadline timestamptz:=clock_timestamp()+interval '15 minutes';
begin
 perform agry_private.assert_owner_aal2();
 address:=agry_private.team_email(p_email,p_role);
 perform pg_advisory_xact_lock(hashtextextended(address,0));
 select * into i from agry_private.team_invitations where email=address for update;
 if i.state='issuing' and i.lease_until>now() then
  raise invalid_parameter_value using message='An invitation is being opened; retry shortly'; end if;
 if not agry_private.invite_target_allowed(address,i.creation_marker,i.user_id) then
  raise invalid_parameter_value using message='Account already exists. Use the existing account action for confirmed users'; end if;
 insert into agry_private.team_invitations(email,role,issuer,ticket_hash,expires_at,state)
 values(address,p_role,auth.uid(),sha256(convert_to(ticket::text,'UTF8')),deadline,'pending')
 on conflict(email) do update set role=excluded.role,issuer=excluded.issuer,ticket_hash=excluded.ticket_hash,
  expires_at=excluded.expires_at,state='pending',attempt=null,lease_until=null;
 return jsonb_build_object('ticket',ticket,'expiresAt',deadline);
end $$;

-- Only the redeem Edge Function can call these. Auth Admin never updates a password.
create or replace function public.agry_team_claim_invite(p_ticket uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare i agry_private.team_invitations;
begin
 select * into i from agry_private.team_invitations
  where ticket_hash=sha256(convert_to(p_ticket::text,'UTF8')) for update;
 if i.id is null or i.expires_at<=clock_timestamp()
    or not (i.state='pending' or (i.state='issuing' and i.lease_until<=clock_timestamp()))
    or not exists(select 1 from agry_private.admin_memberships m join auth.users owner on owner.id=m.user_id
     where m.user_id=i.issuer and m.role='owner' and m.active and owner.email_confirmed_at is not null
      and (owner.banned_until is null or owner.banned_until<=now()))
 then raise insufficient_privilege using message='Invitation unavailable'; end if;
 if not agry_private.invite_target_allowed(i.email,i.creation_marker,i.user_id) then
  raise insufficient_privilege using message='Invitation unavailable'; end if;
 update agry_private.team_invitations set state='issuing',attempt=gen_random_uuid(),
   lease_until=clock_timestamp()+interval '45 seconds' where id=i.id returning * into i;
 return jsonb_build_object('email',i.email,'marker',i.creation_marker,'attempt',i.attempt,'id',i.id,
  'userId',(select u.id from auth.users u where lower(u.email)=i.email));
end $$;

-- A rejected password or duplicate address has no useful provider result.
-- Release only the lease that made this request so the recipient can retry.
create or replace function public.agry_team_retry_invite(p_id uuid,p_attempt uuid)
returns void language sql security definer set search_path='' as $$
 update agry_private.team_invitations set state='pending',attempt=null,lease_until=null
 where id=p_id and state='issuing' and attempt=p_attempt
$$;

create or replace function public.agry_team_bind_invite(p_id uuid,p_attempt uuid,p_user_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare i agry_private.team_invitations;
begin
 select * into i from agry_private.team_invitations where id=p_id for update;
 if i.id is null or i.state<>'issuing' or i.attempt is distinct from p_attempt or i.lease_until<=clock_timestamp()
  or i.expires_at<=clock_timestamp() or (i.user_id is not null and i.user_id<>p_user_id)
  or not exists(select 1 from auth.users u where u.id=p_user_id and lower(u.email)=i.email
   and u.invited_at is not null and u.email_confirmed_at is null and (u.banned_until is null or u.banned_until<=now())
   and u.raw_app_meta_data->>'agry_team_invitation'=i.creation_marker::text)
  or exists(select 1 from agry_private.admin_memberships where user_id=p_user_id)
 then raise insufficient_privilege using message='Invitation unavailable'; end if;
 update agry_private.team_invitations set state='issued',user_id=p_user_id,attempt=null,lease_until=null where id=i.id;
 return true;
end $$;

-- The first verified Auth session can complete onboarding before TOTP enrollment.
-- The ticket, invited identity, verified email and a self-set password must all match.
create or replace function public.agry_team_accept_invite(p_ticket uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare i agry_private.team_invitations; person uuid:=auth.uid();
begin
 select * into i from agry_private.team_invitations where ticket_hash=sha256(convert_to(p_ticket::text,'UTF8')) for update;
 if i.id is null or person is null or i.user_id is distinct from person or i.expires_at<=clock_timestamp()
  or i.state not in ('issued','accepted') or coalesce(auth.jwt()->>'aal','') not in ('aal1','aal2')
  or not exists(select 1 from auth.users u join auth.sessions s on s.user_id=u.id where u.id=person
    and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now())
    and lower(u.email)=i.email and u.email_confirmed_at is not null and coalesce(u.encrypted_password,'')<>''
    and (u.banned_until is null or u.banned_until<=now()))
  or not exists(select 1 from agry_private.admin_memberships m join auth.users u on u.id=m.user_id
   where m.user_id=i.issuer and m.role='owner' and m.active and u.email_confirmed_at is not null
    and (u.banned_until is null or u.banned_until<=now()))
 then raise insufficient_privilege using message='Invitation unavailable'; end if;
 if i.state='accepted' then return true; end if;
 insert into agry_private.admin_memberships(user_id,role,active) values(person,i.role,true)
  on conflict(user_id) do nothing;
 if not found then raise insufficient_privilege using message='Invitation unavailable'; end if;
 update agry_private.team_invitations set state='accepted' where id=i.id;
 return true;
end $$;

revoke all on function agry_private.team_email(text,text),agry_private.invite_target_allowed(text,uuid,uuid),public.agry_team_list(),
 public.agry_team_set_role(text,text),public.agry_team_revoke(uuid),public.agry_team_issue_invite(text,text),
 public.agry_team_accept_invite(uuid),public.agry_team_claim_invite(uuid),public.agry_team_bind_invite(uuid,uuid,uuid),public.agry_team_retry_invite(uuid,uuid)
 from public,anon,authenticated,service_role;
grant execute on function public.agry_team_list(),public.agry_team_set_role(text,text),public.agry_team_revoke(uuid),
 public.agry_team_issue_invite(text,text),public.agry_team_accept_invite(uuid) to authenticated;
grant execute on function public.agry_team_claim_invite(uuid),public.agry_team_bind_invite(uuid,uuid,uuid),public.agry_team_retry_invite(uuid,uuid) to service_role;
commit;
