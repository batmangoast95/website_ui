begin;
create or replace function public.create_listing_draft_with_creator(p_title text,p_slug text,p_description text,p_official_url text,p_affiliate_url text default null,p_community uuid default null,p_creator uuid default null)
returns uuid language plpgsql security invoker set search_path=''
as $$
declare new_id uuid;
begin
  new_id := public.create_listing_draft_in_board(p_title,p_slug,p_description,p_official_url,p_affiliate_url,p_community);
  if p_creator is not null then
    update public.listings set creator_id=p_creator where id=new_id;
  end if;
  return new_id;
end;
$$;
revoke all on function public.create_listing_draft_with_creator(text,text,text,text,text,uuid,uuid) from public,anon;
grant execute on function public.create_listing_draft_with_creator(text,text,text,text,text,uuid,uuid) to authenticated;
commit;