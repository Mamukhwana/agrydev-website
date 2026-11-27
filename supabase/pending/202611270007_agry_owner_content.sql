-- Private content pilot; only after the inbox MFA policy exists.
begin;
create table agry_private.content_sections (
 page text not null, section text not null,
 has_body boolean not null, has_link boolean not null,
 baseline jsonb not null, content jsonb not null,
 revision integer not null default 0 check(revision>=0),
 updated_at timestamptz not null default clock_timestamp(),
 updated_by uuid,
 primary key(page,section)
);
create table agry_private.content_release_settings (
 singleton boolean primary key default true check(singleton),
 preparation_enabled boolean not null default false
);
insert into agry_private.content_release_settings default values;
create table agry_private.content_release_reviews (
 page text not null, section text not null, revision integer not null,
 prepared_at timestamptz not null default clock_timestamp(),
 prepared_by uuid not null, content jsonb not null,
 primary key(page,section,revision),
 foreign key(page,section) references agry_private.content_sections(page,section)
);
alter table agry_private.content_sections enable row level security;
alter table agry_private.content_release_settings enable row level security;
alter table agry_private.content_release_reviews enable row level security;
revoke all on agry_private.content_sections,agry_private.content_release_settings,agry_private.content_release_reviews from public,anon,authenticated,service_role;

insert into agry_private.content_sections(page,section,has_body,has_link,baseline,content)
select page,section,has_body,has_link,copy,copy from (values
('home','hero',true,true,'{"eyebrow":"AGRI YOUTH CULTURE DEVELOPMENT • 2027 COHORT OPEN","heading":"Cultivating the Future of Agribusiness.","body":"Empowering the next generation of youth, urban, and small-scale farmers to build scalable, tech-enabled, and commercially viable agricultural enterprises.","linkLabel":"Explore 2027 Camps & Summit","linkPath":"camps"}'::jsonb),
('home','programmes',true,false,'{"eyebrow":"Flagship Youth Initiatives","heading":"Experience Agrydev Live in 2027","body":"Step into our hands-on field bootcamps or connect directly with Sandton buyers and investors at our annual flagship summit.","linkLabel":"","linkPath":""}'::jsonb),
('camps','hero',true,false,'{"eyebrow":"2027 Cohort Registrations Open • Closing: 6 January 2027","heading":"Youth Agri-Culture Camps","body":"High-energy, hands-on multi-day bootcamps designed for young South Africans (18–35) ready to master modern hydroponic cultivation, agritech sensors & drones, agro-processing food labs, and bankable business modeling.","linkLabel":"","linkPath":""}'::jsonb),
('camps','tracks',false,false,'{"eyebrow":"Choose Your Bootcamp Focus","heading":"Interactive Youth Camp Track Explorer","body":"","linkLabel":"","linkPath":""}'::jsonb),
('summit','hero',true,false,'{"eyebrow":"Flagship Annual Gathering • Sandton, Johannesburg","heading":"Agric Youth Culture Development Summit","body":"Bridging Sandton capital and grassroots agricultural innovation. A high-impact full-day summit uniting young agri-founders, corporate ESD directors, DFIs, agritech pioneers, and retail fresh-produce buyers under one roof.","linkLabel":"","linkPath":""}'::jsonb),
('summit','agenda',false,false,'{"eyebrow":"Full-Day Program Architecture","heading":"Summit Agenda & Deal-Making Tracks","body":"","linkLabel":"","linkPath":""}'::jsonb),
('corporate','hero',true,false,'{"eyebrow":"West Tower, Nelson Mandela Square, Sandton","heading":"Corporate ESD, DFI & Institutional Partnerships","body":"Agrydev serves as an agile, audit-ready implementation partner for South African corporates, Development Finance Institutions (DFIs), and government agencies committed to measurable youth employment, food security, and supply-chain transformation.","linkLabel":"","linkPath":""}'::jsonb),
('corporate','enterprise',true,false,'{"eyebrow":"ESD Cohort Sponsorship","heading":"Enterprise & Supplier Development (ESD)","body":"Turnkey incubation cohorts that develop compliant, black-owned and youth-led agricultural suppliers ready to plug directly into corporate procurement value chains.","linkLabel":"","linkPath":""}'::jsonb)
) s(page,section,has_body,has_link,copy);

