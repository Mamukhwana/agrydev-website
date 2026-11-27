-- Starter migration: review in an isolated Supabase project BEFORE approval.
-- This is not an instruction to deploy or send communications.
begin;

create schema agry_private;
revoke all on schema agry_private from public, anon, authenticated, service_role;

create table agry_private.submissions (
  reference text primary key
    default ('AGRY-' || upper(left(replace(gen_random_uuid()::text, '-', ''),24)))
    check (reference ~ '^AGRY-[0-9A-F]{24}$'),
  idempotency_key uuid not null unique,
  kind text not null check (kind in ('contact','registration','partnership')),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  privacy_notice_version text not null check (privacy_notice_version ~ '^[A-Za-z0-9._-]{1,64}$'),
  received_at timestamptz not null default clock_timestamp()
);

-- Cloudflare token redemption is eventually consistent. Store only its
-- high-entropy token digest, never the token or IP. The unique key serializes
-- redemption even when separate requests both receive Siteverify success.
create table agry_private.challenge_redemptions (
  challenge_hash text primary key check (challenge_hash ~ '^[0-9a-f]{64}$'),
  idempotency_key uuid not null,
  redeemed_at timestamptz not null default clock_timestamp()
);
create index challenge_redemptions_by_age
  on agry_private.challenge_redemptions(redeemed_at);

-- This queue contains no email address, sender, token or copied PII.
-- A later separately approved operations worker must map kind to verified
-- internal recipients, resolve the private submission and retry delivery.
create table agry_private.notification_outbox (
  submission_reference text primary key references agry_private.submissions(reference) on delete cascade,
  route text not null check (route in ('contact','registration','partnership')),
  status text not null default 'queued' check (status in ('queued','processing','sent','dead')),
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default clock_timestamp(),
  created_at timestamptz not null default clock_timestamp(),
  sent_at timestamptz,
  check ((status = 'sent') = (sent_at is not null))
);
create index notification_outbox_ready on agry_private.notification_outbox(available_at)
  where status = 'queued';

alter table agry_private.submissions enable row level security;
alter table agry_private.challenge_redemptions enable row level security;
alter table agry_private.notification_outbox enable row level security;
revoke all on all tables in schema agry_private from public, anon, authenticated, service_role;

create function public.agry_insert_submission(
  p_kind text, p_data jsonb, p_idempotency_key uuid, p_challenge_hash text, p_notice_version text
) returns jsonb
language plpgsql
security definer set search_path = ''
as $$
declare
  v_owner_key uuid;
  v_reference text;
  v_kind text;
  v_payload jsonb;
begin
  if p_kind is null or p_kind not in ('contact','registration','partnership')
     or p_idempotency_key is null
     or p_idempotency_key::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     or p_challenge_hash is null or p_challenge_hash !~ '^[0-9a-f]{64}$'
     or p_notice_version is null or p_notice_version !~ '^[A-Za-z0-9._-]{1,64}$'
     or jsonb_typeof(p_data) is distinct from 'object'
     or octet_length(p_data::text) > 14000
     or p_data->'privacyAcknowledged' is distinct from 'true'::jsonb
     or jsonb_typeof(p_data->'name') is distinct from 'string'
     or length(btrim(p_data->>'name')) not between 1 and 120
     or jsonb_typeof(p_data->'email') is distinct from 'string'
     or length(p_data->>'email') not between 3 and 254 then
    raise exception 'invalid submission claim' using errcode = '22023';
  end if;
  if exists (
    select from jsonb_each(p_data) as fld(k,v)
    where k not in ('privacyAcknowledged','name','email','phone','track','category','age',
      'location','stage','landAccess','growingSize','priorities','bottleneck','organization',
      'role','partnershipType','cohortScale','meetingFormat','message')
      or (k not in ('privacyAcknowledged','priorities') and jsonb_typeof(v) <> 'string')
      or (k = 'priorities' and jsonb_typeof(v) not in ('string','array'))
  ) then
    raise exception 'invalid submission fields' using errcode = '22023';
  end if;

  insert into agry_private.challenge_redemptions(challenge_hash,idempotency_key)
    values (p_challenge_hash,p_idempotency_key)
    on conflict (challenge_hash) do nothing;
  select idempotency_key into strict v_owner_key from agry_private.challenge_redemptions
    where challenge_hash=p_challenge_hash;
  if v_owner_key <> p_idempotency_key then return '{"status":"challenge_replayed"}'::jsonb; end if;

  insert into agry_private.submissions as s(idempotency_key,kind,payload,privacy_notice_version)
    values (p_idempotency_key,p_kind,p_data,p_notice_version)
    on conflict (idempotency_key) do nothing returning s.reference into v_reference;
  if found then
    insert into agry_private.notification_outbox(submission_reference,route)
      values (v_reference,p_kind);
  else
    select reference,kind,payload into strict v_reference,v_kind,v_payload
    from agry_private.submissions where idempotency_key=p_idempotency_key;
    if (v_kind,v_payload) is distinct from (p_kind,p_data) then
      return '{"status":"conflict"}'::jsonb;
    end if;
    if not exists (select from agry_private.notification_outbox
        where submission_reference=v_reference) then
      raise exception 'submission notification integrity failed' using errcode = '23514';
    end if;
  end if;
  return jsonb_build_object('status','accepted','reference',v_reference);
end;
$$;

revoke execute on function public.agry_insert_submission(text,jsonb,uuid,text,text)
  from public, anon, authenticated, service_role;
grant execute on function public.agry_insert_submission(text,jsonb,uuid,text,text) to service_role;
commit;
