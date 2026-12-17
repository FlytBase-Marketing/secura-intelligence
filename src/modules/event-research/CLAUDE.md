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

**Four views of the same data (user's designs, 17 Dec 2026)**
- `/event-research` = `EventResearchHome` (owner, 17 Dec 2026): four views. **List view** (default; a **Priority / All events** toggle right of the search, `?show=all`; Priority = soonest first, All events = by month), **Venn diagram** (`?tab=venn`: security vs drone, `industrySplit`; each card has the Priority and Level switches; skips sink to the bottom of each column under a "Skip" divider, `skipsLast`) and **Master sheet** (`?tab=table` or any `?object=`: the generic editable table). **Year by geography** (`?tab=geo`, spec `events-work-2026-12-17/event-views/year-by-geography/LOGIC.md`: regions › countries × Jan–Dec + No date in its own viewport, month and region headers pinned, region bar jumps inside the viewport, dock-user pills filter (OR) with Priority only (AND), pills cut at 3 lines then +N (`fitPills`), a card opens its event page (the breadcrumb and `ScrollMemory` bring you back, filters kept in the address: `?pri=1`, `?dk=a|b`); its pen opens the Priority / Level editor bar; "Refer to" = Regional partner orgs by country; `rules/geography.ts` tested). Old addresses `?tab=calendar` and `?tab=security-drone` still open the matching view. No count line or legend above the table: each pill says what it is on hover (`Chip.hint`: Known partner, Verified dock user, Competitor, else the organisation's type).
- **Breadcrumbs** (`rules/trail.ts`, tested; `ui/trail.tsx`): a view starts the trail, every page opened from it is added, opening one already on it cuts back to it (sessionStorage, per tab). `ScrollMemory` remembers the window and the table box scroll per view address, so the crumb back to a view lands on the row you left, not the top. A new view: wrap it in `ScrollMemory id={its address}` and show `TrailCrumbs kind="view"`; a new page: `TrailCrumbs kind="page"`.
- `/event-research/event/<id>` = `EventResearchEventPanel`: the event page (Key signals, 2027 edition / Past editions, Accounts, Industry, figures, Costs, Floor plan and decks, Team notes, About the event). `?fields=1`, and every other object, shows the generic record page with all fields and the activity.
- **Priority and level** (`rules/groups.ts`, tested; the user's rule, 17 Dec 2026): Priority / Not priority and the level (Event › Decision: L1, L2, L3, Skip) are set apart; changing one never changes the other. With no level saved, an event that is not a priority shows Skip. Migration `events-work-2026-12-17/db/migrations/008_levels.sql` moved Secura → L1, Local partner and Tech partner → L2, and added L3; No-go stays in the data and shows as Skip.
- **Chip columns** (`buildColumns`): Accounts in 2027, Security tech, Partners going, Drone industry, Past editions, worked out from Attendance and the organisation's Type, DJI dock and Known partner. The grouping of types lives in code, not in the data (Kanchi's rule).
- **Security vs drone** (`industrySide`, `industrySplit`, Kanchi's Venn rule): security side = account types + security tech + Kanchi's named list; drone side = DJI and dealers, drone competitors, drone tech, counter-drone; regional partners and integrators on neither. Distinct organisations across every edition, worked out live. **Event › Industry** (Security / Both / Drone, set by a person) wins over the attendees (`placeEvent`); empty = worked out. On the view: drag an event to another column, or use its ⋯ Move to menu (the non-drag alternative), to set it; "Work it out from attendees" clears it. A hand-set event shows "Set by hand", and when the attendees point elsewhere, what they say.
- **Sticky header** (List view): the dark header row sticks under the 64px top bar and the page scrolls (`overflow-x: clip`); below 1400px wide the table is its own full-height scroll box.
- "In N days" uses the event's Start date and India's day (`rules/dates.ts`).
- Decks go to the events project's private bucket `event-decks` (≤ 15 MB; the app's server-action limit is 16 MB) and are opened with 1-hour signed links.

**Layout**
- `rules/fields.ts` (+ test): field types, source words, `displayValue`, `parseInput`, `fieldNameFromLabel`. `rules/groups.ts`, `rules/dates.ts`, `rules/costs.ts` (+ tests): the main page and event page rules.
- `server/client.ts`, `server/types.ts`, `server/queries.ts` (`describeEventsDb`, `listRecords`, `getRecordPage`), `server/actions.ts`, `server/panels.tsx` (`EventResearchListPanel`, `EventResearchRecordPanel`), `server/overview-queries.ts`, `server/event-panels.tsx` (`EventResearchHome`, `EventResearchEventPanel`).
- `ui/editable-cell.tsx` (click to edit; one editor per field type; open AI suggestion with Accept / Dismiss), `ui/controls.tsx` (Add field, New record, Delete), `ui/event-research.module.css`, `ui/priority-controls.tsx` (Priority switch, Level switch), `ui/trail.tsx` (breadcrumbs, scroll memory), `ui/event-page-forms.tsx` (notes, signals, sources, decks), `ui/event-views.module.css`, `ui/industry-board.tsx` (the Security vs drone columns: drag and drop, Move to menu).
- Routes: `src/app/(app)/event-research/page.tsx` (`?object=&view=&q=&sort=&dir=&page=&rel=<field>:<id>`), `[object]/[id]/page.tsx`.

**Not built yet:** creating and editing saved views from the screen (they are rows in `meta.view*`; `create_view` / `update_view` exist), board and calendar views, filters in the URL beyond search and `rel`, editing a select field's options, restoring a deleted record from the screen.

**Verify:** `npx vitest run src/modules/event-research`; database: `events-work-2026-12-17/db/psql.sh -q -f events-work-2026-12-17/db/tests/core.sql` and `db/load/parity.py`; pages: `SMOKE_ONLY=/event-research npm run smoke:render` (the paths are added only when the env keys are set).

## 2027 exhibitor and speaker lists
`exhibitors_2027` / `speakers_2027` (Select: Not published yet / Published, not read yet / Published and read; migration
`events-work-2026-12-17/db/migrations/009_list_status.sql`) say whether each 2027 list is out, checked on the event's own
site. Empty shows as "Not checked yet". The event page shows these, not `still_to_research` (the research sheet's note on
what our research had not covered, still in the Master sheet). Never fill "Not published yet" without checking the site.