create function agry_private.validate_content_block(c jsonb, has_body boolean, has_link boolean)
returns void language plpgsql immutable set search_path='' as $$
begin
 if jsonb_typeof(c) is distinct from 'object' or octet_length(c::text)>5500
    or not (c ?& array['eyebrow','heading','body','linkLabel','linkPath'])
    or c-array['eyebrow','heading','body','linkLabel','linkPath']<>'{}'::jsonb then
  raise invalid_parameter_value using message='Invalid content fields';
 end if;
 if exists(select from jsonb_each(c) as f(k,v) where jsonb_typeof(v)<>'string'
  or (f.v #>> '{}') ~ '[<>[:cntrl:]]')
  or char_length(c->>'eyebrow')>140
  or char_length(btrim(c->>'heading')) not between 1 and 160
  or char_length(c->>'body')>900
  or (not has_body and c->>'body'<>'')
  or (has_link and (c->>'linkPath' not in ('home','camps','summit','corporate')
    or char_length(btrim(c->>'linkLabel')) not between 1 and 80))
  or (not has_link and (c->>'linkPath'<>'' or c->>'linkLabel'<>'')) then
  raise invalid_parameter_value using message='Invalid content text or destination';
 end if;
end;
$$;

create function agry_private.owner_content_projection(p agry_private.content_sections)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('page',p.page,'section',p.section,'revision',p.revision,
   'hasBody',p.has_body,'hasLink',p.has_link,'content',p.content,
   'canPrepare',(select preparation_enabled from agry_private.content_release_settings where singleton),
   'prepared',exists(select from agry_private.content_release_reviews r where
     (r.page,r.section,r.revision)=(p.page,p.section,p.revision)))
$$;
revoke all on function agry_private.validate_content_block(jsonb,boolean,boolean), agry_private.owner_content_projection(agry_private.content_sections) from public,anon,authenticated,service_role;

create function public.agry_owner_content_read(p_page text,p_section text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare row agry_private.content_sections;
begin
 perform agry_private.assert_owner_aal2();
 select * into row from agry_private.content_sections where page=p_page and section=p_section;
 if not found then raise invalid_parameter_value using message='Unknown section'; end if;
 return agry_private.owner_content_projection(row);
end;
$$;

create function public.agry_owner_content_save(p_page text,p_section text,p_expected_revision integer,p_content jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row agry_private.content_sections;
begin
 perform agry_private.assert_owner_aal2();
 if p_expected_revision is null or p_expected_revision<0 then raise invalid_parameter_value; end if;
 select * into row from agry_private.content_sections where page=p_page and section=p_section for update;
 if not found then raise invalid_parameter_value using message='Unknown section'; end if;
 if row.revision<>p_expected_revision then return '{"status":"conflict"}'::jsonb; end if;
 perform agry_private.validate_content_block(p_content,row.has_body,row.has_link);
 if p_content is distinct from row.content then
   update agry_private.content_sections as s set
    content=p_content,revision=s.revision+1,updated_at=clock_timestamp(),updated_by=auth.uid()
    where page=p_page and section=p_section returning s.* into row;
 end if;
 return agry_private.owner_content_projection(row);
end;
$$;

create function public.agry_owner_content_prepare(p_page text,p_section text,p_expected_revision integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row agry_private.content_sections;
begin
 perform agry_private.assert_owner_aal2();
 if p_expected_revision is null or p_expected_revision<1 then raise invalid_parameter_value; end if;
 perform 1 from agry_private.content_release_settings where singleton and preparation_enabled for share;
 if not found then raise insufficient_privilege using message='Release preparation disabled'; end if;
 select * into row from agry_private.content_sections where page=p_page and section=p_section for update;
 if not found then raise invalid_parameter_value using message='Unknown section'; end if;
 if row.revision<>p_expected_revision then return '{"status":"conflict"}'::jsonb; end if;
 perform agry_private.validate_content_block(row.content,row.has_body,row.has_link);
 insert into agry_private.content_release_reviews(page,section,revision,prepared_by,content)
 values(row.page,row.section,row.revision,auth.uid(),row.content) on conflict do nothing;
 return agry_private.owner_content_projection(row);
end;
$$;

revoke all on function public.agry_owner_content_read(text,text), public.agry_owner_content_save(text,text,integer,jsonb), public.agry_owner_content_prepare(text,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.agry_owner_content_read(text,text), public.agry_owner_content_save(text,text,integer,jsonb), public.agry_owner_content_prepare(text,text,integer) to authenticated;
commit;
