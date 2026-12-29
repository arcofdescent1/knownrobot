alter table public.direct_messages add column extra_files jsonb not null default '[]' check (jsonb_array_length(extra_files) <= 4);
