begin;
create table public.robot_workspaces (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 version uuid not null default gen_random_uuid(),
 workspace jsonb not null check (jsonb_typeof(workspace)='object' and octet_length(workspace::text)<=65536),
 updated_at timestamptz not null default now()
);
alter table public.robot_workspaces enable row level security;
revoke all on public.robot_workspaces from public,anon,authenticated;
grant select,insert,update on public.robot_workspaces to authenticated;
create policy robot_owner on public.robot_workspaces for all to authenticated using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
commit;
