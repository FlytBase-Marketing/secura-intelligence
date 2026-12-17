-- Starting objects for the 2027 events work (17 Dec 2026), made with the same functions the app and agents use.
-- Field labels are the column names of Kanchi's master Sheet and priority Sheet.

select create_object('event', 'Event', 'Events', 'A security, public-safety or drone industry event (one row per event series).', 'calendar', false);
select create_object('org', 'Organisation', 'Organisations', 'An organisation seen at events: one name per organisation.', 'building', false);
select create_object('attendance', 'Attendance', 'Attendance', 'One organisation at one event in one edition year, with its role and where that was found.', 'users', false);
select create_object('dock_user', 'Dock user', 'Dock users', 'An account known to run a drone dock, with the brand and the evidence.', 'target', false);

-- Events
select create_field('event', 'decision', 'Decision', 'SELECT', '[
  {"value":"Go","color":"green"},{"value":"Attend with tech partner","color":"turquoise"},
  {"value":"Refer to local partner","color":"blue"},{"value":"Skip","color":"gray"},{"value":"No-go","color":"red"}]',
  null, 'The decision on this event. AI verdicts arrive as suggestions on this field.');
select create_field('event', 'priority', 'Priority', 'BOOLEAN', '[]', null, 'Ticked by a person after vetting: the event belongs on the priority list.');
select create_field('event', 'dates_2027', 'Dates 2027', 'TEXT');
select create_field('event', 'place', 'Place', 'TEXT');
select create_field('event', 'region', 'Region', 'SELECT', '[
  {"value":"Europe","color":"blue"},{"value":"North America","color":"purple"},{"value":"Asia Pacific","color":"orange"},
  {"value":"Middle East","color":"yellow"},{"value":"Latin America","color":"pink"},{"value":"Africa","color":"turquoise"}]');
select create_field('event', 'owner', 'Owner', 'TEXT');
select create_field('event', 'notes', 'Notes', 'RICH_TEXT');
select create_field('event', 'attendees', 'Attendees', 'NUMBER');
select create_field('event', 'exhibitors', 'Exhibitors', 'NUMBER');
select create_field('event', 'what_it_is', 'What it is', 'RICH_TEXT');
select create_field('event', 'size_and_audience', 'Size and audience', 'RICH_TEXT');
select create_field('event', 'drone_sessions', 'Drone sessions', 'RICH_TEXT');
select create_field('event', 'dock_users', 'Dock users', 'RICH_TEXT', '[]', null, 'Summary written with the verdict (priority Sheet column).');
select create_field('event', 'icp_accounts', 'ICP accounts', 'RICH_TEXT', '[]', null, 'Summary written with the verdict (priority Sheet column).');
select create_field('event', 'signals', 'Signals', 'RICH_TEXT');
select create_field('event', 'tech_partner', 'Tech partner', 'TEXT');
select create_field('event', 'local_partner', 'Local partner', 'TEXT');
select create_field('event', 'evidence_used', 'Evidence used', 'RICH_TEXT');
select create_field('event', 'data_gaps', 'Data gaps', 'RICH_TEXT');
select create_field('event', 'confidence', 'Confidence', 'SELECT', '[{"value":"high","color":"green"},{"value":"medium","color":"yellow"},{"value":"low","color":"gray"}]');
select create_field('event', 'coverage', 'Coverage', 'RICH_TEXT');
select create_field('event', 'still_to_research', 'Still to research', 'RICH_TEXT');
select create_field('event', 'research_status', 'Research status', 'SELECT', '[{"value":"Researched now","color":"blue"},{"value":"Done (GSX depth)","color":"green"}]');
select create_field('event', 'official_link', 'Official link', 'LINK');
select create_field('event', 'event_id', 'Event ID', 'NUMBER', '[]', null, 'The id used in Kanchi''s Sheets and the old files.');

-- Organisations
select create_field('org', 'type', 'Type', 'SELECT', '[
  {"value":"Police & public safety","color":"blue"},{"value":"Government","color":"sky"},{"value":"Enterprise security","color":"purple"},
  {"value":"Security company","color":"green"},{"value":"Security tech","color":"turquoise"},
  {"value":"Security industry tech partner","color":"yellow"},{"value":"Drone industry tech partner","color":"yellow"},
  {"value":"Regional partner","color":"orange"},{"value":"Drone competitor","color":"red"},{"value":"Drone industry tech","color":"pink"},
  {"value":"Counter-drone","color":"gray"},{"value":"DJI and dealers","color":"orange"},{"value":"Lead","color":"green"},{"value":"Integrator","color":"gray"}]',
  null, 'Kanchi''s type calls.');
