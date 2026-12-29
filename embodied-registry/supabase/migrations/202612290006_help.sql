begin;
create table public.help_entries(
 id uuid primary key default gen_random_uuid(),
 member uuid not null references public.profiles(id) on delete cascade,
 thread uuid references public.discussion_threads(id) on delete cascade,
 post uuid references public.discussion_posts(id) on delete cascade,
 parent uuid references public.help_entries(id) on delete cascade,
 kind text not null check(kind in ('expert','claim','setup','attempt','confirm','session','rsvp','recap')),
 state text not null check(state in ('pending','published','hidden')),
 details jsonb not null default '{}' check(octet_length(details::text)<16000),
 reviewed_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create unique index help_member_entry on public.help_entries(member,kind,coalesce(parent,thread,member)) where state<>'hidden' and kind not in ('setup','session');
create unique index help_one_claim on public.help_entries(thread) where kind='claim' and state='published';
create index help_by_thread on public.help_entries(thread,state);
alter table public.help_entries enable row level security;
revoke all on public.help_entries from public,anon,authenticated;
grant select,insert,update on public.help_entries to service_role;
create function public.help_excluded() returns setof uuid language sql security definer stable set search_path='' as $$
 select account_id from private.account_measurement_exclusions
$$;
revoke all on function public.help_excluded() from public,anon,authenticated;
grant execute on function public.help_excluded() to service_role;
create function private.clear_help_confirmation() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.help_entries set state='hidden' where thread=new.id and kind='confirm' and state<>'hidden';
 return new;
end $$;
create trigger clear_help_confirmation after update of accepted_post_id on public.discussion_threads for each row when(old.accepted_post_id is distinct from new.accepted_post_id) execute function private.clear_help_confirmation();
commit;
