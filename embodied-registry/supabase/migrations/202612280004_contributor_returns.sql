begin;
create or replace function public.contributor_returns() returns jsonb
language sql stable security definer set search_path='' as $kr$
with people as (
 select id from public.profiles p where not exists
 (select 1 from private.account_measurement_exclusions x where x.account_id=p.id)
), work as (
 select author_id who, created_at at_time from public.discussion_threads where title <> 'Removed by moderation'
 union all
 select p.author_id,p.created_at from public.discussion_posts p join public.discussion_threads t on t.id=p.thread_id
 where p.body <> '[Removed by moderation]' and t.title <> 'Removed by moderation'
 union all
 select contributor_profile_id,created_at from public.artifact_contributions
 union all
 select submitted_by,published_at from public.evaluations where published_at is not null
), days as (
 select distinct who,(at_time at time zone 'UTC')::date d from work join people on id=who
 where at_time<now()
), cohort as (
 select who,min(d) first_day, (now() at time zone 'UTC')::date today from days group by who
), outcomes as (
 select who, first_day,today,count(*) filter(where d>today-28) recent,
 bool_or(d-first_day between 1 and 7) again7,
 bool_or(d-first_day between 1 and 28) again28
 from cohort join days using(who) group by who,first_day,today
)
select jsonb_build_object(
 'Active in 28 days',count(*) filter(where recent>0),
 'First contribution in 28 days',count(*) filter(where first_day>today-28),
 'Active on multiple days in 28 days',count(*) filter(where recent>=2),
 '7-day cohort',count(*) filter(where today-first_day between 8 and 35),
 'Returned within 7 days',count(*) filter(where today-first_day between 8 and 35 and again7),
 '28-day cohort',count(*) filter(where today-first_day between 29 and 56),
 'Returned within 28 days',count(*) filter(where today-first_day between 29 and 56 and again28)
) from outcomes
$kr$;
revoke all on function public.contributor_returns() from public,anon,authenticated;
grant execute on function public.contributor_returns() to service_role;
commit;
select public.contributor_returns(),has_function_privilege('anon','public.contributor_returns()','execute') as anon_access,has_function_privilege('authenticated','public.contributor_returns()','execute') as member_access, (select count(*) from private.account_measurement_exclusions) excluded;
