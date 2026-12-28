begin;
alter table public.mcp_grants add column refresh_hash text unique,
 add column renew_until timestamptz, add column used_hashes text[] not null default '{}';
create function public.rotate_mcp(p_old text,p_client text,p_next text,p_access text,p_scope text[])
returns text[] language plpgsql set search_path='' as $$
declare g public.mcp_grants;
begin
 select * into g from public.mcp_grants
 where client=p_client and challenge is null and renew_until>now()
 and (refresh_hash=p_old or p_old=any(used_hashes)) for update;
 if not found then return null; end if;
 if g.refresh_hash is distinct from p_old then
  delete from public.mcp_grants where id=g.id;
  return null;
 end if;
 if p_scope is not null and not (p_scope @> g.scopes and g.scopes @> p_scope) then return null; end if;
 update public.mcp_grants set used_hashes=array_append(used_hashes,p_old),
 refresh_hash=p_next,digest=p_access,expires=least(renew_until,now()+interval '1 hour')
 where id=g.id;
 return g.scopes;
end $$;
revoke all on function public.rotate_mcp(text,text,text,text,text[]) from public,anon,authenticated;
grant execute on function public.rotate_mcp(text,text,text,text,text[]) to service_role;
commit;
