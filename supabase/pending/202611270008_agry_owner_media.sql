-- Media catalog only, dependent on the verified owner/AAL2 gate. No bucket,
-- credentials, public routes, publishing, form, or existing record changes.
begin;
create table if not exists agry_private.media_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  state text not null default 'pending' check (state in ('pending','ready','archived')),
  mime text not null check (mime in ('image/jpeg','image/png','image/webp')),
  size_bytes integer not null check (size_bytes between 24 and 3145728),
  width integer not null check (width between 1 and 4096),
  height integer not null check (height between 1 and 4096 and height::bigint * width <= 8500000),
  filename text not null check (filename ~ '^[A-Za-z0-9][A-Za-z0-9._ -]{0,116}\.(jpg|png|webp)$' and filename !~ '\.\.'),
  alt_text text not null check (char_length(btrim(alt_text)) between 1 and 180 and alt_text !~ '[[:cntrl:]]'),
  credit text not null check (char_length(btrim(credit)) between 1 and 220 and credit !~ '[[:cntrl:]]'),
  rights text not null check (rights in ('owned','licensed','review')),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  unique (owner_id,sha256),
  unique (id,owner_id)
);
create index if not exists agry_media_owner_state_ridx on agry_private.media_assets(owner_id,state,created_at desc,id desc);
create table if not exists agry_private.media_references (
  asset_id uuid not null,
  owner_id uuid not null,
  reference_key text not null check (reference_key ~ '^[A-Za-z0-9][A-Za-z0-9 /._:#-]{0,179}$'),
  scope text not null check (scope in ('draft','published','scheduled')),
  primary key (asset_id,owner_id,reference_key,scope),
  foreign key (asset_id,owner_id) references agry_private.media_assets(id,owner_id) on delete restrict
);
alter table agry_private.media_assets enable row level security;
alter table agry_private.media_references enable row level security;
revoke all on agry_private.media_assets,agry_private.media_references from public,anon,authenticated,service_role;

-- A publishing transaction must register all references before making an
-- object eligible for use. Serialize that operation against archive/restore.
create or replace function agry_private.require_ready_media_reference() returns trigger
language plpgsql security definer set search_path = '' as $$
declare current_state text;
begin
 select a.state into current_state from agry_private.media_assets a where a.id=new.asset_id and a.owner_id=new.owner_id for update;
 if current_state is distinct from 'ready' then raise check_violation using message='Only ready private media can receive a reference'; end if;
 return new;
end
$$;
revoke all on function agry_private.require_ready_media_reference() from public,anon,authenticated,service_role;
drop trigger if exists agry_media_reference_guard on agry_private.media_references;
create trigger agry_media_reference_guard before insert or update on agry_private.media_references
 for each row execute function agry_private.require_ready_media_reference();

create or replace function agry_private.media_view(i agry_private.media_assets) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',i.id,'state',i.state,'mime',i.mime,'size',i.size_bytes,'width',i.width,
 'height',i.height,'filename',i.filename,'alt',i.alt_text,'credit',i.credit,'rights',i.rights,
 'createdAt',i.created_at,'updatedAt',i.updated_at,
 'references',(select count(*)::integer from agry_private.media_references r where r.asset_id=i.id and r.owner_id=i.owner_id))
$$;
revoke all on function agry_private.media_view(agry_private.media_assets) from public,anon,authenticated,service_role;

