begin;
create table public.listing_communities (
  listing_id uuid not null references public.listings(id) on delete cascade,
  community_id uuid not null references public.communities(id) on delete cascade,
  primary key(listing_id,community_id)
);
alter table public.listing_communities enable row level security;
grant select on public.listing_communities to anon,authenticated;
grant insert,update,delete on public.listing_communities to authenticated;
create policy "public reads published board listings" on public.listing_communities for select
using (public.has_role('admin') or (exists(select 1 from public.listings l where l.id=listing_id and l.publication_status='published') and exists(select 1 from public.communities c where c.id=community_id and c.is_published)));
create policy "admin manages board listings" on public.listing_communities for all to authenticated
using(public.has_role('admin')) with check(public.has_role('admin'));
create or replace function public.create_listing_draft_in_board(p_title text,p_slug text,p_description text,p_official_url text,p_affiliate_url text default null,p_community uuid default null)
returns uuid language plpgsql security invoker set search_path=''
as $$
declare new_id uuid;
begin
  new_id := public.create_listing_draft(p_title,p_slug,p_description,p_official_url,p_affiliate_url);
  if p_community is not null then
    insert into public.listing_communities(listing_id,community_id) values(new_id,p_community);
  end if;
  return new_id;
end;
$$;
revoke all on function public.create_listing_draft_in_board(text,text,text,text,text,uuid) from public,anon;
grant execute on function public.create_listing_draft_in_board(text,text,text,text,text,uuid) to authenticated;
commit;
