-- Updates passed on by the user on 17 Dec 2026, on top of the handed-over files.
--   A. Kanchi's update of her master Sheet (as summarised to us; the CBC link and the floor plan links were not passed on)
--   B. Seven accounts the user named as having a verified DJI dock
-- Written with source AI_ON_COMMAND (the user asked for it); each batch can be undone with undo_batch().
\set ON_ERROR_STOP on
\set who 'bhimrao.more'

select start_batch('Kanchi''s update, 17 Dec 2026 (dock users, Versaterm, IACP note)', 'AI_ON_COMMAND', :'who') as b \gset a_

-- A1. Peel Regional Police and Calgary Police Service: DJI dock users, seen at IACP 2024 only
select upsert_records('org', jsonb_agg(jsonb_build_object('name', n, 'type', 'Police & public safety', 'country', 'CA', 'dji_dock', 'Yes', 'dock_brand', 'DJI', 'dock_source', 'Kanchi')),
                      'AI_ON_COMMAND', :'who', :'a_b', 'Kanchi''s update of 17 Dec 2026: added as DJI dock users, source a CBC article')
from unnest(array['Peel Regional Police', 'Calgary Police Service']) n
where not exists (select 1 from data.org o where lower(o.name) = lower(n)) \g /dev/null

select upsert_records('dock_user', jsonb_agg(jsonb_build_object('name', o.name, 'org', o.id, 'dji_dock', 'Yes', 'dock_brand', 'DJI', 'dock_source', 'Kanchi',
         'evidence', 'CBC article (Kanchi''s master Sheet, 17 Dec 2026; the link was not passed on to us)', 'account_name', o.name)),
       'AI_ON_COMMAND', :'who', :'a_b')
from data.org o where o.name in ('Peel Regional Police', 'Calgary Police Service')
  and not exists (select 1 from data.dock_user d where d.name = o.name) \g /dev/null

select upsert_records('attendance', jsonb_agg(jsonb_build_object('name', o.name || ' at IACP Annual Conference (2024)', 'org', o.id, 'event', e.id,
         'edition_year', '2024', 'status', 'Older edition', 'found_in', 'Kanchi''s update, 17 Dec 2026',
         'note', 'Only seen at IACP 2024. Role not passed on.')),
       'AI_ON_COMMAND', :'who', :'a_b')
from data.org o cross join data.event e
where o.name in ('Peel Regional Police', 'Calgary Police Service') and e.name = 'IACP Annual Conference'
  and not exists (select 1 from data.attendance a where a.org = o.id and a.event = e.id) \g /dev/null

-- A2. Hamilton Police Service: Kanchi confirmed DJI (it was already DJI from Secura Intelligence)
select update_record('dock_user', d.id, jsonb_build_object('dock_source', 'Secura Intelligence; Kanchi', 'dock_note', 'DJI confirmed by Kanchi, 17 Dec 2026'),
                     'AI_ON_COMMAND', :'who', :'a_b')
from data.dock_user d where d.name = 'Hamilton Police Service' and coalesce(d.dock_source, '') not like '%Kanchi%' \g /dev/null
select update_record('org', o.id, jsonb_build_object('dock_source', 'Secura Intelligence; Kanchi'), 'AI_ON_COMMAND', :'who', :'a_b')
from data.org o where o.name = 'Hamilton Police Service' and coalesce(o.dock_source, '') not like '%Kanchi%' \g /dev/null

-- A3. Versaterm (DroneSense): already a Drone competitor with its 2027 rows; the past Commercial UAV Expo row was missing
select upsert_records('attendance', jsonb_agg(jsonb_build_object('name', 'Versaterm (DroneSense) at Commercial UAV Expo', 'org', o.id, 'event', e.id,
         'edition_year', 'Not stated', 'status', 'Needs check', 'found_in', 'Kanchi''s update, 17 Dec 2026',
         'note', 'Kanchi: at past editions of Commercial UAV Expo. Which year and the source were not passed on.')),
       'AI_ON_COMMAND', :'who', :'a_b')
from data.org o cross join data.event e
where o.name = 'Versaterm (DroneSense)' and e.name = 'Commercial UAV Expo'
  and not exists (select 1 from data.attendance a where a.org = o.id and a.event = e.id) \g /dev/null

-- A4. IACP 2027 sweep, as a team note on the event (Canadian Police Knowledge Network is a note only, not a dock user)
select create_record('team_note', jsonb_build_object('event', e.id, 'name',
  'IACP 2027 sweep (Kanchi, 17 Dec 2026): no Canadian police service is on the 2027 list yet. Canadian Police Knowledge Network is on it, noted only, not a dock user.'),
  'AI_ON_COMMAND', :'who', :'a_b')
from data.event e where e.name = 'IACP Annual Conference'
  and not exists (select 1 from data.team_note t where t.event = e.id and t.name like 'IACP 2027 sweep (Kanchi%') \g /dev/null

-- B. Seven accounts with a verified DJI dock (the user's word, 17 Dec 2026). Dock accounts with no listed event,
--    so they go in Dock users; they are not linked to an organisation at events.
select start_batch('Seven verified DJI dock accounts named by the user, 17 Dec 2026', 'AI_ON_COMMAND', :'who') as b \gset b_
select upsert_records('dock_user', jsonb_agg(jsonb_build_object('name', n, 'dji_dock', 'Yes', 'dock_brand', 'DJI', 'dock_source', 'Team (17 Dec 2026)',
         'recorded_by', :'who', 'dock_note', 'Verified DJI dock, as told by the team on 17 Dec 2026. No public source recorded yet.', 'account_name', n)),
       'AI_ON_COMMAND', :'who', :'b_b')
from unnest(array['Cargill Security Chile', 'Queensland Transport & Main Roads', 'Port of Martinique', 'Linear Tech Mexico', 'Securitas Belgium', 'Siemens Belgium', 'Sirisoft Thailand']) n
where not exists (select 1 from data.dock_user d where lower(d.name) = lower(n)) \g /dev/null
