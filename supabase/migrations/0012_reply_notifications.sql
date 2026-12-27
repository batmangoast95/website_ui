begin;
create or replace function noir_private.notify_topic_author()
returns trigger language plpgsql security definer set search_path=''
as $$
declare recipient uuid; board_slug text; topic_title text;
begin
  select d.author_id,c.slug,d.title into recipient,board_slug,topic_title
  from public.discussions d join public.communities c on c.id=d.community_id
  where d.id=new.discussion_id and not d.is_hidden and c.is_published;
  if recipient is not null and recipient<>new.author_id then
    insert into public.notifications(user_id,type,title,body,target_url)
    values(recipient,'reply','New reply to your topic',left(topic_title,180),
      '/community/'||board_slug||'/topic/'||new.discussion_id::text);
  end if;
  return new;
end;
$$;
revoke all on function noir_private.notify_topic_author() from public,anon,authenticated;
create trigger noir_notify_reply after insert on public.comments for each row execute function noir_private.notify_topic_author();
create index if not exists noir_notifications_unread_idx on public.notifications(user_id,created_at desc) where read_at is null;
commit;
