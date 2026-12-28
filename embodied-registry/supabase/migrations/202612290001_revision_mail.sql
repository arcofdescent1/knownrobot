begin;
alter table public.community_preferences add column revisions boolean not null default false;
create function public.queue_revision_mail() returns trigger language plpgsql set search_path='' as $$
declare notice uuid;
begin
 if new.head=old.head or new.head=new.seen or not exists(
   select from public.community_preferences where account_id=new.account_id and revisions
 ) then return new; end if;
 insert into public.notifications(recipient_id,event_type,title,body,href,resource_key)
 values(new.account_id,'artifact_revision','Watched repository updated',
 left(new.source_url,500)||' changed from '||old.head||' to '||new.head,
 '/notifications','revision:'||new.id||':'||new.head)
 on conflict do nothing returning id into notice;
 if notice is not null then
   insert into public.community_mail(notice_id,category) values(notice,'revisions');
 end if;
 return new;
end $$;
revoke all on function public.queue_revision_mail() from public,anon,authenticated;
grant execute on function public.queue_revision_mail() to service_role;
create trigger revision_email after update of head on public.repository_watches
 for each row execute function public.queue_revision_mail();
commit;
