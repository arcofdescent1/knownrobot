begin;

create table public.saved_validator_checks (
  account_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  report jsonb not null check (jsonb_typeof(report) = 'object'),
  saved_at timestamptz not null default now(),
  primary key (account_id, id)
);

alter table public.saved_validator_checks enable row level security;
revoke all on public.saved_validator_checks from public, anon, authenticated, service_role;
grant select, insert on public.saved_validator_checks to service_role;

create function public.save_validator_check(p_account uuid, p_id uuid, p_report jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare first_check boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_account::text, 0));
  select not exists (
    select 1 from public.saved_validator_checks where account_id = p_account
  ) into first_check;
  insert into public.saved_validator_checks(account_id, id, report)
    values(p_account, p_id, p_report)
    on conflict (account_id, id) do nothing;
  return first_check and found;
end;
$$;
revoke all on function public.save_validator_check(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_validator_check(uuid, uuid, jsonb) to service_role;

create function public.operator_validator_funnel(p_from timestamptz, p_to timestamptz)
returns jsonb language sql stable security definer set search_path = '' as $$
with accounts as (
  select id, created_at, email_confirmed_at from auth.users
  where deleted_at is null
    and not exists (select 1 from private.account_measurement_exclusions e where e.account_id = auth.users.id)
), first_checks as (
  select c.account_id, min(c.saved_at) as saved_at
  from public.saved_validator_checks c join accounts a on a.id = c.account_id
  group by c.account_id
)
select jsonb_build_object(
  'accounts_created', (select count(*) from accounts where created_at >= p_from and created_at < p_to),
  'accounts_verified', (select count(*) from accounts where email_confirmed_at >= p_from and email_confirmed_at < p_to),
  'first_checks_saved', (select count(*) from first_checks where saved_at >= p_from and saved_at < p_to),
  'created_cohort_verified', (select count(*) from accounts where created_at >= p_from and created_at < p_to and email_confirmed_at < p_to),
  'created_cohort_first_saved', (select count(*) from accounts a join first_checks c on c.account_id = a.id
    where a.created_at >= p_from and a.created_at < p_to and c.saved_at < p_to)
);
$$;
revoke all on function public.operator_validator_funnel(timestamptz,timestamptz) from public, anon, authenticated;
grant execute on function public.operator_validator_funnel(timestamptz,timestamptz) to service_role;

notify pgrst, 'reload schema';
commit;
