-- S-local-116 (owner, 10 Dec 2026, Events overview): "some of the events that the agent finds are irrelevant for us,
-- and I don't want those to be in our not going list. I just want to have that data deleted altogether."
-- A person deletes an event series from the Events screens: every edition leaves the Events lists, the calendar,
-- Confirm attendance and the events radar, and stays out when the radar finds a next edition. The rows are kept
-- (other records point at them) and the change is audited, so it can be undone; it is never a hard delete.
alter table public.event_series
  add column removed_at timestamptz,
  add column removed_by uuid references public.app_user (id);
comment on column public.event_series.removed_at is
  'S-local-116: deleted from the Events screens by a person (removed_by). Hidden from every Events list, the calendar and the events radar; null = shown.';

create or replace function public.set_series_removed(p_series_id uuid, p_removed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
begin
  perform public.require_permission('event.plan');
  if public.is_auto_accept_user() then
    raise exception 'only a person deletes an event' using errcode = '42501';
  end if;
  select jsonb_build_object('removed_at', removed_at, 'removed_by', removed_by)
    into v_old from public.event_series where id = p_series_id for update;
  if v_old is null then
    raise exception 'event not found' using errcode = 'P0002';
  end if;
  update public.event_series
     set removed_at = case when p_removed then now() end,
         removed_by = case when p_removed then auth.uid() end,
         updated_at = now()
   where id = p_series_id;
  perform public.write_audit('event_series', p_series_id, 'removed', v_old,
    jsonb_build_object('removed', p_removed), 'ui', null, null);
end;
$$;
revoke execute on function public.set_series_removed(uuid, boolean) from public, anon;
grant execute on function public.set_series_removed(uuid, boolean) to authenticated, service_role;
