-- Reviewed release gate: apply only after registration/outbox schema, in the dedicated AGRYDEV project.
-- Does not create any auth account or activate any membership.
begin;
create table if not exists agry_private.admin_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','editor','reviewer')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table agry_private.admin_memberships enable row level security;
revoke all on agry_private.admin_memberships from public, anon, authenticated, service_role;

-- Holds only a boolean about the caller. Used after password validation, before enrolling TOTP.
create or replace function public.agry_may_enroll_owner_mfa()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from agry_private.admin_memberships m
    join auth.users u on u.id = m.user_id
    where m.user_id = auth.uid() and m.active and m.role = 'owner'
      and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until <= now())
      and auth.jwt()->>'aal' in ('aal1','aal2')
  )
$$;
revoke all on function public.agry_may_enroll_owner_mfa() from public, anon, authenticated, service_role;
grant execute on function public.agry_may_enroll_owner_mfa() to authenticated;

-- Repeated by every privileged RPC. Never trust a role from user metadata or UI.
-- Also check a still-verified TOTP factor so a revoked factor blocks the inbox even with a stale JWT.
create or replace function agry_private.assert_owner_aal2()
returns void language plpgsql stable security definer set search_path = ''
as $$
begin
  if (auth.jwt()->>'aal') is distinct from 'aal2'
     or not (coalesce(auth.jwt()->'amr','[]'::jsonb) @> '[{"method":"totp"}]'::jsonb)
     or not public.agry_may_enroll_owner_mfa()
     or not exists (
       select 1 from auth.sessions s
       where s.user_id = auth.uid() and s.id::text = auth.jwt()->>'session_id'
     )
     or not exists (
       select 1 from auth.mfa_factors f
       where f.user_id = auth.uid() and f.factor_type = 'totp' and f.status = 'verified'
     )
  then raise insufficient_privilege using message = 'AGRYDEV owner with verified MFA required'; end if;
end;
$$;
revoke all on function agry_private.assert_owner_aal2() from public, anon, authenticated, service_role;

create index if not exists agry_submissions_inbox_cursor on agry_private.submissions(received_at desc, reference desc);
create index if not exists agry_submissions_inbox_kind_cursor on agry_private.submissions(kind, received_at desc, reference desc);

-- The index view returns no names, email, phone or payload. Keyset continuation is stable on tied timestamps.
create or replace function public.agry_owner_inbox_page(
  p_limit integer default 20, p_kind text default null,
  p_before_received_at timestamptz default null, p_before_reference text default null
) returns table(reference text, kind text, received_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform agry_private.assert_owner_aal2();
  if p_limit is null or p_limit < 1 or p_limit > 51
     or (p_kind is not null and p_kind not in ('contact','registration','partnership'))
     or ((p_before_received_at is null) <> (p_before_reference is null))
     or (p_before_reference is not null and p_before_reference !~ '^AGRY-[0-9A-F]{24}$')
     or (p_before_received_at is not null and not isfinite(p_before_received_at))
  then raise invalid_parameter_value using message='Invalid inbox filter or cursor'; end if;

  return query
    select s.reference,s.kind,s.received_at from agry_private.submissions s
    where (p_kind is null or s.kind = p_kind)
      and (p_before_received_at is null or (s.received_at,s.reference) < (p_before_received_at,p_before_reference))
    order by s.received_at desc,s.reference desc
    limit p_limit;
end;
$$;
revoke all on function public.agry_owner_inbox_page(integer,text,timestamptz,text) from public, anon, authenticated, service_role;
grant execute on function public.agry_owner_inbox_page(integer,text,timestamptz,text) to authenticated;

-- Full data is loaded only on opening one item. Excludes idempotency keys, tokens, and outbox internals.
create or replace function public.agry_owner_inbox_detail(p_reference text)
returns table(reference text, kind text, received_at timestamptz, privacy_notice_version text, fields jsonb)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform agry_private.assert_owner_aal2();
  if p_reference is null or p_reference !~ '^AGRY-[0-9A-F]{24}$'
  then raise invalid_parameter_value using message='Invalid submission reference'; end if;

  return query
    select s.reference,s.kind,s.received_at,s.privacy_notice_version,
      coalesce((
        select jsonb_object_agg(f.key,f.value)
        from jsonb_each(s.payload) as f(key,value)
        where f.key in ('name','email','phone','track','category','age','location','stage','landAccess',
          'growingSize','priorities','bottleneck','organization','role','partnershipType','cohortScale',
          'meetingFormat','message')
      ),'{}'::jsonb)
    from agry_private.submissions s where s.reference = p_reference;
end;
$$;
revoke all on function public.agry_owner_inbox_detail(text) from public, anon, authenticated, service_role;
grant execute on function public.agry_owner_inbox_detail(text) to authenticated;
commit;
