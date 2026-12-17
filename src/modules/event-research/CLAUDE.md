# Module: event-research

**Purpose:** the Event research section (`/event-research`): the 2027 events work (which events Secura attends) on **its own database**, as one editable table per list and a record page with an activity tab. Proposed as owner decision 36 (17 Dec 2026, not signed off yet).

**The database is not the app's.** It is the Supabase project `secura-events-work` (`events-work-2026-12-17/db/`: migrations, tests, loader, README). It follows Twenty CRM's model: `meta` (objects, fields, saved views), `data` (one real table per object), `activity` (trigger-written log, suggestions, batches). **This module owns no table in the app's database and reads none.**

**Rules**
- Only this module imports `server/client.ts` (the events database client). No other module reads the events database; this module reads nothing from the app's database.
- Env: `EVENTS_DB_URL` and `EVENTS_DB_KEY` in `src/shared/events-db-env.ts`, both optional. Unset = the sidebar item is hidden (`needs: "eventsDb"` in `nav-v7.ts`) and the pages say the database is not set up.
- The app's sign-in is the gate: every panel and action calls `requireUser()` first. The events project's service key is server-only.
- **Every write goes through a function of the events database** (`update_record`, `create_record`, `create_field`, `delete_record`, `accept_suggestion`…), with source `MANUAL` and the signed-in person's email as the actor. The database logs each change; the screen never writes activity itself.
- **The last write wins** (as in Twenty). No field is locked; the activity tab shows who changed what and how.
- Screens are **driven by the data model** (`describe()`): a new object, field or saved view shows without new code. Never hard-code an object's fields in the UI.
- Results of the database's functions are parsed with Zod (`server/types.ts`); there are no generated types for this project yet.
- Screen words: field type names are Twenty's (`FIELD_TYPE_WORDS`); field labels come from Kanchi's Sheets; "AI suggestion", Accept, Dismiss, Activity, Details, Related records are the app's existing words.

**Layout**
- `rules/fields.ts` (+ test): field types, source words, `displayValue`, `parseInput`, `fieldNameFromLabel`.
- `server/client.ts`, `server/types.ts`, `server/queries.ts` (`describeEventsDb`, `listRecords`, `getRecordPage`), `server/actions.ts`, `server/panels.tsx` (`EventResearchListPanel`, `EventResearchRecordPanel`).
- `ui/editable-cell.tsx` (click to edit; one editor per field type; open AI suggestion with Accept / Dismiss), `ui/controls.tsx` (Add field, New record, Delete), `ui/event-research.module.css`.
- Routes: `src/app/(app)/event-research/page.tsx` (`?object=&view=&q=&sort=&dir=&page=&rel=<field>:<id>`), `[object]/[id]/page.tsx`.

**Not built yet:** creating and editing saved views from the screen (they are rows in `meta.view*`; `create_view` / `update_view` exist), board and calendar views, filters in the URL beyond search and `rel`, editing a select field's options, restoring a deleted record from the screen.

**Verify:** `npx vitest run src/modules/event-research`; database: `events-work-2026-12-17/db/psql.sh -q -f events-work-2026-12-17/db/tests/core.sql` and `db/load/parity.py`; pages: `SMOKE_ONLY=/event-research npm run smoke:render` (the paths are added only when the env keys are set).
