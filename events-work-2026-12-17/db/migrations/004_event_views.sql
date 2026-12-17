-- Fields, lists and functions for the main page (Priority events, Calendar) and the event page (17 Dec 2026).
-- Field labels are the words of the user's designs and Kanchi's Sheets.

-- Rename a select option everywhere: the field's options, the stored values and open suggestions.
create or replace function public.rename_option(p_object text, p_field text, p_old text, p_new text, p_actor text default 'Option renamed')
returns jsonb language plpgsql security definer set search_path = public, meta, data, activity as $$
declare f meta.field := meta.field_row(p_object, p_field); n int; m int;
begin
  if f.type <> 'SELECT' then raise exception 'rename_option works on Select fields (% is %).', p_field, f.type; end if;
  if not exists (select 1 from jsonb_array_elements(f.options) o where o ->> 'value' = p_old) then raise exception '"%" is not an option of %.%.', p_old, p_object, p_field; end if;
  if exists (select 1 from jsonb_array_elements(f.options) o where o ->> 'value' = p_new) then raise exception '"%" is already an option of %.%.', p_new, p_object, p_field; end if;
  update meta.field set options = (select jsonb_agg(case when o ->> 'value' = p_old then o || jsonb_build_object('value', p_new) else o end order by ord)
                                   from jsonb_array_elements(options) with ordinality as x(o, ord)) where id = f.id;
  perform public.set_actor('SYSTEM', p_actor, null, format('Option "%s" renamed to "%s"', p_old, p_new));
  execute format('update data.%I set %I = $1 where %I = $2', p_object, p_field, p_field) using p_new, p_old;
  get diagnostics n = row_count;
  update activity.suggestion set proposed = to_jsonb(p_new) where object = p_object and field = p_field and proposed = to_jsonb(p_old) and status = 'open';
  get diagnostics m = row_count;
  return jsonb_build_object('records', n, 'open_suggestions', m);
end $$;

-- The decision words of the main page design (user, 17 Dec 2026). Skip and No-go keep their words.
select rename_option('event', 'decision', 'Go', 'Secura');
select rename_option('event', 'decision', 'Attend with tech partner', 'Tech partner');
select rename_option('event', 'decision', 'Refer to local partner', 'Local partner');
select update_field_meta('event', 'decision', '{"description": "How we go to this event. An event that is not a priority is a Skip. AI verdicts arrive as suggestions on this field."}');
select update_field_meta('event', 'priority', '{"description": "Priority or Not priority, set by a person. Priority events make the Priority events list."}');

-- Event: real dates (for \"In N days\", the order and the calendar months), country (for the flag), costs, floor plan
select create_field('event', 'start_date', 'Start date', 'DATE', '[]', null, 'First day of the 2027 edition. Empty while the date is not set.');
select create_field('event', 'end_date', 'End date', 'DATE');
select create_field('event', 'country', 'Country', 'TEXT', '[]', null, 'Two-letter country code (GB, US, AE), used for the flag.');
select create_field('event', 'exhibitor_list', 'Exhibitor list', 'SELECT',
  '[{"value":"Read","color":"green"},{"value":"No public list","color":"yellow"},{"value":"Not researched yet","color":"orange"}]', null,
  'Whether the exhibitor or sponsor list was read. Explains an empty Security tech, Partners or Drone industry column.');
select create_field('event', 'booth_price', 'Booth price', 'TEXT');
select create_field('event', 'speaking_slot_type', 'Speaking slot type', 'TEXT', '[]', null, 'e.g. Panel');
select create_field('event', 'speaking_slot_price', 'Speaking slot price', 'TEXT');
select create_field('event', 'floor_plan_link', 'Floor plan link', 'LINK');
select retire_field('event', 'notes');   -- replaced by Team notes (one record per note)

select create_field('org', 'known_partner', 'Known partner', 'BOOLEAN', '[]', null, 'A partner Kanchi wants highlighted at events (Genetec, Milestone, …).');

-- Lists that belong to an event
select create_object('key_signal', 'Key signal', 'Key signals', 'One short pointer on why an event is in or out. Name is the line itself.', 'flag', false);
select create_field('key_signal', 'event', 'Event', 'RELATION', '[]', 'event');
select create_field('key_signal', 'kind', 'Kind', 'SELECT', '[{"value":"For","color":"green"},{"value":"Against","color":"red"},{"value":"Open question","color":"gray"}]');

select create_object('team_note', 'Team note', 'Team notes', 'A note on an event from the team. Name is the note; the time and author are the record''s own.', 'note', false);
select create_field('team_note', 'event', 'Event', 'RELATION', '[]', 'event');

select create_object('event_source', 'Event source', 'Event sources', 'A page the event''s research was read from. Name is its title.', 'link', false);
select create_field('event_source', 'event', 'Event', 'RELATION', '[]', 'event');
select create_field('event_source', 'link', 'Link', 'LINK');

select create_object('deck', 'Deck', 'Decks', 'A file uploaded for an event: sales deck, sponsor pack, prospectus. Name is the file name.', 'file', false);
select create_field('deck', 'event', 'Event', 'RELATION', '[]', 'event');
select create_field('deck', 'file_path', 'File path', 'TEXT', '[]', null, 'Where the file sits in the private bucket event-decks.');
select create_field('deck', 'size', 'Size', 'NUMBER', '[]', null, 'Bytes.');

insert into storage.buckets (id, name, public) values ('event-decks', 'event-decks', false) on conflict (id) do nothing;

-- One row per event x organisation, for the chips of the main page. The app groups the types into columns.
create or replace function public.event_attendance_summary() returns jsonb language sql stable security definer
set search_path = public, meta, data, activity as $$
  select coalesce(jsonb_agg(r), '[]') from (
    select jsonb_build_object('event', a.event, 'org', o.id, 'name', o.name, 'type', o.type,
             'dji', coalesce(o.dji_dock = 'Yes', false), 'kp', coalesce(o.known_partner, false),
             'in27', bool_or(a.status = 'Confirmed 2027'),
             'past', bool_or(a.status in ('Last edition', 'Older edition', 'Inferred'))) as r
    from data.attendance a join data.org o on o.id = a.org
    where a.deleted_at is null and o.deleted_at is null
    group by a.event, o.id, o.name, o.type, o.dji_dock, o.known_partner) q
$$;

-- Every attendance row of one event with its organisation, for the event page.
create or replace function public.event_attendance(p_event uuid) returns jsonb language sql stable security definer
set search_path = public, meta, data, activity as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'org', o.id, 'name', o.name, 'type', o.type,
           'dji', coalesce(o.dji_dock = 'Yes', false), 'dock_brand', o.dock_brand, 'kp', coalesce(o.known_partner, false),
           'year', a.edition_year, 'status', a.status, 'role', a.role, 'person', a.person_or_stand,
           'dock_note', a.dock_or_drone_note, 'link', a.source_link) order by o.name), '[]')
  from data.attendance a join data.org o on o.id = a.org
  where a.event = p_event and a.deleted_at is null and o.deleted_at is null
$$;

do $$ declare fn record; begin
  for fn in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and pg_get_userbyid(p.proowner) = current_user loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn.sig);
    execute format('grant execute on function %s to service_role', fn.sig);
  end loop;
end $$;
