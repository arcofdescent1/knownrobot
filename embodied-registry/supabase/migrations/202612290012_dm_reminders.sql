begin;
alter table public.message_conversations
 add column requester_pinned boolean not null default false,
 add column recipient_pinned boolean not null default false,
 add column requester_reminder timestamptz,
 add column recipient_reminder timestamptz;
create function public.inbox_unread_total(viewer uuid)
returns bigint language sql stable security invoker set search_path = '' as $$
 select (select count(*) from public.direct_messages where recipient_id=viewer and read_at is null)
 + (select count(*) from public.message_conversations c
 where ((c.requester_id=viewer and c.requester_reminder is not null)
 or (c.recipient_id=viewer and c.recipient_reminder is not null))
 and not exists(select 1 from public.direct_messages m where m.conversation_id=c.id and m.recipient_id=viewer and m.read_at is null))
$$;
revoke all on function public.inbox_unread_total(uuid) from public,anon,authenticated;
grant execute on function public.inbox_unread_total(uuid) to service_role;
commit;
