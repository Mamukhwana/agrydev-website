-- Private page-layout drafts. No public reader or publishing permission.
begin;
create table agry_private.page_layout_drafts (
 page text primary key check (page in ('home','camps','summit','corporate')),
 revision integer not null default 0 check (revision >= 0),
 layout jsonb not null default '{"version":1,"rows":[]}',
 updated_at timestamptz not null default clock_timestamp()
);
insert into agry_private.page_layout_drafts(page) values ('home'),('camps'),('summit'),('corporate');
alter table agry_private.page_layout_drafts enable row level security;
revoke all on table agry_private.page_layout_drafts from public, anon, authenticated, service_role;

create function agry_private.validate_page_layout(doc jsonb) returns void
language plpgsql immutable set search_path='' as $$
declare r jsonb; c jsonb; b jsonb; n int; blocks int:=0;
 ids text[]:='{}'; idx text; id_re constant text:='^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';
begin
 if jsonb_typeof(doc) is distinct from 'object' or octet_length(doc::text)>204800
   or doc->'version' is distinct from '1'::jsonb or doc-array['version','rows']<>'{}'
   or jsonb_typeof(doc->'rows') is distinct from 'array' then raise invalid_parameter_value; end if;
 if jsonb_array_length(doc->'rows')>24 then raise invalid_parameter_value; end if;
 for r in select value from jsonb_array_elements(doc->'rows') loop
  idx:=lower(r->>'id');
  if jsonb_typeof(r) is distinct from 'object' or r-array['id','columns']<>'{}'
   or jsonb_typeof(r->'id') is distinct from 'string' or idx !~ id_re or idx=any(ids)
   or jsonb_typeof(r->'columns') is distinct from 'array' then raise invalid_parameter_value; end if;
  if jsonb_array_length(r->'columns') not between 1 and 4 then raise invalid_parameter_value; end if;
  ids:=array_append(ids,idx);n:=0;
  for c in select value from jsonb_array_elements(r->'columns') loop
   idx:=lower(c->>'id');
   if jsonb_typeof(c) is distinct from 'object' or c-array['id','span','blocks']<>'{}'
    or jsonb_typeof(c->'id') is distinct from 'string' or idx !~ id_re or idx=any(ids)
    or jsonb_typeof(c->'span') is distinct from 'number' or c->>'span' !~ '^([1-9]|1[0-2])$'
    or jsonb_typeof(c->'blocks') is distinct from 'array' then raise invalid_parameter_value; end if;
   if jsonb_array_length(c->'blocks')>12 then raise invalid_parameter_value; end if;
   ids:=array_append(ids,idx);n:=n+(c->>'span')::int;
   for b in select value from jsonb_array_elements(c->'blocks') loop
    idx:=lower(b->>'id');blocks:=blocks+1;
    if blocks>80 or jsonb_typeof(b) is distinct from 'object'
     or jsonb_typeof(b->'id') is distinct from 'string' or idx !~ id_re or idx=any(ids)
     or jsonb_typeof(b->'type') is distinct from 'string' then raise invalid_parameter_value; end if;
    ids:=array_append(ids,idx);
    case b->>'type'
    when 'heading', 'text' then
     if b-array['id','type','text']<>'{}' or jsonb_typeof(b->'text') is distinct from 'string'
      or char_length(b->>'text')>10000 then raise invalid_parameter_value; end if;
    when 'code' then
     if b-array['id','type','html','css']<>'{}' or jsonb_typeof(b->'html') is distinct from 'string'
      or jsonb_typeof(b->'css') is distinct from 'string' or char_length(b->>'html')>16000
      or char_length(b->>'css')>16000 then raise invalid_parameter_value; end if;
    else raise invalid_parameter_value;
    end case;
   end loop;
  end loop;
  if n<>12 then raise invalid_parameter_value; end if;
 end loop;
end;
$$;
revoke all on function agry_private.validate_page_layout(jsonb) from public,anon,authenticated,service_role;

create function public.agry_owner_layout_read(p_page text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare r agry_private.page_layout_drafts;
begin
 perform agry_private.assert_owner_aal2();
 select * into r from agry_private.page_layout_drafts where page=p_page;
 if not found then raise invalid_parameter_value; end if;
 return jsonb_build_object('page',r.page,'revision',r.revision,'layout',r.layout);
end;
$$;
create function public.agry_owner_layout_save(p_page text,p_expected_revision integer,p_layout jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r agry_private.page_layout_drafts;
begin
 perform agry_private.assert_owner_aal2();
 if p_expected_revision is null or p_expected_revision<0 or p_expected_revision=2147483647 then raise invalid_parameter_value; end if;
 perform agry_private.validate_page_layout(p_layout);
 select * into r from agry_private.page_layout_drafts where page=p_page for update;
 if not found then raise invalid_parameter_value; end if;
 if r.revision<>p_expected_revision then return '{"status":"conflict"}'::jsonb; end if;
 if p_layout is distinct from r.layout then
  update agry_private.page_layout_drafts set layout=p_layout,revision=r.revision+1,updated_at=clock_timestamp()
  where page=p_page returning * into r;
 end if;
 return jsonb_build_object('page',r.page,'revision',r.revision,'layout',r.layout);
end;
$$;
revoke all on function public.agry_owner_layout_read(text),public.agry_owner_layout_save(text,integer,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.agry_owner_layout_read(text),public.agry_owner_layout_save(text,integer,jsonb) to authenticated;
commit;
