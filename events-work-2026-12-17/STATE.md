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
- 17 Dec (user): a country unit's dock does **not** make its group a dock user at events (Cargill Security Chile, Siemens Belgium, Securitas Belgium stay unlinked from Cargill, Siemens, Securitas).
- 17 Dec (Kanchi, PR #18, merged by the user): **Level** replaces Decision words: L1, L2, L3, Skip (Secura → L1; Local partner and Tech partner → L2; No-go kept, shows as Skip). **Priority and Level are independent**: Not priority no longer saves Skip (replaces the earlier rule). Migration `db/migrations/008_levels.sql`, applied after the deploy.
- 17 Dec (user): Event › Industry (Security / Both / Drone) set by hand wins on the Security vs drone view; empty = worked out from attendees. Drag and drop or the Move to menu.
- 17 Dec (user, earlier, replaced by the line above it): one Decision field with the words Secura, Local partner, Tech partner, Skip; Not priority meant Skip.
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
- **Lists today:** Events 147 · Organisations 1,080 · Attendance 2,000 · Dock users 251 (167 DJI) · Key signals 258 · Team notes 1 · Event sources 45 · Decks 0.
- **Loaded and checked** against the master Sheet at load time (`db/load/parity.py`). **The database has moved on since** (see "Added after the load"), so parity with the 16 Dec Sheet no longer holds, on purpose.
- **Decision words** (user, 17 Dec): Secura, Local partner, Tech partner, Skip, No-go (renamed from Go / Attend with tech partner / Refer to local partner). 
- **Priority:** the 20 events the AI suggests as Secura are Priority with "How we go" not decided. The other 127 are Not priority: 116 Skip, and Kanchi's 11 calls keep her decision (5 Local partner, 6 No-go). The 136 AI verdicts stay open suggestions.
- **The last write wins** (user, 17 Dec): no value is locked; every change is logged with who and how.
- **In the app** (`/event-research`, shown only when `EVENTS_DB_URL` / `EVENTS_DB_KEY` are set): **Priority events**, **Calendar: all events**, **Table**, and the **event page** (Key signals, editions, Accounts, Industry, Costs, Floor plan and decks, Team notes, About the event).
- **For an agent connecting by MCP:** the `public` schema holds only the table `start_here` (9 steps) and the functions. The records are in schema `data`. Start with `select * from start_here order by step;` then `select describe();`.
- Keys: database password in `db/.env.events-db` (not in git).

### Added after the load (17 Dec 2026)
- `db/load/fill_event_views.py`: Start date / End date (137 of 147), Country (146), Exhibitor list (43), Known partner (10 organisations), 45 event sources, the starting priority list.
- `db/load/draft_key_signals.py`: 258 draft key signals written from the data (dock users seen, accounts confirmed for 2027, DJI and known partners confirmed, still to check). One AGENT batch, undoable.
- `db/load/update_2026-12-17.sql`, Kanchi's update as summarised to us: Peel Regional Police and Calgary Police Service as DJI dock users (IACP 2024); Hamilton Police Service DJI confirmed by Kanchi; Versaterm (DroneSense) at Commercial UAV Expo (year not passed on, marked Needs check); a team note on IACP 2027 (no Canadian police service on the list; Canadian Police Knowledge Network noted only).
- Same file, seven verified DJI dock accounts named by the user: Cargill Security Chile, Queensland Transport & Main Roads, Port of Martinique, Linear Tech Mexico, Securitas Belgium, Siemens Belgium, Sirisoft Thailand (in Dock users, recorded by the user, no public source yet, not linked to an organisation at events).

### Sync from the main app (17 Dec 2026)
- `db/sync/app_events.mts` (dry run by default, `--apply` to write; one SYNC batch, undoable): 118 events linked to an app event series (`db/sync/event-series-map.json` = 15 reviewed name differences; 29 events have no app series), 102 organisations linked by Account, 566 organisations added from the app, 1,141 attendance rows added (Found in = Secura Marketing Intelligence, source = the app's edition page).
- Checked: no existing value changed (activity log: only the new fields Event series and Account were filled on existing records; existing attendance rows identical). Parity with the 16 Dec Sheet now differs on purpose (more rows).
- Watch: Almedalen Week got 195 rows, mostly Swedish municipalities (Government). Undo the batch or delete rows if that is noise.

## Open for the events database

0. **Missing from Kanchi's update:** the CBC article link (Peel, Calgary) and the three Floor plan links (IACP, Security Canada Central, Emergency Tech Show). Not passed on; needed from her Sheet.
1. **Owner sign-off** for the second database and the sidebar item (proposed owner decision 36; not yet in the root CLAUDE.md). Not deployed: the server needs the two env keys.
2. **Kanchi's side, 15-minute test:** connect her claude.ai project to the database (Supabase connector), run `describe()`, a 3-row `upsert_records`, then `undo_batch`.
3. Creating and editing saved views from the screen is not built yet.
4. Sheet sync (her Sheets ↔ database) is not built. Until it is, a change made in a Sheet is not in the database, and the reverse.
5. Not built yet: per-person database roles for agents (everything uses the project's main keys), nightly backup, merge of two records.
6. The repo's production build stops at its type check on `scripts/research/load-flytforce-in-market.mts` (other work, uncommitted). The Event research code itself compiles and passes its checks.

## Next step

1. Done 17 Dec: explainer of Kanchi's handoff, artifact "Kanchi's events handoff" https://claude.ai/artifact/34rJXKNFuaPz4rqgGcvYrj (source `explainers/kanchi-handoff.html`).
2. Done 17 Dec: the events database and the first table view (Event research).
3. Done 17 Dec: the main page (Priority events, Calendar) and the event page from the user's designs; Kanchi's update and seven dock accounts added.
4. Next: the user reviews the views; then Kanchi's connector test and the owner sign-off.
