begin;
create table if not exists agry_private.site_settings (
 scope text primary key,
 revision integer not null default 0,
 draft jsonb not null default '{}'::jsonb,
 published jsonb
);
alter table agry_private.site_settings enable row level security;
revoke all on agry_private.site_settings from public,anon,authenticated,service_role;

create or replace function agry_private.site_settings_scope(k text, live boolean)
returns boolean language sql stable set search_path='' as $$
 select coalesce(k in ('site','home','camps','summit','corporate','pages','blog')
  or (char_length(k)<=85 and k ~ '^(page|post):[a-z0-9]+(-[a-z0-9]+)*$' and exists(
    select 1 from agry_private.cms_documents d
    where d.kind=split_part(k,':',1) and d.slug=split_part(k,':',2)
      and (not live or d.published_at is not null))),false)
$$;
revoke all on function agry_private.site_settings_scope(text,boolean) from public,anon,authenticated,service_role;

create or replace function public.agry_owner_settings(p_scope text,p_action text,p_revision integer default null,p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare d agry_private.site_settings; f text; v text;
begin
 perform agry_private.assert_owner_aal2();
 if not agry_private.site_settings_scope(p_scope,false) or p_action is null or p_action not in ('read','save','publish') then
  raise invalid_parameter_value using message='Invalid settings request';
 end if;
 if p_action='read' then
  select * into d from agry_private.site_settings where scope=p_scope;
 else
  if p_revision is null or p_revision<0 or p_revision>=2147483647 then
   raise invalid_parameter_value using message='Invalid revision';
  end if;
  if p_action='save' then
   if jsonb_typeof(p_data) is distinct from 'object' or p_data-array['name','title','description','image']<>'{}'::jsonb
     or (p_scope<>'site' and p_data ? 'name') then
    raise invalid_parameter_value using message='Invalid settings fields';
   end if;
   for f,v in select key,value from jsonb_each_text(p_data) loop
    if jsonb_typeof(p_data->f) is distinct from 'string' or v ~ '[[:cntrl:]]' or
      char_length(v)>(case f when 'image' then 600 when 'description' then 320 else 120 end)
      or (f='image' and v<>'' and v !~ '^https://[A-Za-z0-9.-]+(/[A-Za-z0-9_~.%/@+?&=;,:-]*)?$') then
      raise invalid_parameter_value using message='Invalid settings value';
    end if;
   end loop;
  elsif p_data is not null then
   raise invalid_parameter_value using message='Publish the saved draft only';
  end if;
  insert into agry_private.site_settings(scope) values (p_scope) on conflict(scope) do nothing;
  select * into strict d from agry_private.site_settings where scope=p_scope for update;
  if d.revision<>p_revision then return '{"status":"conflict"}'::jsonb; end if;
  if p_action='save' and d.draft is distinct from p_data then
   update agry_private.site_settings set draft=p_data,revision=revision+1 where scope=p_scope returning * into d;
  elsif p_action='publish' and d.published is distinct from d.draft then
   if not agry_private.site_settings_scope(p_scope,true) then
    raise invalid_parameter_value using message='Publish the page before publishing its SEO';
   end if;
   update agry_private.site_settings set published=draft,revision=revision+1 where scope=p_scope returning * into d;
  end if;
 end if;
 return jsonb_build_object('scope',p_scope,'revision',coalesce(d.revision,0),'draft',coalesce(d.draft,'{}'::jsonb),'published',d.published);
end $$;

create or replace function public.agry_public_settings(p_scope text)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_object_agg(s.scope,s.published)
 from agry_private.site_settings s where s.published is not null
   and (s.scope='site' or (s.scope=p_scope and agry_private.site_settings_scope(s.scope,true)))
$$;
revoke all on function public.agry_owner_settings(text,text,integer,jsonb),public.agry_public_settings(text)
 from public,anon,authenticated,service_role;
grant execute on function public.agry_owner_settings(text,text,integer,jsonb) to authenticated;
grant execute on function public.agry_public_settings(text) to anon,authenticated;
commit;
