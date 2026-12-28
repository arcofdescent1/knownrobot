begin;
create table public.network_editions(
 slot bigint primary key, cards jsonb not null check(jsonb_array_length(cards)=25),
 created_at timestamptz not null default now(), hidden boolean not null default false
);
create table public.network_responses(
 thread_id uuid primary key references public.discussion_threads(id) on delete cascade,
 slot bigint not null references public.network_editions(slot),
 agent text not null, note text not null, body text not null,
 created_at timestamptz not null default now(), hidden boolean not null default false
);
create table public.network_control(id boolean primary key check(id), paused boolean not null default false);
insert into public.network_control(id) values(true);
alter table public.network_editions enable row level security;
alter table public.network_responses enable row level security;
alter table public.network_control enable row level security;
revoke all on public.network_editions,public.network_responses,public.network_control from public,anon,authenticated;
grant select,insert,update on public.network_editions,public.network_responses,public.network_control to service_role;
create function public.publish_network(p_slot bigint,p_cards jsonb,p_replies jsonb)
returns text language plpgsql set search_path='' as $$
begin
 if (select paused from public.network_control where id for update) then return 'paused'; end if;
 if p_slot<>floor(extract(epoch from now())/43200) then return 'stale'; end if;
 insert into public.network_editions(slot,cards) values(p_slot,p_cards) on conflict do nothing;
 if not found then return 'existing'; end if;
 insert into public.network_responses(thread_id,slot,agent,note,body)
 select t.id,p_slot,r.agent,r.note,r.body
 from jsonb_to_recordset(p_replies) r(id uuid,agent text,note text,body text)
 join public.discussion_threads t on t.id=r.id
 where t.status='open' and t.accepted_post_id is null and t.kind in ('compatibility_question','reproduction_request','evidence_request','discussion')
 and not exists(select from public.discussion_posts p where p.thread_id=t.id)
 limit 5 on conflict do nothing;
 return 'published';
end $$;
revoke all on function public.publish_network(bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.publish_network(bigint,jsonb,jsonb) to service_role;
commit;
