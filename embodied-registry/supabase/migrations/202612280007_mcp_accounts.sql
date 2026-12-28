begin;
create table public.mcp_grants(
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null references auth.users(id) on delete cascade,
 label text not null, scopes text[] not null,
 digest text unique not null, challenge text, callback text, client text,
 expires timestamptz not null, created_at timestamptz default now()
);
create table public.mcp_drafts(
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(title) between 8 and 180),
 body text not null check(length(body) between 40 and 5000),
 created_at timestamptz default now()
);
create index on public.mcp_grants(account_id);
create index on public.mcp_drafts(account_id);
alter table public.mcp_grants enable row level security;
alter table public.mcp_drafts enable row level security;
revoke all on public.mcp_grants,public.mcp_drafts from public,anon,authenticated;
grant select,insert,update,delete on public.mcp_grants to service_role;
grant select,insert,delete on public.mcp_drafts to service_role;
create function public.publish_mcp_draft(owner_id uuid,draft_id uuid) returns uuid
language plpgsql security invoker set search_path='' as $kr$
declare draft public.mcp_drafts; tid uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 0));
 if not exists(select 1 from public.profiles where id=owner_id and handle is not null)
 or (select count(*) from public.discussion_threads where author_id=owner_id and created_at>now()-interval '1 hour')>=5 then return null; end if;
 delete from public.mcp_drafts where id=draft_id and account_id=owner_id returning * into draft;
 if not found then return null; end if;
 insert into public.discussion_threads(author_id,kind,title,body,tags) values(owner_id,'discussion',draft.title,draft.body,array['mcp','metadata']) returning id into tid;
 insert into public.discussion_history(thread_id,actor_id,to_status,note) values(tid,owner_id,'open','MCP-assisted metadata contribution approved by its author.');
 return tid;
end $kr$;
revoke all on function public.publish_mcp_draft(uuid,uuid) from public,anon,authenticated;
grant execute on function public.publish_mcp_draft(uuid,uuid) to service_role;
notify pgrst,'reload schema';
commit;
