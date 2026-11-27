-- Additive page/blog CMS; requires the existing owner MFA assertion.
-- No public fallback or publication is seeded by this migration.
begin;

create table if not exists agry_private.cms_documents (
 id uuid primary key default gen_random_uuid(),
 kind text not null check (kind in ('page','post')),
 slug text not null check (char_length(slug) between 1 and 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text not null check (char_length(title) between 1 and 140 and btrim(title) <> ''),
 excerpt text not null default '' check (char_length(excerpt) <= 360),
 body text not null default '' check (char_length(body) <= 12000),
 revision integer not null default 0 check (revision >= 0),
 active_release integer,
 previous_release integer,
 published_at timestamptz,
 updated_at timestamptz not null default clock_timestamp(),
 unique (kind,slug),
 check (published_at is null or active_release is not null),
 check (active_release is null or active_release < revision),
 check (previous_release is null or (active_release is not null and previous_release <> active_release and previous_release < revision))
);

create table if not exists agry_private.cms_releases (
 document_id uuid not null references agry_private.cms_documents(id) on delete cascade,
 revision integer not null check (revision >= 0),
 title text not null check (char_length(title) between 1 and 140 and btrim(title) <> ''),
 excerpt text not null check (char_length(excerpt) <= 360),
 body text not null check (char_length(body) <= 12000),
 primary key (document_id,revision)
);

do $checks$
begin
 if not exists(select 1 from pg_constraint where conrelid='agry_private.cms_documents'::regclass and conname='agry_cms_active_snapshot') then
  alter table agry_private.cms_documents add constraint agry_cms_active_snapshot
   foreign key (id,active_release) references agry_private.cms_releases(document_id,revision) deferrable initially deferred;
 end if;
 if not exists(select 1 from pg_constraint where conrelid='agry_private.cms_documents'::regclass and conname='agry_cms_previous_snapshot') then
  alter table agry_private.cms_documents add constraint agry_cms_previous_snapshot
   foreign key (id,previous_release) references agry_private.cms_releases(document_id,revision) deferrable initially deferred;
 end if;
end $checks$;

-- Production access only through the explicitly granted RPCs below. A
-- service-role request also receives no direct table or RPC privileges.
alter table agry_private.cms_documents enable row level security;
alter table agry_private.cms_releases enable row level security;
revoke all on agry_private.cms_documents,agry_private.cms_releases from public,anon,authenticated,service_role;
create index if not exists agry_cms_visible_listing
 on agry_private.cms_documents (kind,published_at desc,slug) where published_at is not null;
create index if not exists agry_cms_owner_listing
 on agry_private.cms_documents (kind,updated_at desc,slug);

create or replace function agry_private.cms_valid_kind(p_kind text) returns void
language plpgsql immutable set search_path='' as $$
begin
 if p_kind is null or p_kind not in ('page','post') then
  raise invalid_parameter_value using message='Invalid CMS content kind';
 end if;
end $$;

create or replace function agry_private.cms_valid_slug(p_slug text) returns void
language plpgsql immutable set search_path='' as $$
begin
 if p_slug is null or char_length(p_slug) not between 1 and 80
   or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
  raise invalid_parameter_value using message='Invalid CMS slug';
 end if;
end $$;

create or replace function agry_private.cms_valid_text(p_title text,p_excerpt text,p_body text) returns void
language plpgsql immutable set search_path='' as $$
begin
 if p_title is null or char_length(p_title) not between 1 and 140 or btrim(p_title)=''
   or p_excerpt is null or char_length(p_excerpt)>360 or p_body is null or char_length(p_body)>12000
   or p_title ~ '[[:cntrl:]]' or p_excerpt ~ '[[:cntrl:]]'
   or translate(p_body,E'\n\r\t','') ~ '[[:cntrl:]]' then
  raise invalid_parameter_value using message='Invalid CMS copy';
 end if;
end $$;

create or replace function agry_private.cms_owner_projection(d agry_private.cms_documents,detailed boolean)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',d.id,'kind',d.kind,'slug',d.slug,'title',d.title,
  'revision',d.revision,'publishedRevision',case when d.published_at is not null then d.active_release end,
  'updatedAt',d.updated_at)
 || case when detailed then jsonb_build_object('excerpt',d.excerpt,'body',d.body) else '{}'::jsonb end
$$;

revoke all on function agry_private.cms_valid_kind(text),agry_private.cms_valid_slug(text),
 agry_private.cms_valid_text(text,text,text),agry_private.cms_owner_projection(agry_private.cms_documents,boolean)
 from public,anon,authenticated,service_role;

