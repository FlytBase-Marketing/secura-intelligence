# Events database (`secura-events-work`)

A separate Supabase project (ref `kwjdkoojtbgloipjcteu`, Mumbai) for the 2027 events work. It is modelled on Twenty CRM's database. The app's own database is not involved.

## How it is built

| Schema | Holds |
|---|---|
| `meta` | What exists: `object`, `field`, saved views (`view`, `view_field`, `view_filter`, `view_sort`) |
| `data` | One real table per object (`event`, `org`, `attendance`, `dock_user`, …), one real column per field |
| `activity` | `activity` (every change to every record: who, how, before → after), `suggestion`, `batch` |

- **The last write wins**, as in Twenty. Every change is logged by triggers with its source (MANUAL, AI_ON_COMMAND, AGENT, RADAR, SYNC, IMPORT, SYSTEM, API) and the actor's name.
- **Records are never hard-deleted.** `delete_record` can be undone with `restore_record`.
- **Evidence rule:** an attendance or dock-user row needs where it came from (Found in / Source link / Evidence), or, for our own finding, Recorded by and a note.
- **Suggestions** exist only when someone adds one with `suggest()` (the AI verdicts are open suggestions on an event's Decision).

## Connecting with an MCP tool (Supabase connector)

A table list of the `public` schema shows one table, `start_here`: the records are in the schema `data`. Read `select * from start_here order by step;`, or ask the tool to list tables in the schemas `data`, `meta` and `activity`.

## Use it (agents: start here)

```sql
select describe();                                   -- every object, field and view
select list_records('event', null, '[{"field":"region","operator":"eq","value":"Europe"}]');
select get_record('event', '<id>');                  -- the record, its suggestions and its activity
select start_batch('IDS 2027 exhibitors', 'AGENT', 'Your name''s agent');   -- then pass the id to the writes below
select upsert_records('attendance', '[{...}, {...}]', 'AGENT', 'Your name''s agent', '<batch id>');
select update_record('event', '<id>', '{"priority": true}', 'AI_ON_COMMAND', 'Your name');
select create_field('event', 'booth_price', 'Booth price', 'TEXT');          -- a real column, straight away
select suggest('event', '<id>', 'decision', '"Go"', 'why', 'AGENT', 'Your name''s agent');
select undo_batch('<batch id>', 'Your name');
```

Plain SQL writes work too and are logged; call `select set_actor('AGENT', 'name')` first in the same transaction so the log names you.

## Files

- `migrations/001_core.sql` … `005_start_here.sql`: apply in order with `db/psql.sh -1 -f <file>`.
- `tests/core.sql`: behaviour tests, rolled back at the end (`db/psql.sh -q -f db/tests/core.sql`).
- `load/load.py`: the one-time load from `event-views/master/master.xlsx` and the v2 verdicts. `load/parity.py` checks the database against the Sheet.
- `.env.events-db` (not in git): the database password and project ref. `psql.sh` reads it.
