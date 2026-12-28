begin;
create table private.mcp_daily(d date,tool text,segment text,ok boolean,calls bigint,total_ms bigint,primary key(d,tool,segment,ok));
create table private.mcp_repeat(d date,installation text,primary key(d,installation));
alter table private.mcp_daily enable row level security;
alter table private.mcp_repeat enable row level security;
revoke all on private.mcp_daily,private.mcp_repeat from public,anon,authenticated;
create function public.mcp_count(t text,s text,passed boolean,ms integer,token text)
returns void language plpgsql security definer set search_path='' as $m$
declare today date:=(now() at time zone 'UTC')::date;
begin
 insert into private.mcp_daily values(today,t,s,passed,1,ms)
 on conflict(d,tool,segment,ok) do update set calls=mcp_daily.calls+1,total_ms=mcp_daily.total_ms+excluded.total_ms;
 if s='client' and passed and token ~ '^[a-f0-9]{64}$' then
 insert into private.mcp_repeat values(today,token) on conflict do nothing;
 end if;
 delete from private.mcp_repeat where d<today-27;
end $m$;
create function public.mcp_adoption() returns jsonb language sql security definer stable set search_path='' as $m$
with period as (select (now() at time zone 'UTC')::date-27 as start),
totals as (select segment,tool,sum(calls) calls,sum(case when ok then 0 else calls end) errors,round(sum(total_ms)/sum(calls)) avg_ms,count(distinct d) days from private.mcp_daily,period where d>=start group by segment,tool order by segment,tool),
ids as (select installation,count(*) days from private.mcp_repeat,period where d>=start group by installation)
select jsonb_build_object('tools',coalesce((select jsonb_agg(totals) from totals),'[]'::jsonb),'observed',count(*),'repeat',count(*) filter(where days>1)) from ids
$m$;
revoke all on function public.mcp_count(text,text,boolean,integer,text),public.mcp_adoption() from public,anon,authenticated;
grant execute on function public.mcp_count(text,text,boolean,integer,text),public.mcp_adoption() to service_role;
commit;
