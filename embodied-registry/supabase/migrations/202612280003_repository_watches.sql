begin;
create table public.repository_watches (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users(id) on delete cascade,
  source_url text not null,
  seen text not null check(seen ~ '^[0-9a-f]{40,64}$'),
  head text not null check(head ~ '^[0-9a-f]{40,64}$'),
  unread boolean generated always as (head <> seen) stored,
  checked_at timestamptz not null default now(),
  changed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(account_id,source_url)
);
alter table public.repository_watches enable row level security;
revoke all on public.repository_watches from public,anon,authenticated;
grant select,insert,update,delete on public.repository_watches to service_role;
create table private.watch_poll (slot boolean primary key, started timestamptz not null);
alter table private.watch_poll enable row level security;
create function public.claim_watch_poll() returns boolean language sql security definer set search_path='' as $$
  with claimed as (
    insert into private.watch_poll as p values (true,now())
    on conflict(slot) do update set started=now() where p.started < now()-interval '6 hours'
    returning slot
  ) select exists(select from claimed);
$$;
create function public.apply_watch_head(source text, revision text, observed timestamptz) returns void language sql security invoker set search_path='' as $$
  update public.repository_watches set checked_at=observed,
    changed_at=case when head<>revision then observed else changed_at end,
    head=revision where source_url=source and checked_at < observed;
$$;
revoke all on function public.claim_watch_poll(),public.apply_watch_head(text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.claim_watch_poll(),public.apply_watch_head(text,text,timestamptz) to service_role;
notify pgrst,'reload schema';
commit;
