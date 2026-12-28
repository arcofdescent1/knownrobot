begin;
alter table public.discussion_threads add column if not exists tags text[] not null default '{}',
 add column if not exists accepted_post_id uuid references public.discussion_posts(id) on delete set null;
create index if not exists thread_tags on public.discussion_threads using gin(tags);
create table if not exists public.thread_preferences(
 account_id uuid references public.profiles(id) on delete cascade,
 thread_id uuid references public.discussion_threads(id) on delete cascade,
 following boolean not null, created_at timestamptz default now(), primary key(account_id,thread_id));
create table if not exists public.helpful_votes(
 account_id uuid references public.profiles(id) on delete cascade,
 post_id uuid references public.discussion_posts(id) on delete cascade,
 created_at timestamptz default now(), primary key(account_id,post_id));
create table if not exists public.community_reports(
 id uuid primary key default gen_random_uuid(), reporter_id uuid references public.profiles(id) on delete cascade,
 thread_id uuid references public.discussion_threads(id) on delete cascade,
 target_id uuid not null, reason text not null, created_at timestamptz default now(),
 decision text, reviewed_at timestamptz, original jsonb, unique(reporter_id,target_id));
create table if not exists public.community_preferences(
 account_id uuid primary key references public.profiles(id) on delete cascade,
 replies boolean default false, mentions boolean default false, answers boolean default false, messages boolean default false,
 unsubscribe_id uuid not null unique default gen_random_uuid());
create table if not exists public.community_mail(
 notice_id uuid primary key references public.notifications(id) on delete cascade,
 category text not null, state text default 'pending', attempts integer default 0,
 available_at timestamptz default now(), created_at timestamptz default now());
