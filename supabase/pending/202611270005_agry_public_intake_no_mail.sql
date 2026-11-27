-- Mail-disabled public intake. Apply after the original private submissions schema is verified.
-- This does not activate any website form, notifications, worker, or route.
begin;
create table if not exists agry_private.intake_rate_buckets (
  bucket_kind text not null check (bucket_kind in ('global','mail')),
  bucket_start timestamptz not null,
  subject text not null check (subject = '-' or subject ~ '^[0-9a-f]{64}$'),
  hits integer not null check (hits > 0),
  primary key (bucket_kind,bucket_start,subject)
);
alter table agry_private.intake_rate_buckets enable row level security;
revoke all on agry_private.intake_rate_buckets from public,anon,authenticated,service_role;
create index if not exists intake_rate_by_age on agry_private.intake_rate_buckets(bucket_start);

create or replace function public.agry_insert_submission_no_mail(
  p_kind text,p_data jsonb,p_idempotency_key uuid,p_challenge_hash text,p_notice_version text,p_email_rate_hash text
) returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
  v_challenge_key uuid;
  v_existing agry_private.submissions%rowtype;
  v_reference text;
  v_allowed text[];
  v_now timestamptz:=clock_timestamp();
  v_glob timestamptz:=date_bin('10 minutes'::interval,v_now,'2020-01-01T00:00:00Z'::timestamptz);
  v_mail timestamptz:=date_bin('1 hour'::interval,v_now,'2020-01-01T00:00:00Z'::timestamptz);
  v_retry integer;
begin
  if p_kind is null or p_kind not in ('contact','registration','partnership')
     or p_idempotency_key is null
     or p_idempotency_key::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     or p_challenge_hash is null or p_challenge_hash !~ '^[0-9a-f]{64}$'
     or p_email_rate_hash is null or p_email_rate_hash !~ '^[0-9a-f]{64}$'
     or p_notice_version is null or p_notice_version !~ '^[A-Za-z0-9._-]{1,64}$'
     or jsonb_typeof(p_data) is distinct from 'object'
     or octet_length(p_data::text) > 14000
     or p_data->'privacyAcknowledged' is distinct from 'true'::jsonb
     or jsonb_typeof(p_data->'name') is distinct from 'string'
     or length(btrim(p_data->>'name')) not between 1 and 120
     or jsonb_typeof(p_data->'email') is distinct from 'string'
     or length(p_data->>'email') not between 3 and 254
   then raise invalid_parameter_value using message='Invalid public submission'; end if;

  v_allowed:=case p_kind
    when 'contact' then array['name','email','phone','message','privacyAcknowledged']
    when 'registration' then array['name','email','phone','track','category','age','location','stage','landAccess','growingSize','priorities','bottleneck','privacyAcknowledged','ageConfirmed']
    else array['name','email','phone','organization','role','partnershipType','cohortScale','meetingFormat','message','privacyAcknowledged']
  end;
  if exists (
    select from jsonb_each(p_data) f(k,v)
    where not(f.k=any(v_allowed))
      or (f.k not in ('privacyAcknowledged','ageConfirmed','priorities') and jsonb_typeof(f.v)<>'string')
      or (f.k='priorities' and jsonb_typeof(f.v)<>'array')
  ) or (p_kind='contact' and nullif(btrim(p_data->>'message'),'') is null)
    or (p_kind='partnership' and (nullif(btrim(p_data->>'organization'),'') is null or nullif(btrim(p_data->>'partnershipType'),'') is null))
    or (p_kind='registration' and (
      p_data->'ageConfirmed' is distinct from 'true'::jsonb
      or nullif(btrim(p_data->>'track'),'') is null
      or nullif(btrim(p_data->>'phone'),'') is null
      or ((p_data?'age') and (p_data->>'age') !~ '^(1[89]|[2-9][0-9]|1[01][0-9]|120)$')
    ))
  then raise invalid_parameter_value using message='Invalid public submission fields'; end if;
  if p_data?'priorities' and (
      jsonb_array_length(p_data->'priorities') > 3 or exists (
        select from jsonb_array_elements(p_data->'priorities') x(v)
        where jsonb_typeof(x.v) <> 'string' or length(x.v #>> '{}') not between 1 and 120
      ))
  then raise invalid_parameter_value using message='Invalid public submission fields'; end if;

  -- Serialize same-key retries on the receipt, and still atomically bind each challenge to one attempt.
  perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key::text,5202026));
  select * into v_existing from agry_private.submissions s where s.idempotency_key=p_idempotency_key;
  if found and (v_existing.kind,v_existing.payload) is distinct from (p_kind,p_data) then
    return '{"status":"conflict"}'::jsonb;
  end if;
  if v_existing.reference is not null and exists(
    select from agry_private.notification_outbox n where n.submission_reference=v_existing.reference
  ) then
    -- Never re-label an old, mail-queued submission as notification-free.
    return '{"status":"conflict"}'::jsonb;
  end if;
  begin
    insert into agry_private.challenge_redemptions(challenge_hash,idempotency_key)
      values(p_challenge_hash,p_idempotency_key) on conflict(challenge_hash) do nothing;
    select c.idempotency_key into strict v_challenge_key from agry_private.challenge_redemptions c where c.challenge_hash=p_challenge_hash;
    if v_challenge_key<>p_idempotency_key then return '{"status":"challenge_replayed"}'::jsonb; end if;
    if v_existing.reference is not null then
      return jsonb_build_object('status','accepted','reference',v_existing.reference,'replayed',true);
    end if;

    -- Global and per-email (HMAC pseudonym) limits apply atomically only to a new accepted submission.
    -- Existing retries never consume a slot. No IP, cleartext email or challenge token is stored here.
    insert into agry_private.intake_rate_buckets as b values('global',v_glob,'-',1)
      on conflict(bucket_kind,bucket_start,subject) do update set hits=b.hits+1 where b.hits<120;
    if not found then
      v_retry:=greatest(1,ceil(extract(epoch from v_glob+'10 minutes'::interval-v_now))::int);
      raise exception using errcode='P4011',message='Global intake rate limit';
    end if;
    insert into agry_private.intake_rate_buckets as b values('mail',v_mail,p_email_rate_hash,1)
      on conflict(bucket_kind,bucket_start,subject) do update set hits=b.hits+1 where b.hits<3;
    if not found then
      v_retry:=greatest(1,ceil(extract(epoch from v_mail+'1 hour'::interval-v_now))::int);
      raise exception using errcode='P4011',message='Intake contact rate limit';
    end if;

    delete from agry_private.intake_rate_buckets where bucket_start<v_now-'24 hours'::interval;
    delete from agry_private.challenge_redemptions where redeemed_at<v_now-'24 hours'::interval;
    insert into agry_private.submissions(idempotency_key,kind,payload,privacy_notice_version)
      values(p_idempotency_key,p_kind,p_data,p_notice_version) returning reference into v_reference;
  exception when sqlstate 'P4011' then
    -- Savepoint rollback also restores prior counters and the freshness binding.
    return jsonb_build_object('status','rate_limited','retry_after',v_retry);
  end;
  return jsonb_build_object('status','accepted','reference',v_reference,'replayed',false);
end;
$$;
revoke all on function public.agry_insert_submission_no_mail(text,jsonb,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.agry_insert_submission_no_mail(text,jsonb,uuid,text,text,text) to service_role;
commit;