create or replace function public.agry_owner_media_list(p_archived boolean,p_limit integer,p_at timestamptz,p_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid;
begin
 perform agry_private.assert_owner_aal2(); u := auth.uid();
 if p_archived is null or p_limit is null or p_limit < 1 or p_limit > 31 or
    ((p_at is null)<>(p_id is null)) or (p_at is not null and not isfinite(p_at)) then
   raise invalid_parameter_value using message='Invalid media query';
 end if;
 return coalesce((select jsonb_agg(agry_private.media_view(q) order by q.created_at desc,q.id desc)
  from (select a.* from agry_private.media_assets a where a.owner_id=u
    and a.state=case when p_archived then 'archived' else 'ready' end
    and (p_at is null or (a.created_at,a.id)<(p_at,p_id))
    order by a.created_at desc,a.id desc limit p_limit) q),'[]'::jsonb);
end
$$;

create or replace function public.agry_owner_media_reserve(p_sha text,p_mime text,p_size integer,p_width integer,
 p_height integer,p_filename text,p_alt text,p_credit text,p_rights text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid; i agry_private.media_assets;
begin
 perform agry_private.assert_owner_aal2(); u := auth.uid();
 -- Include pending/archive records in quota; abandoned reservations never
 -- require deleting an object to recover a lost upload acknowledgement.
 perform pg_advisory_xact_lock(hashtextextended(u::text,271107));
 select a.* into i from agry_private.media_assets a where a.owner_id=u and a.sha256=p_sha for update;
 if found then
   if (i.mime,i.size_bytes,i.width,i.height) is distinct from (p_mime,p_size,p_width,p_height) then
     raise invalid_parameter_value using message='Conflicting media metadata';
   end if;
   return agry_private.media_view(i);
 end if;
 if (select count(*) from agry_private.media_assets a where a.owner_id=u)>=256
   or (select coalesce(sum(a.size_bytes),0) from agry_private.media_assets a where a.owner_id=u) + p_size > 268435456 then
   return jsonb_build_object('error','media_quota');
 end if;
 insert into agry_private.media_assets(owner_id,sha256,mime,size_bytes,width,height,filename,alt_text,credit,rights)
  values(u,p_sha,p_mime,p_size,p_width,p_height,p_filename,p_alt,p_credit,p_rights) returning * into i;
 return agry_private.media_view(i);
end
$$;

create or replace function public.agry_owner_media_finish(p_id uuid,p_sha text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare i agry_private.media_assets;
begin
 perform agry_private.assert_owner_aal2();
 select a.* into i from agry_private.media_assets a where a.id=p_id and a.owner_id=auth.uid() and a.sha256=p_sha for update;
 if not found or i.state='archived' then return null; end if;
 if i.state='pending' then update agry_private.media_assets set state='ready',updated_at=clock_timestamp() where id=i.id returning * into i; end if;
 return agry_private.media_view(i);
end
$$;

create or replace function public.agry_owner_media_read(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare i agry_private.media_assets;
begin
 perform agry_private.assert_owner_aal2();
 select a.* into i from agry_private.media_assets a where a.id=p_id and a.owner_id=auth.uid() and a.state='ready';
 if not found then return null; end if;
 return agry_private.media_view(i) || jsonb_build_object('sha256',i.sha256);
end
$$;

create or replace function public.agry_owner_media_update(p_id uuid,p_expected_at timestamptz,p_alt text,p_credit text,p_rights text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare i agry_private.media_assets;
begin
 perform agry_private.assert_owner_aal2();
 select a.* into i from agry_private.media_assets a where a.id=p_id and a.owner_id=auth.uid() and a.state='ready' for update;
 if not found then return null; end if;
 if i.updated_at is distinct from p_expected_at then return jsonb_build_object('error','media_stale'); end if;
 update agry_private.media_assets set alt_text=p_alt,credit=p_credit,rights=p_rights,updated_at=clock_timestamp()
  where id=i.id returning * into i;
 return agry_private.media_view(i);
end
$$;

create or replace function public.agry_owner_media_archive(p_id uuid,p_archived boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare i agry_private.media_assets;
begin
 perform agry_private.assert_owner_aal2();
 select a.* into i from agry_private.media_assets a where a.id=p_id and a.owner_id=auth.uid() and a.state<>'pending' for update;
 if not found or p_archived is null then return null; end if;
 if p_archived and exists(select 1 from agry_private.media_references r where r.asset_id=i.id and r.owner_id=i.owner_id) then
   return jsonb_build_object('error','media_in_use');
 end if;
 if (i.state='archived')<>p_archived then
   update agry_private.media_assets set state=case when p_archived then 'archived' else 'ready' end,updated_at=clock_timestamp()
    where id=i.id returning * into i;
 end if;
 return agry_private.media_view(i);
end
$$;

revoke all on function public.agry_owner_media_list(boolean,integer,timestamptz,uuid),
  public.agry_owner_media_reserve(text,text,integer,integer,integer,text,text,text,text),
  public.agry_owner_media_finish(uuid,text),public.agry_owner_media_read(uuid),
  public.agry_owner_media_update(uuid,timestamptz,text,text,text),
  public.agry_owner_media_archive(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.agry_owner_media_list(boolean,integer,timestamptz,uuid),
  public.agry_owner_media_reserve(text,text,integer,integer,integer,text,text,text,text),
  public.agry_owner_media_finish(uuid,text),public.agry_owner_media_read(uuid),
  public.agry_owner_media_update(uuid,timestamptz,text,text,text),
  public.agry_owner_media_archive(uuid,boolean) to authenticated;

-- Explicit small-install fallback; bytes are in a separate private table so
-- list, metadata detail, or form APIs cannot include them accidentally.
create table if not exists agry_private.media_quarantine_bytes (
 asset_id uuid primary key,
 owner_id uuid not null,
 body bytea not null check(octet_length(body) between 24 and 1572864),
 foreign key (asset_id,owner_id) references agry_private.media_assets(id,owner_id) on delete restrict
);
create index if not exists agry_media_inline_owner on agry_private.media_quarantine_bytes(owner_id);
alter table agry_private.media_quarantine_bytes enable row level security;
revoke all on agry_private.media_quarantine_bytes from public,anon,authenticated,service_role;

create or replace function public.agry_owner_media_inline_save(p_sha text,p_mime text,p_size integer,p_width integer,
 p_height integer,p_filename text,p_alt text,p_credit text,p_rights text,p_payload text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid; payload bytea; i agry_private.media_assets; reserved jsonb;
begin
 perform agry_private.assert_owner_aal2(); u := auth.uid();
 if p_payload is null or length(p_payload)>2097152 or p_size is null or p_size not between 24 and 1572864
    or p_sha is null or p_sha !~ '^[a-f0-9]{64}$' or p_mime not in ('image/png','image/jpeg','image/webp') then
  raise invalid_parameter_value using message='Invalid media payload';
 end if;
 begin payload:=decode(p_payload,'base64'); exception when invalid_parameter_value then
  raise invalid_parameter_value using message='Invalid media encoding';
 end;
 if octet_length(payload)<>p_size or encode(sha256(payload),'hex')<>p_sha or not coalesce(
  case p_mime when 'image/png' then substring(payload,1,8)=decode('89504e470d0a1a0a','hex')
   when 'image/jpeg' then substring(payload,1,2)=decode('ffd8','hex') and substring(payload,p_size-1,2)=decode('ffd9','hex')
   when 'image/webp' then substring(payload,1,4)=decode('52494646','hex') and substring(payload,9,4)=decode('57454250','hex') end,false) then
  raise invalid_parameter_value using message='Media signature does not match';
 end if;
 -- The R2 reservation RPC uses the same lock seed, so quota and duplicate
 -- metadata are serialized even when deploy versions briefly overlap.
 perform pg_advisory_xact_lock(hashtextextended(u::text,271107));
 select a.* into i from agry_private.media_assets a where a.owner_id=u and a.sha256=p_sha for update;
 if found and i.state='archived' then return jsonb_build_object('error','media_archived'); end if;
 if found and i.state='ready' then
  if not exists(select 1 from agry_private.media_quarantine_bytes b where b.asset_id=i.id and b.owner_id=u and b.body=payload) then
   return jsonb_build_object('error','media_storage_mismatch');
  end if;
  return agry_private.media_view(i)||jsonb_build_object('deduplicated',true);
 end if;
 if (select coalesce(sum(octet_length(b.body)),0) from agry_private.media_quarantine_bytes b where b.owner_id=u) + p_size>25165824 then
  return jsonb_build_object('error','media_quota');
 end if;
 reserved:=public.agry_owner_media_reserve(p_sha,p_mime,p_size,p_width,p_height,p_filename,p_alt,p_credit,p_rights);
 if reserved?'error' then return reserved; end if;
 insert into agry_private.media_quarantine_bytes(asset_id,owner_id,body)
  values((reserved->>'id')::uuid,u,payload);
 return public.agry_owner_media_finish((reserved->>'id')::uuid,p_sha)||jsonb_build_object('deduplicated',false);
end
$$;

create or replace function public.agry_owner_media_inline_read(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 perform agry_private.assert_owner_aal2();
 select agry_private.media_view(a)||jsonb_build_object('sha256',a.sha256,'payload',replace(encode(b.body,'base64'),chr(10),''))
 into result from agry_private.media_assets a join agry_private.media_quarantine_bytes b
 on b.asset_id=a.id and b.owner_id=a.owner_id where a.id=p_id and a.owner_id=auth.uid() and a.state='ready';
 return result;
end
$$;
revoke all on function public.agry_owner_media_inline_save(text,text,integer,integer,integer,text,text,text,text,text),
  public.agry_owner_media_inline_read(uuid) from public,anon,authenticated,service_role;
grant execute on function public.agry_owner_media_inline_save(text,text,integer,integer,integer,text,text,text,text,text),
  public.agry_owner_media_inline_read(uuid) to authenticated;

commit;