do $$ declare t text; begin
 foreach t in array array['thread_preferences','helpful_votes','community_reports','community_preferences','community_mail'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated,public',t);
 execute format('grant select,insert,update,delete on public.%I to service_role',t);
 end loop;
end $$;
create or replace function public.shared_contributors(viewer uuid) returns table(handle text, display_name text, artifact_id uuid,title text)
language sql stable set search_path='' as $$
 with context(person,aid) as (
 select owner_profile_id,id from public.artifacts union select imported_by,id from public.artifacts
 union select contributor_profile_id,artifact_id from public.artifact_contributions
 union select claimant_profile_id,artifact_id from public.artifact_claims
 union select author_id,artifact_id from public.discussion_threads
 union select p.author_id,t.artifact_id from public.discussion_posts p join public.discussion_threads t on p.thread_id=t.id)
 select p.handle::text,p.display_name::text,a.id,a.title::text from context me join context them using(aid)
 join public.profiles p on p.id=them.person join public.artifacts a on a.id=me.aid
 where me.person=viewer and them.person<>viewer and p.handle is not null
 and not exists(select 1 from public.account_blocks b where (b.blocker_id,b.blocked_id) in ((viewer,p.id),(p.id,viewer)))
 order by 1,4 limit 500
$$;
create or replace function public.queue_community_mail() returns trigger language plpgsql set search_path='' as $$
declare category_name text;
begin
 category_name:=case when new.event_type in ('message_request','direct_message') then 'messages'
 when new.resource_key like 'mention:%' then 'mentions'
 when new.resource_key like 'answer:%' then 'answers'
 when new.event_type='discussion_reply' and new.title like 'Reply:%' then 'replies' end;
 if category_name is not null and exists(select 1 from public.community_preferences p where p.account_id=new.recipient_id and (to_jsonb(p)->>category_name)::boolean)
 then insert into public.community_mail(notice_id,category) values(new.id,category_name) on conflict do nothing; end if;
 return new;
end $$;
create or replace trigger enqueue_community_email after insert on public.notifications for each row execute function public.queue_community_mail();
create or replace function public.claim_community_mail() returns setof public.community_mail language sql set search_path='' as $$
 update public.community_mail m set attempts=attempts+1, available_at=now()+interval '15 minutes'
 where m.notice_id in (select q.notice_id from public.community_mail q where state='pending' and attempts<5 and available_at<=now()
 and created_at>now()-interval '22 hours' order by created_at limit 10 for update skip locked) returning m.*
$$;
create or replace function public.community_metrics() returns jsonb language sql stable set search_path='' as $$
 with people as (select id from public.profiles where id not in(select account_id from private.account_measurement_exclusions)),
 questions as (select * from public.discussion_threads where author_id in(select id from people) and created_at>=now()-interval '28 days'),
 replies as (select * from public.discussion_posts where author_id in(select id from people) and created_at>=now()-interval '28 days')
 select jsonb_build_object('Questions', (select count(*) from questions),
 'Replies',(select count(*) from replies),
 'Distinct respondents',(select count(distinct author_id) from replies),
 'Answered within 48 hours',(select count(*) from questions q where exists(select 1 from replies p where p.thread_id=q.id and p.author_id<>q.author_id and p.created_at<=q.created_at+interval '48 hours')),
 'Accepted answers on new threads',(select count(*) from questions where accepted_post_id is not null),
 'Helpful votes',(select count(*) from public.helpful_votes where created_at>=now()-interval '28 days' and account_id in(select id from people)),
 'Active subscriptions',(select count(*) from public.thread_preferences where following and account_id in(select id from people)),
 'Open reports',(select count(*) from public.community_reports where decision is null),
 'Email accepted by provider',(select count(*) from public.community_mail where state='sent' and created_at>=now()-interval '28 days'),
 'Pending or failed email',(select count(*) from public.community_mail where state='pending'))
$$;
revoke all on function public.shared_contributors(uuid),public.queue_community_mail(),public.claim_community_mail(),public.community_metrics() from public,anon,authenticated;
grant execute on function public.shared_contributors(uuid),public.queue_community_mail(),public.claim_community_mail(),public.community_metrics() to service_role;
create or replace function public.accept_community_answer(actor uuid, tid uuid, pid uuid) returns boolean language plpgsql set search_path='' as $$
declare previous_status text;
begin
 select status into previous_status from public.discussion_threads where id=tid and author_id=actor and status<>'closed' for update;
 if not found or not exists(select 1 from public.discussion_posts where id=pid and thread_id=tid and author_id<>actor and body<>'[Removed by moderation]') then return false; end if;
 update public.discussion_threads set accepted_post_id=pid,status='resolved',updated_at=now() where id=tid and accepted_post_id is distinct from pid;
 if not found then return false; end if;
 insert into public.discussion_history(thread_id,actor_id,from_status,to_status,note) values(tid,actor,previous_status,'resolved','Question author accepted a reply.');
 return true;
end $$;
create or replace function public.moderate_community_report(rid uuid, outcome text) returns void language plpgsql set search_path='' as $$
declare r public.community_reports; old_content jsonb;
begin
 select * into r from public.community_reports where id=rid and decision is null for update;
 if not found or outcome not in ('dismiss','remove') then return; end if;
 if outcome='remove' then
 if r.target_id=r.thread_id then
 select jsonb_build_object('title',title,'body',body,'outcome',desired_outcome,'tags',tags) into old_content from public.discussion_threads where id=r.thread_id;
 update public.discussion_threads set title='Removed by moderation',body='This discussion was removed by Known Robot moderation.',desired_outcome='',status='closed',tags='{}',accepted_post_id=null where id=r.thread_id;
 else
 select jsonb_build_object('body',body) into old_content from public.discussion_posts where id=r.target_id and thread_id=r.thread_id;
 update public.discussion_posts set body='[Removed by moderation]' where id=r.target_id and thread_id=r.thread_id;
 update public.discussion_threads set accepted_post_id=null,status='open' where id=r.thread_id and accepted_post_id=r.target_id;
 end if;
 end if;
 update public.community_reports set reviewed_at=now(),decision=outcome,original=old_content where id=rid;
end $$;
create or replace function public.search_community(term text) returns table(id uuid) language sql stable set search_path='' as $$
 select t.id from public.discussion_threads t where position(lower(term) in lower(t.title||' '||t.body||' '||array_to_string(t.tags,' ')))>0
 or exists(select 1 from public.discussion_posts p where p.thread_id=t.id and position(lower(term) in lower(p.body))>0)
 order by t.updated_at desc limit 200
$$;
revoke all on function public.accept_community_answer(uuid,uuid,uuid),public.moderate_community_report(uuid,text) from public,anon,authenticated;
grant execute on function public.accept_community_answer(uuid,uuid,uuid),public.moderate_community_report(uuid,text) to service_role;
grant execute on function public.search_community(text) to anon,authenticated;
commit;
