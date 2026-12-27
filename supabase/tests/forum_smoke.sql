-- Transactional database smoke tests. Run against a dedicated development project.
-- All users and records below are rolled back.
begin;
insert into auth.users(id,email) values
 ('165e7ca4-8b7b-4ff5-a5e3-f562b570c001','noir-smoke-one@example.invalid'),
 ('165e7ca4-8b7b-4ff5-a5e3-f562b570c002','noir-smoke-two@example.invalid');
insert into public.communities(id,name,slug,is_published) values
 ('165e7ca4-8b7b-4ff5-a5e3-f562b570c003','Test board','noir-smoke-board',true);
insert into public.community_members(community_id,user_id) values
 ('165e7ca4-8b7b-4ff5-a5e3-f562b570c003','165e7ca4-8b7b-4ff5-a5e3-f562b570c001'),
 ('165e7ca4-8b7b-4ff5-a5e3-f562b570c003','165e7ca4-8b7b-4ff5-a5e3-f562b570c002');
set local role authenticated;
select set_config('request.jwt.claim.sub','165e7ca4-8b7b-4ff5-a5e3-f562b570c001',true);
insert into public.discussions(id,community_id,author_id,title,body) values
 ('165e7ca4-8b7b-4ff5-a5e3-f562b570c004','165e7ca4-8b7b-4ff5-a5e3-f562b570c003','165e7ca4-8b7b-4ff5-a5e3-f562b570c001','Smoke test topic','Test body');
select set_config('request.jwt.claim.sub','165e7ca4-8b7b-4ff5-a5e3-f562b570c002',true);
insert into public.comments(discussion_id,author_id,body) values
 ('165e7ca4-8b7b-4ff5-a5e3-f562b570c004','165e7ca4-8b7b-4ff5-a5e3-f562b570c002','Test reply');
do $$ begin
  if (select count(*) from public.forum_topics('165e7ca4-8b7b-4ff5-a5e3-f562b570c003','smoke','activity',0) where reply_count=1) <> 1 then
    raise exception 'Joined member cannot see expected topic and reply count';
  end if;
end $$;
select set_config('request.jwt.claim.sub','165e7ca4-8b7b-4ff5-a5e3-f562b570c001',true);
do $$ begin
  if (select count(*) from public.notifications where user_id='165e7ca4-8b7b-4ff5-a5e3-f562b570c001' and type='reply') <> 1 then
    raise exception 'Expected one reply notification for topic author';
  end if;
end $$;
select set_config('request.jwt.claim.sub','165e7ca4-8b7b-4ff5-a5e3-f562b570c099',true);
do $$ begin
  if (select count(*) from public.forum_topics('165e7ca4-8b7b-4ff5-a5e3-f562b570c003','','activity',0)) <> 0 then
    raise exception 'Non-member can see private forum topics';
  end if;
end $$;
rollback;
