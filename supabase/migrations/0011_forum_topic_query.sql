begin;
create index if not exists noir_comments_discussion_visible_time_idx on public.comments (discussion_id, created_at desc) where not is_hidden;
create or replace function public.forum_topics(p_community uuid,p_search text default '',p_sort text default 'activity',p_offset integer default 0)
returns table(id uuid,title text,created_at timestamptz,author_name text,is_pinned boolean,reply_count bigint,last_activity timestamptz)
language sql stable security invoker set search_path = ''
as $$
  select d.id,d.title,d.created_at,coalesce(nullif(p.display_name,''),p.username,'Member'),d.is_pinned,
    count(c.id),greatest(d.created_at,coalesce(max(c.created_at),d.created_at))
  from public.discussions d
  left join public.profiles p on p.id=d.author_id
  left join public.comments c on c.discussion_id=d.id and not c.is_hidden
  where d.community_id=p_community and not d.is_hidden
    and strpos(lower(d.title),lower(left(trim(coalesce(p_search,'')),180)))>0
  group by d.id,p.display_name,p.username
  order by d.is_pinned desc,
    case when p_sort='oldest' then d.created_at end asc,
    case when p_sort='newest' then d.created_at end desc,
    case when p_sort not in ('oldest','newest') or p_sort is null then greatest(d.created_at,coalesce(max(c.created_at),d.created_at)) end desc,
    d.id desc
  limit 31 offset greatest(coalesce(p_offset,0),0);
$$;
revoke all on function public.forum_topics(uuid,text,text,integer) from public,anon;
grant execute on function public.forum_topics(uuid,text,text,integer) to authenticated;
commit;
