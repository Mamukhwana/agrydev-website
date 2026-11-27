begin;
-- Dashboard-only, aggregate real form submissions. Existing inbox remains unchanged.
create or replace function public.agry_owner_overview_metrics(p_days integer default 30)
returns jsonb
language plpgsql stable security definer set search_path=''
as $$
declare
  v_today date:=(now() at time zone 'Africa/Johannesburg')::date;
  v_start date;
  v_result jsonb;
begin
  perform agry_private.assert_owner_aal2();
  if p_days is null or p_days not in (7,30,90) then
    raise invalid_parameter_value using message='Select a 7, 30 or 90 day reporting window';
  end if;
  v_start:=v_today-(p_days-1);
  with filtered as (
    select s.kind,(s.received_at at time zone 'Africa/Johannesburg')::date as local_day
    from agry_private.submissions s
    where s.received_at >= v_start::timestamp at time zone 'Africa/Johannesburg'
      and s.received_at < (v_today+1)::timestamp at time zone 'Africa/Johannesburg'
      and s.privacy_notice_version not like 'qa-%'
  ), by_day as (
    select local_day,count(*)::integer as total from filtered group by local_day
  ), series as (
    select v_start+n as day,coalesce(b.total,0) as total
    from generate_series(0,p_days-1) as g(n)
    left join by_day b on b.local_day=v_start+n
  )
  select jsonb_build_object(
    'scope','real-submissions-only','days',p_days,
    'totals',(select jsonb_build_object('all',count(*),
      'contact',count(*) filter(where kind='contact'),
      'registration',count(*) filter(where kind='registration'),
      'partnership',count(*) filter(where kind='partnership')) from filtered),
    'series',(select jsonb_agg(jsonb_build_object('date',day,'total',total) order by day) from series)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.agry_owner_overview_metrics(integer) from public,anon,authenticated,service_role;
grant execute on function public.agry_owner_overview_metrics(integer) to authenticated;
commit;
