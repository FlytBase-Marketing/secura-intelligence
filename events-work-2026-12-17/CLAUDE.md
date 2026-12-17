# Events Work (from 17 Dec 2026): rules for Claude

The Secura 2027 events work, taken over from Kanchi's claude.ai project on 17 Dec 2026. Start a session with `cd events-work-2026-12-17 && claude`.

**The data lives in the events database** (Supabase project `secura-events-work`, since 17 Dec 2026): read `db/README.md`. The JSON files under `event-views/` are the handed-over inputs it was loaded from, kept as history. Kanchi's claude.ai project stays her workspace and can connect to the same database; her workflow must not be hindered.

## What we are doing

FlytBase's Secura line sells drone-dock autonomy (drone-in-a-box and DFR) to police, fire, public safety, critical infrastructure, enterprise security and security service companies. There are about 150 security and drone events in 2027. Kanchi, Nitin (CEO) and Vaishali will pick about 5 to 10 for Secura and send partners to others. The aim: put the budget where the most leads show up. **A lead is a verified dock user, above all a DJI dock user.**

The work has three parts:
1. **Master data:** which orgs attended, spoke at or exhibited at each event, in which edition year.
2. **Verdicts:** one reasoned verdict per event, with no scoring.
3. **Views:** these organise the data so the three people decide. The views never decide for them.

## Read order (every session)

1. `STATE.md`: where we are, the numbers, open items, the next step. **When lost, read only this.**
2. `memory/MEMORY.md`, then only the topic note you need (`memory/master-data.md` first for data work).
3. `INDEX.md`: only to find which file is current.

Never read `archive/` (superseded, abandoned, backups) or `private/` (contacts) unless the user asks.

## Database first (since 17 Dec 2026)

- **Call `select describe();` first** (`db/psql.sh -Atc "select describe()"`). It lists every object, field and saved view. Never guess a table or column.
- **Write rows, never new data files.** Use `upsert_records` / `update_record` / `create_record` inside a batch (`start_batch`), with a source and your actor name:
  - `AI_ON_COMMAND` + the person's name when the person told you to make that change
  - `AGENT` when you act on your own, `RADAR` for radar finds, `IMPORT` for loads
- **The last write wins.** Nothing is locked. Every change is logged in the record's activity with who made it and how, so always pass the right source and name.
- A verdict or priority you propose goes in with `suggest()`, so a person can Accept or Dismiss it. Set `decision` or `priority` directly only when the person told you to.
- A new field is `create_field(...)`: a real column, at once. Give it a description. Fields are retired, never dropped.
- Attendance and Dock user rows need where they came from (Found in / Source link / Evidence), or for our own finding Recorded by + a note. The database refuses a row with neither.
- A bad batch is undone with `undo_batch(<id>, '<your name>')`.
- People see and edit the same data in the app under **Event research** (`/event-research`, module `src/modules/event-research`).

## How work flows (files: the handed-over inputs)

- **New files** (from Kanchi, a download, a research sweep) land in `inbox/` first. A file is not used until it has a row in `INDEX.md` with a status (CURRENT, INPUT → master, SUPERSEDED…) and has been moved to its place.
- **Data changes** go into the input files: `event-views/org-facts.json`, `extra/<name>.json` with its `-checks.md`, `gaps/`, `exhibitors/`, `org-revenue.json` and `event-facts.json`. Then run `./pipeline.sh`, which runs clean → build_master → verify → export_sheet. **verify must show 0 fails**, or att.json is not replaced.
- `event-views/dockmap.py` rewrites `events.json` and `sweep/dock-map.json`. Run it only when a dock list changes. Git is the backup, so no more `events.before-*` copies.
- `events.json` is the OLD model and only one input to the master. Never treat it as complete. The master is `event-views/master/sheet-exports/att.json`, and the Sheet is built from `master/master.xlsx`.
- Dock lists can be re-read from this repo's own app (Secura Intelligence: the `secura` MCP tools, or the DB) instead of Chrome.
- **Decisions:** add each one, dated, to the `memory/` note it belongs to and to the "Recent decisions" list in `STATE.md`. A decision never lives only in chat.
- **End of session (`/wrap`):** rewrite `STATE.md`, update the touched memory notes and `INDEX.md`, then commit on branch `events-work`.

## Kanchi's standing rules (never break)

Data
- **Never modify Kanchi's Sheet** "Events Jan–Mar 2027: accounts and competitors" (RwaNDiu3KF5JF9cs7iyn7B). It covers all of 2027. Read only.
- One master Sheet for all event data (QjekNvgdd9JMt6bY8pFm7A). Its **Corrections tab is Kanchi's and is never deleted**. Kanchi edits the master and priority (Mg2eGsYRDD8BK2weEHGoFr) Sheets directly, so check versionsWithChanges before overwriting.
- The data holds facts only: org, type, event, year, role, source and dock brand. Display rules live in `event-views/dashboard-rules.json`. Never hard-code an org fact as a rule.
- **Never guess an edition year.** 2027 counts only when a 2027 source says so.
- Map dock users to **existing events only**. Never add events while doing that.
- One name per org. Merges go in `org-facts.json` `same_as`; pairs that differ go in `not_same`.
- Org types are Kanchi's calls, stored in `org-facts.json`. There is no "Other" type.
- Revenue figures are never estimated by us. Use `org-revenue.json` with its source and status.
- Removed events (`removed-events.json`) stay out of the master.

Priority (no scoring)
- **No scoring.** Kanchi rejected it on 16 Dec.
- Leads first: a verified DJI dock user is the strongest. FlytBase customers count (still open with Kanchi). Grey docks come second.
- Then ICP without a dock: security companies over USD 500m, enterprise security leaders, police and public safety, and governments that could plausibly run docks. As a feel, about 5 ICP ≈ 1 dock user.
- Signals confirm and never decide. Drone competitors present are a plus. The champions are Taryn Evans, Simon Bachelor and Christiaan De Ridder.
- Five verdicts: Go, Attend with tech partner, Refer to local partner, Skip, No-go.
- **Green** = any org with evidence of running a DJI dock, from any source. Another brand or no named brand = grey "DJI not confirmed".

Dashboards
- **Data first; dashboards are rebuilt once, when Kanchi asks.** Don't republish either dashboard after each data change.
- The views organise data so humans decide. They never tell anyone where to go.
- No keynote or speaking advice, ever. Champions speaking is still a signal.
- Keep a clear split between 2027 (confirmed for the 2027 edition) and past editions.
- Secura branding: see `memory/events-dashboard-rules.md`.

## Rules from the repo's root CLAUDE.md that apply here

- **No invented labels.** Every label, tab, column or button name comes from a named convention or from Kanchi's own words.
- No contacts (names plus emails or phones from the inbound CSV) in any output, Sheet or artifact.
- Plain, short writing. Work in small, finished steps, and keep replies short.
- Commit only on `events-work`, and only this folder. Never stage app files.

The app's schema, phase, RPC and module rules do **not** apply to this folder, because nothing here writes to the app's database.
