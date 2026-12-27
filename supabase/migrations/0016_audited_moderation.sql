begin;
grant select,insert on public.moderation_logs to authenticated;
drop policy if exists "moderation logs mod insert" on public.moderation_logs;
create policy "moderation logs mod insert" on public.moderation_logs for insert to authenticated
with check (public.has_role('moderator') and moderator_id=(select auth.uid()));
create or replace function public.moderate_reported_content(p_report_id uuid,p_hidden boolean)
returns boolean language plpgsql security invoker set search_path=''
as $$
declare report_row record; changed uuid;
begin
  if (select auth.uid()) is null or not public.has_role('moderator') then
    raise exception 'Moderator access required' using errcode='42501';
  end if;
  select target_type,target_id,reason into report_row from public.reports where id=p_report_id;
  if not found or report_row.target_type not in ('discussion','comment') then
    raise exception 'Report not found or content is not a discussion or reply' using errcode='22023';
  end if;
  if report_row.target_type='discussion' then
    update public.discussions set is_hidden=p_hidden where id=report_row.target_id returning id into changed;
  else
    update public.comments set is_hidden=p_hidden where id=report_row.target_id returning id into changed;
  end if;
  if changed is null then raise exception 'Reported content is unavailable' using errcode='22023'; end if;
  insert into public.moderation_logs(moderator_id,action,target_type,target_id,reason)
  values((select auth.uid()),case when p_hidden then 'hide' else 'restore' end,report_row.target_type,report_row.target_id,left(report_row.reason,500));
  return true;
end;
$$;
revoke all on function public.moderate_reported_content(uuid,boolean) from public,anon;
grant execute on function public.moderate_reported_content(uuid,boolean) to authenticated;
commit;
