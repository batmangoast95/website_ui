-- NOIR security hardening migration 0002
-- Tighten membership and author-update checks. Apply after 0001_initial_schema.sql.

drop policy if exists "roles admin read" on public.user_roles;
create policy "roles self or admin read" on public.user_roles
for select using (user_id = auth.uid() or public.has_role('admin'));

drop policy if exists "community members self join" on public.community_members;
create policy "community members self join published" on public.community_members
for insert with check (
  user_id = auth.uid()
  and member_role = 'member'
  and exists (
    select 1 from public.communities c
    where c.id = community_id and c.is_published = true
  )
);

drop policy if exists "discussions author or mod update" on public.discussions;
create policy "discussions author or mod update" on public.discussions
for update
using (author_id = auth.uid() or public.has_role('moderator'))
with check (
  public.has_role('moderator')
  or (
    author_id = auth.uid()
    and exists (
      select 1 from public.community_members cm
      where cm.community_id = discussions.community_id
        and cm.user_id = auth.uid()
    )
  )
);

drop policy if exists "comments author or mod update" on public.comments;
create policy "comments author or mod update" on public.comments
for update
using (author_id = auth.uid() or public.has_role('moderator'))
with check (
  public.has_role('moderator')
  or (
    author_id = auth.uid()
    and exists (
      select 1
      from public.discussions d
      join public.community_members cm on cm.community_id = d.community_id
      where d.id = comments.discussion_id
        and cm.user_id = auth.uid()
        and not d.is_hidden
    )
  )
);

-- Public visitors can submit a report only when signed in. Moderators/admins
-- can review reports through the protected moderation surface added later.
