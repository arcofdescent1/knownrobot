begin;
create table public.traffic_counts(day date default (now() at time zone 'UTC')::date, landing text, channel text, event text, hits bigint default 1, primary key(day,landing,channel,event));
alter table public.traffic_counts enable row level security;
revoke all on public.traffic_counts from public,anon,authenticated;
grant select,insert,update on public.traffic_counts to service_role;
create function public.count_traffic(p_landing text,p_channel text,p_event text) returns void language sql security invoker set search_path='' as $$
 insert into public.traffic_counts(landing,channel,event) values(p_landing,p_channel,p_event) on conflict(day,landing,channel,event) do update set hits=public.traffic_counts.hits+1;
$$;
revoke all on function public.count_traffic(text,text,text) from public,anon,authenticated;
grant execute on function public.count_traffic(text,text,text) to service_role;
commit;
