begin;
alter table public.discussion_threads add column files jsonb not null default '[]';
alter table public.discussion_posts add column files jsonb not null default '[]';
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('forum-media','forum-media',false,3145728,array['application/octet-stream']);
create table public.forum_bookmarks(
 account_id uuid references public.profiles(id) on delete cascade,
 thread_id uuid not null references public.discussion_threads(id) on delete cascade,
 post_id uuid references public.discussion_posts(id) on delete cascade,
 target uuid generated always as (coalesce(post_id,thread_id)) stored,
 created_at timestamptz not null default now(),primary key(account_id,target));
alter table public.forum_bookmarks enable row level security;
revoke all on public.forum_bookmarks from public,anon,authenticated;
grant select,insert,delete on public.forum_bookmarks to service_role;
alter table public.community_reports add column details text check(length(details)<=800),add column reviewer uuid references public.profiles(id) on delete set null,add column review_note text check(length(review_note)<=500);
create or replace function private.prevent_discussion_record_change() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_table_name='discussion_posts' and tg_op='UPDATE' then
  if new.body='[Removed by moderation]' and new.files='[]'::jsonb and (to_jsonb(new)-'body'-'files')=(to_jsonb(old)-'body'-'files')
   and exists(select from public.community_reports r where r.id::text=current_setting('knownrobot.review',true) and r.target_id=old.id and r.thread_id=old.thread_id and r.decision is null) then return new; end if;
 end if;
 raise exception 'Published discussion records are append-only' using errcode='42501';
end $$;
create function public.review_forum_report(rid uuid,outcome text,actor uuid,note text) returns void language plpgsql set search_path='' as $$
declare r public.community_reports; prior jsonb;
begin
 select * into r from public.community_reports where id=rid and decision is null for update;
 if not found or outcome not in ('dismiss','remove') or actor is null or actor=r.reporter_id then raise exception 'Review unavailable'; end if;
 if outcome='remove' then
  if r.target_id=r.thread_id then
   select to_jsonb(t) into prior from public.discussion_threads t where id=r.thread_id for update;
   update public.discussion_threads set title='Removed by moderation',body='This discussion was removed by Known Robot moderation.',desired_outcome='',files='[]',status='closed',tags='{}',accepted_post_id=null where id=r.thread_id;
  else
   select to_jsonb(p) into prior from public.discussion_posts p where id=r.target_id and thread_id=r.thread_id for update;
   perform set_config('knownrobot.review',rid::text,true);
   update public.discussion_posts set body='[Removed by moderation]',files='[]' where id=r.target_id and thread_id=r.thread_id;
   update public.discussion_threads set accepted_post_id=null,status=case when status='closed' then status else 'open' end where id=r.thread_id and accepted_post_id=r.target_id;
  end if;
  if prior is null or prior->>'author_id'=actor::text then raise exception 'Invalid target'; end if;
 end if;
 update public.community_reports set reviewed_at=now(),decision=outcome,original=prior,reviewer=actor,review_note=note where id=rid;
end $$;
revoke all on function public.review_forum_report(uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.review_forum_report(uuid,text,uuid,text) to service_role;
commit;
