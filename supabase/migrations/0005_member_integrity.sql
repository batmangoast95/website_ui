-- Enforce moderation fields and prevent member-created content from bypassing review.
-- Apply after migrations 0001–0004 and test against an isolated Supabase project.
begin;

drop policy if exists "discussions members create" on public.discussions;
create policy "discussions members create" on public.discussions
for insert to authenticated with check (
  author_id = auth.uid() and not is_hidden and not is_pinned
  and exists (
    select 1 from public.community_members cm
    join public.communities c on c.id = cm.community_id
    where cm.community_id = discussions.community_id
      and cm.user_id = auth.uid() and c.is_published
  )
);

drop policy if exists "comments authenticated create" on public.comments;
create policy "comments authenticated create" on public.comments
for insert to authenticated with check (
  author_id = auth.uid() and not is_hidden
  and exists (
    select 1 from public.discussions d
    join public.community_members cm on cm.community_id = d.community_id
    join public.communities c on c.id = d.community_id
    where d.id = comments.discussion_id and not d.is_hidden
      and c.is_published and cm.user_id = auth.uid()
  )
  and (parent_id is null or exists (
    select 1 from public.comments parent
    where parent.id = comments.parent_id
      and parent.discussion_id = comments.discussion_id and not parent.is_hidden
  ))
);

drop policy if exists "reports reporter create" on public.reports;
create policy "reports reporter create" on public.reports
for insert to authenticated with check (
  reporter_id = auth.uid() and status = 'open'
  and reviewed_by is null and resolved_at is null
);

-- Row policies restrict which rows can be edited; this trigger also protects
-- moderation and ownership columns when an author can update their own row.
create or replace function public.guard_community_content_update()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if auth.uid() is not null and not public.has_role('moderator') then
    if tg_table_name = 'discussions' then
      if new.id is distinct from old.id or new.author_id is distinct from old.author_id
        or new.community_id is distinct from old.community_id
        or new.is_hidden is distinct from old.is_hidden
        or new.is_pinned is distinct from old.is_pinned
        or new.created_at is distinct from old.created_at then
        raise exception 'Only moderators may change discussion ownership or moderation fields'
          using errcode = '42501';
      end if;
    elsif tg_table_name = 'comments' then
      if new.id is distinct from old.id or new.author_id is distinct from old.author_id
        or new.discussion_id is distinct from old.discussion_id
        or new.parent_id is distinct from old.parent_id
        or new.is_hidden is distinct from old.is_hidden
        or new.created_at is distinct from old.created_at then
        raise exception 'Only moderators may change comment ownership or moderation fields'
          using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_discussion_update
before update on public.discussions
for each row execute function public.guard_community_content_update();

create trigger guard_comment_update
before update on public.comments
for each row execute function public.guard_community_content_update();

commit;
