begin;
alter table public.discussion_threads add column board text not null default 'general' check(board in ('general','lerobot','hardware','troubleshooting','showcase'));
update public.discussion_threads set board=case
 when tags && array['so-101','so-100','hardware','calibration'] then 'hardware'
 when tags && array['lerobot','pusht','act'] then 'lerobot'
 when kind in ('compatibility_question','disputed_finding','metadata_correction') then 'troubleshooting'
 else 'general' end;
create index discussion_board_time on public.discussion_threads(board,created_at desc);
create table public.forum_votes(
 account_id uuid references public.profiles(id) on delete cascade,
 thread_id uuid not null references public.discussion_threads(id) on delete cascade,
 post_id uuid references public.discussion_posts(id) on delete cascade,
 target uuid generated always as (coalesce(post_id,thread_id)) stored,
 value smallint not null check(value in (-1,1)),
 primary key(account_id,target));
create index forum_votes_thread on public.forum_votes(thread_id);
alter table public.forum_votes enable row level security;
revoke all on public.forum_votes from public,anon,authenticated;
grant select,insert,update,delete on public.forum_votes to service_role;
create function public.forum_scores(ids uuid[],viewer uuid)
returns table(target uuid,score bigint,mine smallint)
language sql stable security definer set search_path='' as $$
 select v.target,sum(v.value),max(v.value) filter(where v.account_id=viewer)
 from public.forum_votes v
 where v.thread_id=any(ids) and (v.post_id is null or cardinality(ids)=1)
 and (not exists(select 1 from private.account_measurement_exclusions e where e.account_id=v.account_id)
 or exists(select 1 from private.account_measurement_exclusions e where e.account_id=viewer and e.reason='test'))
 group by v.target
$$;
revoke all on function public.forum_scores(uuid[],uuid) from public,anon,authenticated;
grant execute on function public.forum_scores(uuid[],uuid) to service_role;
commit;
