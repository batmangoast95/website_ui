-- Harden trigger helpers and run draft creation under the caller's RLS policies.
begin;
alter function public.set_updated_at() set search_path = '';
revoke execute on function public.handle_new_user() from public, anon, authenticated;
alter function public.create_listing_draft(text,text,text,text,text) security invoker;
commit;
