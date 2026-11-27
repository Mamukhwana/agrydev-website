-- Publishing selected legacy sections is explicit. Unpublished drafts stay private.
begin;
create table agry_private.published_content_sections (
 page text not null,
 section text not null,
 revision integer not null check(revision>=0),
 content jsonb not null,
 published_at timestamptz not null default clock_timestamp(),
 primary key(page,section),
 foreign key(page,section) references agry_private.content_sections(page,section)
);
alter table agry_private.published_content_sections enable row level security;
revoke all on agry_private.published_content_sections from public,anon,authenticated,service_role;

create or replace function agry_private.owner_content_projection(p agry_private.content_sections)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('page',p.page,'section',p.section,'revision',p.revision,
   'hasBody',p.has_body,'hasLink',p.has_link,'content',p.content,
   'canPrepare',(select preparation_enabled from agry_private.content_release_settings where singleton),
   'prepared',exists(select from agry_private.content_release_reviews r where
     (r.page,r.section,r.revision)=(p.page,p.section,p.revision)),
   'publishedRevision',(select pc.revision from agry_private.published_content_sections pc where (pc.page,pc.section)=(p.page,p.section)))
$$;

create function public.agry_owner_section_release(p_page text,p_section text,p_expected_revision integer,p_action text)
returns jsonb
language plpgsql security definer set search_path='' as $$
declare r agry_private.content_sections; live_rev integer;
begin
 perform agry_private.assert_owner_aal2();
 if p_action is null or p_action not in ('publish','reset') or p_expected_revision is null or p_expected_revision<0 or p_expected_revision>=2147483647 then
  raise invalid_parameter_value;
 end if;
 select * into r from agry_private.content_sections where page=p_page and section=p_section for update;
 if not found then raise invalid_parameter_value; end if;
 if r.revision<>p_expected_revision then return '{"status":"conflict"}'; end if;
 if p_action='publish' then
  perform agry_private.validate_content_block(r.content,r.has_body,r.has_link);
  insert into agry_private.published_content_sections(page,section,revision,content)
  values (r.page,r.section,r.revision,r.content) on conflict (page,section) do update
   set revision=excluded.revision,content=excluded.content,published_at=clock_timestamp();
  live_rev:=r.revision;
 else
  delete from agry_private.published_content_sections where page=p_page and section=p_section;
  live_rev:=null;
 end if;
 update agry_private.content_sections set revision=revision+1,updated_at=clock_timestamp(),updated_by=auth.uid()
  where page=p_page and section=p_section returning * into r;
 return agry_private.owner_content_projection(r)||jsonb_build_object('publishedRevision',live_rev);
end;
$$;
create function public.agry_public_sections_read() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('page',page,'section',section,'content',content) order by page,section),'[]'::jsonb)
 from agry_private.published_content_sections
$$;
revoke all on function public.agry_owner_section_release(text,text,integer,text),public.agry_public_sections_read() from public,anon,authenticated,service_role;
grant execute on function public.agry_owner_section_release(text,text,integer,text) to authenticated;
grant execute on function public.agry_public_sections_read() to anon, authenticated;
commit;
