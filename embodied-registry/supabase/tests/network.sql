begin;
do $$
declare
 s bigint:=floor(extract(epoch from now())/43200);
 cards jsonb:=(select jsonb_agg(i) from generate_series(1,25)i);
begin
 if has_function_privilege('authenticated','public.publish_network(bigint,jsonb,jsonb)','execute')
 or has_function_privilege('anon','public.publish_network(bigint,jsonb,jsonb)','execute')
 then raise exception 'Network publication must be service-only'; end if;
 if public.publish_network(s-1,cards,'[]')<>'stale' then raise exception 'stale'; end if;
 if public.publish_network(s,cards,'[]')<>'published' then raise exception 'failed publication'; end if;
 if public.publish_network(s,cards,'[]')<>'existing' then raise exception 'duplicate';end if;
 update public.network_control set paused=true where id;
 if public.publish_network(s,cards,'[]')<>'paused' then raise exception 'pause'; end if;
end $$;
rollback;
