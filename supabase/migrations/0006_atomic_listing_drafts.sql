-- Create a draft and its destination in the same database transaction.
-- Execute only after migrations 0001–0005.
begin;

create or replace function public.create_listing_draft(
  p_title text, p_slug text, p_description text,
  p_official_url text, p_affiliate_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_id uuid;
begin
  if auth.uid() is null or not public.has_role('admin') then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_title, ''))) = 0 or length(p_title) > 180
     or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or length(p_slug) > 180
     or length(trim(coalesce(p_description, ''))) = 0
     or length(p_description) > 1000
     or coalesce(p_official_url, '') !~ '^https://[^[:space:]]+$'
     or (p_affiliate_url is not null and p_affiliate_url !~ '^https://[^[:space:]]+$') then
    raise exception 'Invalid draft fields' using errcode = '22023';
  end if;
  insert into public.listings(title, slug, description, publication_status, verification_status, created_by)
  values(trim(p_title), p_slug, trim(p_description), 'draft', 'pending', auth.uid())
  returning id into new_id;
  insert into public.listing_links(listing_id, official_url, affiliate_url, label)
  values(new_id, p_official_url, p_affiliate_url, 'Visit official destination');
  return new_id;
end;
$$;

revoke all on function public.create_listing_draft(text,text,text,text,text) from public, anon;
grant execute on function public.create_listing_draft(text,text,text,text,text) to authenticated;
commit;
