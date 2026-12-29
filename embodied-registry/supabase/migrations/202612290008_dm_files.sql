begin;
alter table public.direct_messages add column attachment_name text, add column attachment_bytes integer check (attachment_bytes between 1 and 3145728), add column attachment_type text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('dm-private','dm-private',false,3145728,array['application/octet-stream']);
commit;