create or replace function public.agry_owner_cms_list(p_kind text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform agry_private.assert_owner_aal2();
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
 perform agry_private.assert_owner_aal2();
 if p_id is null then raise invalid_parameter_value using message='Invalid CMS identifier'; end if;
 select * into d from agry_private.cms_documents where id=p_id;
 if not found then return null; end if;
 return agry_private.cms_owner_projection(d,true);
end $$;

create or replace function public.agry_owner_cms_create(p_kind text,p_slug text,p_title text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare d agry_private.cms_documents;
begin
 perform agry_private.assert_owner_aal2();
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
 perform agry_private.assert_owner_aal2();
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

create or replace function public.agry_owner_cms_release(p_id uuid,p_expected_revision integer,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d agry_private.cms_documents;
 r agry_private.cms_releases;
 moment timestamptz;
begin
 perform agry_private.assert_owner_aal2();
 if p_id is null or p_expected_revision is null or p_expected_revision<0 or p_action is null
   or p_action not in ('publish','unpublish','restore') then
  raise invalid_parameter_value using message='Invalid CMS release';
 end if;
 -- One lock covers content snapshot, history pointers and visibility.
 select * into d from agry_private.cms_documents where id=p_id for update;
 if not found then return null; end if;
 if d.revision<>p_expected_revision then return '{"status":"conflict"}'::jsonb; end if;
 moment:=clock_timestamp();

 if p_action='publish' then
  if d.published_at is not null then
   select * into strict r from agry_private.cms_releases where document_id=p_id and revision=d.active_release;
   if (r.title,r.excerpt,r.body) is not distinct from (d.title,d.excerpt,d.body) then
    return agry_private.cms_owner_projection(d,true);
   end if;
  end if;
  -- Snapshot the authoritative expected draft, never a second public payload.
  insert into agry_private.cms_releases(document_id,revision,title,excerpt,body)
   values(d.id,d.revision,d.title,d.excerpt,d.body);
  update agry_private.cms_documents set previous_release=d.active_release,active_release=d.revision,
   published_at=moment,updated_at=moment,revision=revision+1 where id=p_id returning * into d;
 elsif p_action='unpublish' then
  if d.published_at is null then return '{"status":"conflict"}'::jsonb; end if;
  update agry_private.cms_documents set published_at=null,updated_at=moment,revision=revision+1
   where id=p_id returning * into d;
 else
  if d.published_at is null then
   if d.active_release is null then return '{"status":"conflict"}'::jsonb; end if;
   -- Visibility-only restore: resume the most recent live snapshot.
   update agry_private.cms_documents set published_at=moment,updated_at=moment,revision=revision+1
    where id=p_id returning * into d;
  else
   if d.previous_release is null then return '{"status":"conflict"}'::jsonb; end if;
   -- Roll back live content, not the editable draft; keep forward recovery.
   update agry_private.cms_documents set active_release=d.previous_release,previous_release=d.active_release,
    published_at=moment,updated_at=moment,revision=revision+1 where id=p_id returning * into d;
  end if;
 end if;
 return agry_private.cms_owner_projection(d,true);
end $$;

create or replace function public.agry_public_cms_read(p_kind text,p_slug text default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform agry_private.cms_valid_kind(p_kind);
 if p_slug is not null then perform agry_private.cms_valid_slug(p_slug); end if;
 return coalesce((
  select jsonb_agg(
   jsonb_build_object('kind',d.kind,'slug',d.slug,'title',d.title,'excerpt',d.excerpt,'publishedAt',d.published_at)
    || case when p_slug is not null then jsonb_build_object('body',d.body) else '{}'::jsonb end
   order by d.published_at desc,d.slug)
  from (
   select n.kind,n.slug,n.published_at,r.title,r.excerpt,
     case when p_slug is not null then r.body end as body
   from agry_private.cms_documents n join agry_private.cms_releases r
    on (r.document_id,r.revision)=(n.id,n.active_release)
   where n.kind=p_kind and n.published_at is not null and (p_slug is null or n.slug=p_slug)
   order by n.published_at desc,n.slug limit 50
  ) d
 ),'[]'::jsonb);
end $$;

revoke all on function public.agry_owner_cms_list(text),public.agry_owner_cms_read(uuid),
 public.agry_owner_cms_create(text,text,text),public.agry_owner_cms_save(uuid,integer,text,text,text),
 public.agry_owner_cms_release(uuid,integer,text),public.agry_public_cms_read(text,text)
 from public,anon,authenticated,service_role;
grant execute on function public.agry_owner_cms_list(text),public.agry_owner_cms_read(uuid),
 public.agry_owner_cms_create(text,text,text),public.agry_owner_cms_save(uuid,integer,text,text,text),
 public.agry_owner_cms_release(uuid,integer,text) to authenticated;
grant execute on function public.agry_public_cms_read(text,text) to anon,authenticated;

commit;
