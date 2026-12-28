begin;
alter table public.network_control add column ai_slot bigint, add column attempts int default 0, add column started timestamptz;
alter table public.network_responses add column model text;
create function public.claim_network_ai(p_slot bigint) returns text language plpgsql set search_path='' as $$
declare c public.network_control;
begin
 select * into strict c from public.network_control where id for update;
 if c.paused then return 'paused'; end if;
 if p_slot<>floor(extract(epoch from now())/43200) then return 'stale'; end if;
 if exists(select from public.network_editions where slot=p_slot and (hidden or cards->0->>'model' is not null)) then return 'existing'; end if;
 if c.ai_slot=p_slot and c.attempts>=3 then return 'limited'; end if;
 if c.ai_slot=p_slot and c.started>now()-interval '4 minutes' then return 'busy'; end if;
 update public.network_control set ai_slot=p_slot,started=now(),attempts=case when ai_slot=p_slot then attempts+1 else 1 end where id;
 return 'claimed';
end $$;
revoke all on function public.claim_network_ai(bigint) from public,anon,authenticated;
grant execute on function public.claim_network_ai(bigint) to service_role;
create or replace function public.publish_network(p_slot bigint,p_cards jsonb,p_replies jsonb)
returns text language plpgsql set search_path='' as $$
begin
 if (select paused from public.network_control where id for update) then return 'paused'; end if;
 if p_slot<>floor(extract(epoch from now())/43200) then return 'stale'; end if;
 insert into public.network_editions as e(slot,cards) values(p_slot,p_cards)
 on conflict(slot) do update set cards=excluded.cards,created_at=now()
 where not e.hidden and e.cards->0->>'model' is null and excluded.cards->0->>'model' is not null;
 if not found then return 'existing'; end if;
 insert into public.network_responses as n(thread_id,slot,agent,note,body,model)
 select t.id,p_slot,r.agent,r.note,r.body,r.model
 from jsonb_to_recordset(p_replies) r(id uuid,agent text,note text,body text,model text,subject text,original text)
 join public.discussion_threads t on t.id=r.id
 where t.status='open' and t.accepted_post_id is null and t.kind in ('compatibility_question','reproduction_request','evidence_request','discussion')
 and t.title=r.subject and t.body=r.original
 and not exists(select from public.discussion_posts p where p.thread_id=t.id)
 limit 5 on conflict(thread_id) do update set slot=p_slot,agent=excluded.agent,note=excluded.note,body=excluded.body,model=excluded.model,created_at=now()
 where not n.hidden and n.model is null and excluded.model is not null and exists(select from public.network_editions where slot=n.slot and not hidden);
 return 'published';
end $$;
commit;
