-- Additive, empty structured-layout store for existing website pages.
-- Does not modify CMS, legacy sections, submitted forms, or default rendering.
begin;

create table if not exists agry_private.page_assembly (
 page text primary key check (page in ('home','camps','summit','corporate')),
 revision integer not null default 0 check (revision >= 0),
 draft jsonb check (draft is null or jsonb_typeof(draft)='array'),
 published_revision integer,
 published jsonb check (published is null or jsonb_typeof(published)='array'),
 check ((published_revision is null)=(published is null)),
 check (published_revision is null or (published_revision>=0 and published_revision<revision))
);
alter table agry_private.page_assembly enable row level security;
revoke all on agry_private.page_assembly from public,anon,authenticated,service_role;

-- Existing page-specific native sections; global Contact is not an assembly
-- row. Keeping the exact native set preserves those sections and their forms.
create or replace function agry_private.assembly_native_sections(p_page text)
returns text[] language sql immutable set search_path='' as $$
 select case p_page
  when 'home' then array['hero','programmes','audience','ecosystem','partnerships']::text[]
  when 'camps' then array['hero','tracks']::text[]
  when 'summit' then array['hero','agenda','passes']::text[]
  when 'corporate' then array['hero','services']::text[]
  else null end
$$;

create or replace function agry_private.assembly_validate(p_page text,p_draft jsonb)
returns void language plpgsql immutable set search_path='' as $$
declare
 native text[]:=agry_private.assembly_native_sections(p_page);
 used_ids text[]:='{}';
 used_sections text[]:='{}';
 item jsonb;
 item_id text;
 section_id text;
 heading text;
 body text;
 detail text;
begin
 if native is null then raise invalid_parameter_value using message='Unknown assembly page'; end if;
 if p_draft is null then return; end if;
 if jsonb_typeof(p_draft)<>'array' then
  raise invalid_parameter_value using message='Assembly draft must be an array';
 end if;
 if jsonb_array_length(p_draft)>32 then
  raise invalid_parameter_value using message='Too many assembly rows';
 end if;

 for item in select value from jsonb_array_elements(p_draft) loop
  if jsonb_typeof(item)<>'object' or jsonb_typeof(item->'id') is distinct from 'string'
     or jsonb_typeof(item->'kind') is distinct from 'string' then
   raise invalid_parameter_value using message='Invalid assembly row';
  end if;
  item_id:=item->>'id';
  if item_id !~ '^[a-z0-9][a-z0-9-]{0,63}$' or item_id=any(used_ids) then
   raise invalid_parameter_value using message='Invalid or duplicate assembly row ID';
  end if;
  used_ids:=array_append(used_ids,item_id);

  if item->>'kind'='existing' then
   if not (item ?& array['id','kind','section'])
      or item-array['id','kind','section']<>'{}'::jsonb
      or jsonb_typeof(item->'section') is distinct from 'string' then
    raise invalid_parameter_value using message='Invalid native section row';
   end if;
   section_id:=item->>'section';
   if not (section_id=any(native)) or section_id=any(used_sections) then
    raise invalid_parameter_value using message='Invalid or duplicate native section';
   end if;
   used_sections:=array_append(used_sections,section_id);
  elsif item->>'kind'='preset' then
   if not (item ?& array['id','kind','preset','heading','body','detail'])
      or item-array['id','kind','preset','heading','body','detail']<>'{}'::jsonb
      or jsonb_typeof(item->'preset') is distinct from 'string'
      or item->>'preset' not in ('text','columns','callout','checklist')
      or jsonb_typeof(item->'heading') is distinct from 'string'
      or jsonb_typeof(item->'body') is distinct from 'string'
      or jsonb_typeof(item->'detail') is distinct from 'string' then
    raise invalid_parameter_value using message='Invalid assembly preset row';
   end if;
   heading:=item->>'heading';
   body:=item->>'body';
   detail:=item->>'detail';
   if char_length(heading)>140 or char_length(body)>1400 or char_length(detail)>1400
      or heading ~ '[[:cntrl:]]'
      or translate(body,E'\n\r\t','') ~ '[[:cntrl:]]'
      or translate(detail,E'\n\r\t','') ~ '[[:cntrl:]]' then
    raise invalid_parameter_value using message='Invalid assembly preset text';
   end if;
  else
   raise invalid_parameter_value using message='Unknown assembly row kind';
  end if;
 end loop;

 if cardinality(used_sections)<>cardinality(native) then
  raise invalid_parameter_value using message='Every existing section must remain in the layout';
 end if;
