begin;
create or replace function noir_private.valid_parent_comment(p_parent uuid, p_discussion uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.comments c
    join public.discussions d on d.id=c.discussion_id
    join public.community_members cm on cm.community_id=d.community_id
    where c.id=p_parent and c.discussion_id=p_discussion and not c.is_hidden
      and not d.is_hidden and cm.user_id=(select auth.uid())
  );
$$;
revoke all on function noir_private.valid_parent_comment(uuid,uuid) from public;
grant execute on function noir_private.valid_parent_comment(uuid,uuid) to authenticated;
drop policy if exists "comments authenticated create" on public.comments;
create policy "comments authenticated create" on public.comments
for insert to authenticated with check (
  author_id = (select auth.uid()) and not is_hidden
  and exists (
    select 1 from public.discussions d
    join public.community_members cm on cm.community_id=d.community_id
    join public.communities c on c.id=d.community_id
    where d.id=comments.discussion_id and not d.is_hidden
      and c.is_published and cm.user_id=(select auth.uid())
  )
  and (parent_id is null or noir_private.valid_parent_comment(parent_id, discussion_id))
);
commit;
