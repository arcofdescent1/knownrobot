begin;
alter table public.message_conversations
 add column requester_muted boolean not null default false,
 add column recipient_muted boolean not null default false,
 add column requester_archived boolean not null default false,
 add column recipient_archived boolean not null default false;
alter table public.direct_messages add column pinned_at timestamptz;
create function public.search_private_messages(viewer uuid, term text)
returns table(id uuid, conversation_id uuid, excerpt text)
language sql stable security invoker set search_path = '' as $$
 select m.id,m.conversation_id,substring(m.body from greatest(1,strpos(lower(m.body),lower(term))-32) for 140)
 from public.direct_messages m
 where viewer in (m.sender_id,m.recipient_id) and m.deleted_at is null
 and length(term) between 2 and 100 and strpos(lower(m.body),lower(term))>0
 order by m.created_at desc limit 50
$$;
revoke all on function public.search_private_messages(uuid,text) from public,anon,authenticated;
grant execute on function public.search_private_messages(uuid,text) to service_role;
commit;
