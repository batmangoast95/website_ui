begin;
revoke update on public.notifications from authenticated;
grant update(read_at) on public.notifications to authenticated;
revoke update on public.profiles from authenticated;
grant update(display_name,bio) on public.profiles to authenticated;
commit;
