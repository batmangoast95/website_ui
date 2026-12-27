begin;
create schema if not exists noir_private;
revoke all on schema noir_private from public;
grant usage on schema noir_private to anon, authenticated;
create or replace function noir_private.has_role(required_role text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid())
    and (role = required_role or role = 'admin'));
$$;
revoke all on function noir_private.has_role(text) from public;
grant execute on function noir_private.has_role(text) to anon, authenticated;
create or replace function public.has_role(required_role text)
returns boolean language sql stable security invoker set search_path = ''
as $$ select noir_private.has_role(required_role); $$;
commit;
