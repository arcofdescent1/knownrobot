begin;
create table public.contributor_sources(
 account_id uuid primary key references public.profiles(id) on delete cascade,
 post_id uuid unique not null references public.discussion_posts(id) on delete cascade,
 source text not null check(source in ('space','lerobot','forum','instagram','facebook','tiktok','reddit','other'))
);
alter table public.contributor_sources enable row level security;
revoke all on public.contributor_sources from public,anon,authenticated;
grant select,insert on public.contributor_sources to service_role;
create function public.outreach_results() returns table(channel text,contributors bigint,newcomers bigint,returned bigint,eligible7 bigint,returned7 bigint,eligible28 bigint,returned28 bigint)
language sql stable security definer set search_path='' as $kr$
with work as (
 select t.author_id who,t.created_at stamp from public.discussion_threads t where t.title <> 'Removed by moderation'
 union all select p.author_id,p.created_at from public.discussion_posts p join public.discussion_threads t on t.id=p.thread_id where p.body <> '[Removed by moderation]' and t.title <> 'Removed by moderation'
 union all select contributor_profile_id,created_at from public.artifact_contributions
 union all select submitted_by,published_at from public.evaluations where published_at is not null
), people as (
 select s.source,s.account_id,min(w.stamp)=p.created_at fresh,
 (now() at time zone 'UTC')::date-(p.created_at at time zone 'UTC')::date age_days,
 min((w.stamp at time zone 'UTC')::date-(p.created_at at time zone 'UTC')::date) filter(where (w.stamp at time zone 'UTC')::date>(p.created_at at time zone 'UTC')::date) gap
 from public.contributor_sources s join public.discussion_posts p on p.id=s.post_id and p.author_id=s.account_id
 join work w on w.who=s.account_id and w.stamp<=now()
 join public.discussion_threads t on t.id=p.thread_id
 where p.body <> '[Removed by moderation]' and t.title <> 'Removed by moderation'
 and not exists(select 1 from private.account_measurement_exclusions x where x.account_id=s.account_id)
 group by s.source,s.account_id,p.created_at
)
select source,count(*),count(*) filter(where fresh),count(gap),
 count(*) filter(where age_days>7),count(*) filter(where age_days>7 and gap<=7),
 count(*) filter(where age_days>28),count(*) filter(where age_days>28 and gap<=28)
from people group by source order by source
$kr$;
revoke all on function public.outreach_results() from public,anon,authenticated;
grant execute on function public.outreach_results() to service_role;
commit;
select (select count(*) from public.outreach_results()) channels,has_table_privilege('anon','public.contributor_sources','select') anonymous_read,has_function_privilege('authenticated','public.outreach_results()','execute') member_report;
