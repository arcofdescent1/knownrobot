begin;
grant select on public.robot_workspaces to service_role;
create table public.policy_baselines (
 account_id uuid primary key references auth.users(id) on delete cascade,
 context_key text not null,
 pins text[] not null
);
alter table public.policy_baselines enable row level security;
revoke all on public.policy_baselines from public, anon, authenticated;
grant select,insert,update on public.policy_baselines to service_role;
commit;