select create_field('org', 'dji_dock', 'DJI dock', 'SELECT', '[{"value":"Yes","color":"green"},{"value":"No","color":"gray"}]', null,
  'Yes = evidence of running a DJI dock (green). No = a dock of another brand or no named brand (DJI not confirmed).');
select create_field('org', 'dock_brand', 'Dock brand', 'TEXT');
select create_field('org', 'dock_source', 'Dock source', 'TEXT');
select create_field('org', 'annual_revenue', 'Annual revenue', 'TEXT', '[]', null, 'As published, in its own currency. Never estimated by us.');
select create_field('org', 'revenue_period', 'Revenue period', 'TEXT');
select create_field('org', 'revenue_basis', 'Revenue basis', 'TEXT');
select create_field('org', 'revenue_source', 'Revenue source', 'TEXT');
select create_field('org', 'revenue_note', 'Revenue note', 'RICH_TEXT');
select create_field('org', 'country', 'Country', 'TEXT');
select create_field('org', 'notes', 'Notes', 'RICH_TEXT');

-- Attendance
select create_field('attendance', 'org', 'Organisation', 'RELATION', '[]', 'org');
select create_field('attendance', 'event', 'Event', 'RELATION', '[]', 'event');
select create_field('attendance', 'edition_year', 'Edition year', 'TEXT', '[]', null, 'Never guessed: 2027 only when a 2027 source says so.');
select create_field('attendance', 'status', 'Status', 'SELECT', '[
  {"value":"Confirmed 2027","color":"green"},{"value":"Last edition","color":"blue"},{"value":"Older edition","color":"gray"},
  {"value":"Inferred","color":"yellow"},{"value":"Noted, not counted","color":"gray"},{"value":"Needs check","color":"orange"}]');
select create_field('attendance', 'role', 'Role', 'TEXT');
select create_field('attendance', 'person_or_stand', 'Person or stand', 'TEXT');
select create_field('attendance', 'name_at_the_event', 'Name at the event', 'TEXT');
select create_field('attendance', 'dock_or_drone_note', 'Dock or drone note', 'RICH_TEXT');
select create_field('attendance', 'found_in', 'Found in', 'TEXT', '[]', null, 'The list, Sheet or sweep this row came from.');
select create_field('attendance', 'source_link', 'Source link', 'LINK');
select create_field('attendance', 'recorded_by', 'Recorded by', 'TEXT', '[]', null, 'For our own finding with no source: who found it.');
select create_field('attendance', 'note', 'Note', 'RICH_TEXT');

-- Dock users
select create_field('dock_user', 'org', 'Organisation', 'RELATION', '[]', 'org');
select create_field('dock_user', 'dji_dock', 'DJI dock', 'SELECT', '[{"value":"Yes","color":"green"},{"value":"No","color":"gray"}]');
select create_field('dock_user', 'dock_brand', 'Dock brand', 'TEXT');
select create_field('dock_user', 'dock_source', 'Dock source', 'TEXT');
select create_field('dock_user', 'dock_note', 'Dock note', 'RICH_TEXT');
select create_field('dock_user', 'evidence', 'Evidence', 'RICH_TEXT');
select create_field('dock_user', 'recorded_by', 'Recorded by', 'TEXT', '[]', null, 'For our own finding with no source: who found it.');
select create_field('dock_user', 'account_name', 'Account name', 'TEXT');

-- Evidence rule: an attendance or dock row needs where it came from, or (our own finding) who recorded it and a note.
alter table data.attendance add constraint attendance_needs_evidence check (
  deleted_at is not null
  or coalesce(found_in, '') <> '' or coalesce(source_link, '') <> ''
  or (coalesce(recorded_by, '') <> '' and coalesce(note, '') <> ''));
alter table data.dock_user add constraint dock_user_needs_evidence check (
  deleted_at is not null
  or coalesce(evidence, '') <> '' or coalesce(dock_source, '') <> ''
  or (coalesce(recorded_by, '') <> '' and coalesce(dock_note, '') <> ''));

create unique index org_name_unique on data.org (lower(name)) where deleted_at is null;
create unique index event_name_unique on data.event (lower(name)) where deleted_at is null;

select create_view('event', 'Priority list', 'table',
  '{"fields":[{"name":"name","width":280},{"name":"decision"},{"name":"dates_2027","width":120},{"name":"place"},{"name":"region","width":140},{"name":"owner"},{"name":"notes","width":280}],
    "filters":[{"field":"priority","operator":"eq","value":"true"}]}');
