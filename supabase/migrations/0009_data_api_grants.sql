begin;
grant select on public.categories, public.communities, public.creators, public.listings, public.listing_links, public.tags, public.listing_tags, public.profiles to anon, authenticated;
grant select on public.user_roles, public.community_members, public.discussions, public.comments, public.bookmarks, public.follows, public.reports, public.notifications, public.affiliate_clicks to authenticated;
grant insert on public.community_members, public.discussions, public.comments, public.bookmarks, public.follows, public.reports, public.affiliate_clicks to authenticated;
grant insert on public.affiliate_clicks to anon;
grant update on public.discussions, public.comments, public.profiles, public.reports, public.notifications to authenticated;
grant delete on public.community_members, public.bookmarks, public.follows to authenticated;
grant insert, update, delete on public.categories, public.communities, public.creators, public.listings, public.listing_links, public.tags, public.listing_tags to authenticated;
commit;
