-- The event page's Accounts list (user, 17 Dec 2026): dock users on top with a green row, revenue under the type.
-- event_attendance gains `dock` (any dock fact: DJI dock Yes or No), `revenue` and `revenue_period`. Existing keys unchanged.
create or replace function public.event_attendance(p_event uuid) returns jsonb language sql stable security definer
set search_path = public, meta, data, activity as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'org', o.id, 'name', o.name, 'type', o.type,
           'dji', coalesce(o.dji_dock = 'Yes', false), 'dock', o.dji_dock is not null, 'dock_brand', o.dock_brand,
           'kp', coalesce(o.known_partner, false),
           'revenue', o.annual_revenue, 'revenue_period', o.revenue_period,
           'year', a.edition_year, 'status', a.status, 'role', a.role, 'person', a.person_or_stand,
           'dock_note', a.dock_or_drone_note, 'link', a.source_link) order by o.name), '[]')
  from data.attendance a join data.org o on o.id = a.org
  where a.event = p_event and a.deleted_at is null and o.deleted_at is null
$$;
revoke execute on function public.event_attendance(uuid) from public, anon, authenticated;
grant execute on function public.event_attendance(uuid) to service_role;
