alter table public.direct_messages
  add column reply_to uuid references public.direct_messages(id) on delete set null,
  add column sender_reaction text,
  add column recipient_reaction text,
  add column edited_at timestamptz,
  add column deleted_at timestamptz;
