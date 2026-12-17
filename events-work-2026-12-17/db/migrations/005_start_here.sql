-- A signpost in the public schema (17 Dec 2026). Tools that list tables look at "public" first; the data lives in
-- the schemas data, meta and activity, so an agent connecting for the first time saw an empty database.
create table if not exists public.start_here (
  step int primary key,
  what text not null,
  run_this text
);
alter table public.start_here enable row level security;
revoke all on public.start_here from anon, authenticated;
grant select on public.start_here to service_role;
comment on table public.start_here is
  'READ THIS FIRST. The data is not in the public schema. Run: select describe();  The records are in schema "data" (data.event, data.org, data.attendance, data.dock_user, ...), the data model in "meta", the change log in "activity".';
truncate public.start_here;
insert into public.start_here (step, what, run_this) values
 (1, 'This database holds the Secura 2027 events work. The data is NOT in the public schema: it is in the schemas data (records), meta (objects, fields, saved views) and activity (change log, suggestions, batches).', null),
 (2, 'See every list (object), its fields and its saved views, with record counts.', 'select describe();'),
 (3, 'List tables in the right schemas (in a table-listing tool, pass these schemas instead of public).', 'select table_schema, table_name from information_schema.tables where table_schema in (''data'', ''meta'', ''activity'') order by 1, 2;'),
 (4, 'Read records: plain SQL on data.*, or the helper that also returns relation names and open suggestions.', 'select name, dates_2027, place, priority, decision from data.event order by start_date nulls last;  -- or: select list_records(''event'');'),
 (5, 'One record with its activity (who changed what) and suggestions.', 'select get_record(''event'', ''<id>'');'),
 (6, 'Before you write with plain SQL, say who you are in the SAME statement batch, so the activity log names you. Sources: MANUAL, AI_ON_COMMAND (a person told you to), AGENT (your own initiative), RADAR, SYNC, IMPORT.', 'select set_actor(''AI_ON_COMMAND'', ''Kanchi''); update data.event set owner = ''Kanchi'' where name = ''GSX'';'),
 (7, 'Bulk writes for a sweep: start a batch, then upsert rows. A batch can be undone in one call.', 'select start_batch(''IDS 2027 exhibitors'', ''AGENT'', ''Kanchi (Claude)'');  select upsert_records(''attendance'', ''[{...}]''::jsonb, ''AGENT'', ''Kanchi (Claude)'', ''<batch id>'');  select undo_batch(''<batch id>'', ''Kanchi'');'),
 (8, 'Add a field (a real column, at once) or propose a verdict for a person to accept or dismiss.', 'select create_field(''event'', ''booth_size'', ''Booth size'', ''TEXT'');  select suggest(''event'', ''<id>'', ''decision'', ''"Secura"'', ''why'', ''AGENT'', ''Kanchi (Claude)'');'),
 (9, 'Rules: the last write wins and every change is logged; records are never hard-deleted (use delete_record); an attendance or dock_user row needs where it came from (found_in / source_link / evidence) or recorded_by plus a note; decision is one of Secura, Local partner, Tech partner, Skip, No-go; never write data files, write rows.', null);
