begin;
alter table public.discussion_threads alter column artifact_id drop not null;
alter table public.discussion_threads add column if not exists field_note_slug text check (field_note_slug ~ '^[a-z0-9-]{1,180}$');
create index if not exists discussion_note_time on public.discussion_threads(field_note_slug,updated_at desc) where field_note_slug is not null;
alter table public.compatibility_clinics add column if not exists host_confirmed boolean not null default false;
commit;