end $$;

create or replace function agry_private.assembly_owner_projection(p_page text,d agry_private.page_assembly)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('page',p_page,'revision',coalesce(d.revision,0),'draft',d.draft,
  'publishedRevision',d.published_revision,'published',d.published)
$$;
revoke all on function agry_private.assembly_native_sections(text),agry_private.assembly_validate(text,jsonb),
 agry_private.assembly_owner_projection(text,agry_private.page_assembly) from public,anon,authenticated,service_role;

create or replace function public.agry_owner_assembly_read(p_page text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare d agry_private.page_assembly;
begin
 perform agry_private.assert_owner_aal2();
 if agry_private.assembly_native_sections(p_page) is null then
  raise invalid_parameter_value using message='Unknown assembly page';
 end if;
 select * into d from agry_private.page_assembly where page=p_page;
 return agry_private.assembly_owner_projection(p_page,d);
end $$;

create or replace function public.agry_owner_assembly_save(p_page text,p_expected_revision integer,p_draft jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d agry_private.page_assembly;
 input jsonb:=nullif(p_draft,'null'::jsonb);
begin
 perform agry_private.assert_owner_aal2();
 if p_expected_revision is null or p_expected_revision<0
    or agry_private.assembly_native_sections(p_page) is null then
  raise invalid_parameter_value using message='Invalid assembly change';
 end if;
 insert into agry_private.page_assembly(page) values(p_page) on conflict (page) do nothing;
 select * into strict d from agry_private.page_assembly where page=p_page for update;
 if d.revision<>p_expected_revision then return '{"status":"conflict"}'::jsonb; end if;
 perform agry_private.assembly_validate(p_page,input);
 if input is distinct from d.draft then
  update agry_private.page_assembly set draft=input,revision=revision+1
   where page=p_page returning * into d;
 end if;
 return agry_private.assembly_owner_projection(p_page,d);
end $$;

create or replace function public.agry_owner_assembly_release(p_page text,p_expected_revision integer,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare d agry_private.page_assembly;
begin
 perform agry_private.assert_owner_aal2();
 if p_expected_revision is null or p_expected_revision<0
    or agry_private.assembly_native_sections(p_page) is null
    or p_action is null or p_action not in ('publish','reset') then
  raise invalid_parameter_value using message='Invalid assembly release';
 end if;
 insert into agry_private.page_assembly(page) values(p_page) on conflict (page) do nothing;
 select * into strict d from agry_private.page_assembly where page=p_page for update;
 if d.revision<>p_expected_revision then return '{"status":"conflict"}'::jsonb; end if;
 if p_action='publish' then
  if d.draft is null then return '{"status":"conflict"}'::jsonb; end if;
  -- Recheck the release invariant if a future migration changes allowed rows.
  perform agry_private.assembly_validate(p_page,d.draft);
  if d.draft is distinct from d.published then
   update agry_private.page_assembly set published=d.draft,published_revision=d.revision,revision=revision+1
    where page=p_page returning * into d;
  end if;
 elsif d.published is not null then
  -- Reset only the live page to code defaults; never erase an editor's draft.
  update agry_private.page_assembly set published=null,published_revision=null,revision=revision+1
   where page=p_page returning * into d;
 end if;
 return agry_private.assembly_owner_projection(p_page,d);
end $$;

create or replace function public.agry_public_assembly_read(p_page text)
returns jsonb language sql stable security definer set search_path='' as $$
 select published from agry_private.page_assembly
  where page=p_page and agry_private.assembly_native_sections(p_page) is not null
$$;

revoke all on function public.agry_owner_assembly_read(text),public.agry_owner_assembly_save(text,integer,jsonb),
 public.agry_owner_assembly_release(text,integer,text),public.agry_public_assembly_read(text)
 from public,anon,authenticated,service_role;
grant execute on function public.agry_owner_assembly_read(text),public.agry_owner_assembly_save(text,integer,jsonb),
 public.agry_owner_assembly_release(text,integer,text) to authenticated;
grant execute on function public.agry_public_assembly_read(text) to anon,authenticated;

commit;
