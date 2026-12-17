# STATE: where we are

Last updated: 17 Dec 2026 (folder set up, taken over from Kanchi's claude.ai project).

## Numbers (from `./pipeline.sh` on 17 Dec)

| What | Value | Source of truth |
|---|---|---|
| Master rows (org × event × edition year) | 1,997 | `event-views/master/sheet-exports/att.json` |
| Events | 147 (10 removed, see `removed-events.json`) | att.json / master.xlsx Events tab |
| Orgs | 1,078 in the Orgs tab (about 1,070 in Kanchi's notes) | master.xlsx Orgs tab |
| Dock-user rows | 352 | master.xlsx Dock users tab |
| verify.py | 0 fails | `./pipeline.sh` |
| Master Sheet | rev 249 (16 Dec ~18:00Z), matches att.json | https://claude.ai/artifact/QjekNvgdd9JMt6bY8pFm7A |
| Verdicts | Go 20, Attend with tech partner 14, Refer to local partner 49, Skip 24, No-go 40 (147) | `event-views/priority/v2/verdicts.json`; priority Sheet rev 15 https://claude.ai/artifact/Mg2eGsYRDD8BK2weEHGoFr |

## What is current

- **Data:** att.json and master.xlsx, built by `./pipeline.sh` from the inputs listed in INDEX.md §4.
- **Verdicts:** `priority/v2/verdicts.json` and the priority Sheet's "Event verdicts" tab, which Kanchi edits.
- **Views and mockups:** the design canvas https://claude.ai/artifact/P4xwhuHWV1h6HPtGAUcnv7: "6. Views", and event pages for IACP, ETS and Nordic.
- **Stale, don't use:** the original dashboard GFbs8NsFxQCrwVfMVJrMrr and `events.json` as a complete source.

## Open items

1. **Kanchi vets the 147 verdicts** in the priority Sheet.
2. **The Sheets can't be reached from this account.** The master, priority and design canvas artifacts are Kanchi's and not shared with you. To push data: Kanchi shares them with you, or she uploads `event-views/master/master.xlsx` herself (steps in `memory/master-data.md`).
3. Canadian agencies (RCMP, OPP, Toronto Police and others), Royal Thai Police and Sharjah Police: are they DJI? They stay grey until Kanchi confirms.
4. Do FlytBase customers count as leads? (The v2 brief counts them.)
5. Types chosen from the ETS 2027 floor plan await Kanchi: Zetron, Dataminr, RapidSOS, Reveal Media and Excelerate as Security tech, and Ordnance Survey as Government (`extra/ets-2027-floorplan-checks.md`).
6. One-time dashboard rebuild, waiting for Kanchi's go. It should handle stpartner and dtpartner, make clean.py fold accents, add a "Data as of" stamp and apply Corrections automatically.
7. Re-check later:
   - the BAPCO 2027 exhibitors (around Feb 2027)
   - SkySafe at GSX 2027
   - whether "DroneSense AI" is the same company as Versaterm DroneSense
   - IDS 2027 (16 of 59 exhibitors captured)
8. `master/check.py` and `data-checks.json` are a draft, pending Kanchi's go.

## Recent decisions (newest first; full text in `memory/`)

- 17 Dec (user): the data moves to its own database built like Twenty CRM; everything editable by hand, new fields and views at any time; the last write wins and every change is logged.
- 17 Dec (user): Kanchi's workflow must not be hindered: her claude.ai project stays her workspace (this replaces "the claude.ai project is frozen").
- 17 Dec (user): AI verdicts are suggestions a person accepts or dismisses; an event is on the priority list only when a person ticks Priority.
- 17 Dec (user): this folder holds the docs, scripts and database code. Git replaces the `events.before-*` backups.
- 16 Dec (Kanchi): no scoring; five verdicts. Priority v2 was written by reasoning over every event (`event-priority-logic.md`).
- 16 Dec (Kanchi): data first; dashboards rebuilt once, when she asks (`events-dashboard-rules.md`).
- 16 Dec (Kanchi): green = any evidence of a DJI dock from any source; other brands are grey (`dock-users-at-events.md`).
- 16 Dec (Kanchi): the data holds facts only; display rules go in dashboard-rules.json.
- 16 Dec (Kanchi): never guess an edition year (`master-data.md`).
- 16 Dec (Kanchi): no "Other" type; 87 orgs deleted, 20 typed (`org-types.md`).
- 16 Dec (Kanchi): drone competitors present = a plus signal.
- 16 Dec (Kanchi): no keynote or speaking advice.
- 16 Dec (Kanchi): one name per org, with same_as / not_same (`org-names.md`).

## The events database (new, 17 Dec 2026)

- Supabase project **`secura-events-work`** (`kwjdkoojtbgloipjcteu`, Mumbai, org "Flytbase Pro Plan"), separate from the app's database. Built on Twenty CRM's model: `meta` (objects, fields, saved views), `data` (one real table per object), `activity` (log, suggestions, batches). See `db/README.md`.
- **Loaded and checked** against the master Sheet (`db/load/parity.py`, all OK): 147 events, 1,078 organisations, 1,997 attendance rows, 242 dock users.
- **Decisions:** Kanchi's 11 own calls are set as her decisions. The other 136 v2 verdicts are **open AI suggestions** on Decision, to accept or dismiss. No event has Priority ticked yet.
- **The last write wins** (user, 17 Dec): no value is locked; every change is logged with who and how.
- **In the app:** sidebar **Event research** (`/event-research`), built and tested, shown only when `EVENTS_DB_URL` / `EVENTS_DB_KEY` are set (they are in `.env.local` on this laptop). One table per list with inline editing, "+ Add field", saved views (All …, Priority list), the record page with Activity.
- Keys: database password in `db/.env.events-db` (not in git).

## Open for the events database

1. **Owner sign-off** for the second database and the sidebar item (proposed owner decision 36; not yet in the root CLAUDE.md). Not deployed: the server needs the two env keys.
2. **Kanchi's side, 15-minute test:** connect her claude.ai project to the database (Supabase connector), run `describe()`, a 3-row `upsert_records`, then `undo_batch`.
3. **The user gives the views to build** (board by decision, calendar, etc.). Creating and editing saved views from the screen is not built yet.
4. Sheet sync (her Sheets ↔ database) is not built. Until it is, a change made in a Sheet is not in the database, and the reverse.
5. Not built yet: per-person database roles for agents (everything uses the project's main keys), nightly backup, merge of two records.
6. The repo's production build stops at its type check on `scripts/research/load-flytforce-in-market.mts` (other work, uncommitted). The Event research code itself compiles and passes its checks.

## Next step

1. Done 17 Dec: explainer of Kanchi's handoff, artifact "Kanchi's events handoff" https://claude.ai/artifact/34rJXKNFuaPz4rqgGcvYrj (source `explainers/kanchi-handoff.html`).
2. Done 17 Dec: the events database and the first table view (Event research).
3. Next: the user names the views to build; then Kanchi's connector test and the owner sign-off.
