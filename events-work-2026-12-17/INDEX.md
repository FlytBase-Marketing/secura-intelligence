# Secura Events: index of files and artifacts

Last updated 17 Dec 2026. The handoff is in [HANDOFF.md](HANDOFF.md).

This index is built from project memory, the thread histories and the file listing. Timestamps are UTC, from 15 and 16 Dec 2026. Where it says "unverified", the status was not confirmed, so check before relying on it.

## 0. This folder since 17 Dec 2026 (read this first)

All work now happens in `events-work-2026-12-17/` in the secura-intelligence repo (branch `events-work`). Paths in the sections below are relative to `event-views/` unless they start with another folder.

| Where | What |
|---|---|
| `STATE.md` | Where we are now. Read it first. |
| `CLAUDE.md` | Rules for Claude in this folder |
| `memory/` | The 12 topic notes (live since 17 Dec). Index: `memory/MEMORY.md` |
| `db/` | **The events database** (Supabase `secura-events-work`): `README.md` (how to use it), `migrations/`, `tests/`, `load/load.py` + `parity.py`. CURRENT: the data lives here since 17 Dec. |
| `pipeline.sh` | Rebuilds the master: clean → build_master → verify (0 fails) → export_sheet |
| `event-views/` | Current files only |
| `inbox/` | New files land here first. Give each a row in this INDEX before using it. |
| `archive/event-views/` | Everything marked SUPERSEDED, ABANDONED, BACKUP or SCRIPT (one-off) below, moved on 17 Dec after checking that no live script reads it: the `events.before-*` backups, `verdicts/`, `priority/` v1 (priority.py, priority-draft.json, export_priority.py, priority-rules.json, event-agenda.json), build.py, research.py, lis.py, ets.py, seg.py, patch3-5.py, deep.py, exmerge.py, new-dash/, ui/, index.html, design-canvas/, the two early dock CSVs, and the duplicate Leaders in Security PDF. Don't read it unless asked. |
| `private/` | The inbound-leads CSV with contacts (gitignored). Use `event-views/sweep/inbound-dock-status.json` instead. |
| `uploads/hearth/` | Kanchi's other uploads, renamed with a short description and file extension |
| `explainers/kanchi-handoff.html` | Source of the artifact "Kanchi's events handoff" (https://claude.ai/artifact/34rJXKNFuaPz4rqgGcvYrj): goal, timeline, what is done, Go events, rules, open items. CURRENT (17 Dec). |

The live scripts now find their files relative to their own location (they used `/mnt/project-files/event-views/` on claude.ai). Their scratch outputs go to `master/audit-out/`, `ui-canvas/out/` and `priority/v2/out/`.

## Status labels

| Label | Meaning |
|---|---|
| **CURRENT** | This is the file to use. |
| **INPUT → master** | Its data is merged into the master (att.json, master.xlsx and the master Sheet) by `master/build_master.py`. Keep it, because the master is rebuilt from it. |
| **NOT in events.json** | Its data is in the master but not in the old events.json or the old dashboard. |
| **SUPERSEDED by X** | A newer file or artifact replaces it. Keep it only for history. |
| **BACKUP** | A snapshot taken before a change. |
| **ABANDONED** | Kanchi rejected this approach. Do not use it. |
| **SCRIPT (one-off)** | Already run. Kept for history only. |
| **UNVERIFIED** | The status is unclear. |

## 1. The big picture: which source wins

1. The master Sheet and `event-views/master/sheet-exports/att.json` are the complete data. Everything below feeds them.
2. `event-views/priority/v2/verdicts.json` and the priority Sheet's "Event verdicts" tab hold the current verdicts.
3. The design canvas holds the current views and mockups.
4. `event-views/events.json` and the original dashboard are the OLD model. They are a partial subset, and they are stale.

## 2. Artifacts (claude.ai)

| Artifact | Link | What it is | Status |
|---|---|---|---|
| Events Jan–Mar 2027: accounts and competitors | https://claude.ai/artifact/RwaNDiu3KF5JF9cs7iyn7B | Kanchi's own list. Tabs: 2027 events, Matches, Competitors, Partners, How to read this. Covers all of 2027. `artifact.c9fa0dc9-….link` in project files points to it. | **CURRENT, DO NOT MODIFY.** INPUT → master (Matches, Competitors and Partners are exported read-only). |
| Secura events 2027: master data | https://claude.ai/artifact/QjekNvgdd9JMt6bY8pFm7A | The one master Sheet. Tabs: Read me, Attendance, Orgs, Events, Dock users, Data issues, Corrections. | **CURRENT**, rev 249 on 16 Dec at about 18:00Z. The Corrections tab is Kanchi's. |
| Secura events 2027: priority draft | https://claude.ai/artifact/Mg2eGsYRDD8BK2weEHGoFr | Tabs: Event verdicts, How we decided, Government dock fit, Big security companies. | **CURRENT**, rev 15. The earlier scored tabs were deleted at Kanchi's request. Kanchi edits it directly. |
| Event drawer redesign (design canvas) | https://claude.ai/artifact/P4xwhuHWV1h6HPtGAUcnv7 | Page "New dashboard": Brand, 1 Main list, 2 IACP, 3 Event page v2 (IACP), 4 ETS, 5 Nordic Security Summit, 6 Views. Page "Drawer redesign (earlier)": A Drawer, B Event page, C Top 10 compare. | **CURRENT** for views and mockups (live 1797480679-410f). Board 3 supersedes board 2 as the event page design. Boards 4 and 5 are built from master data. The A/B/C boards are earlier explorations built on events.json. |
| Secura events 2027: where to show up | https://claude.ai/artifact/GFbs8NsFxQCrwVfMVJrMrr | The original interactive dashboard: index.html plus events.json, with the old scoring formula. | **STALE** (live 1797424661-00a5). It lacks the gaps, extra, Canada, ETS floor plan and other later data. Waiting for the one-time rebuild. |
| Event research: go or no-go for every 2027 event | https://claude.ai/artifact/9JA1Nu639AiZsGuftTPpw8 | First-pass research and verdicts per event (Go, Maybe, Partner only, Send local partner, No-go), with reasons, sources and local partners. | Verdicts **SUPERSEDED** by the priority Sheet's Event verdicts. Its research notes, reasons and sources are still useful. Unverified whether all of them reached the master. |
| Events Jan–Mar 2027: wider net of key orgs | https://claude.ai/artifact/8uzsWmmc3od1vyKstnyNzJ | Wider-net finds. Tabs include Top 20: summary, Top 20: buyers found, Exhibitors: tagged, Exhibitor lists: status, and batch 1 rows 70–156. | **INPUT → master** (via the top20 and wider-jan-mar-evidence exports and wn.tsv). Kanchi's review copy. |

## 3. Core current files (`event-views/`)

| File | What it is | Status |
|---|---|---|
| `master/sheet-exports/att.json` | The merged master rows | **CURRENT** (16 Dec 17:54) |
| `master/master.xlsx` | Export imported into the master Sheet | **CURRENT** (17:54) |
| `master/build_master.py` | Merges all sources into att.json | **CURRENT** |
| `master/export_sheet.py` | Builds master.xlsx from att.json | **CURRENT** |
| `master/verify.py` | Checks every source row landed in att.json | **CURRENT** |
| `master/sheet-exports/matches.json` | Export of Kanchi's Matches tab | INPUT → master. Re-export it if her Sheet changes. |
| `master/sheet-exports/competitors.json` | Export of Kanchi's Competitors tab | INPUT → master. Re-export it if her Sheet changes. |
| `master/sheet-exports/top20.json` | Export of the wider-net Sheet's "Top 20: buyers found" | INPUT → master |
| `master/sheet-exports/wider-jan-mar-evidence.json` | Wider-net evidence | INPUT → master |
| `master/fixes-2026-12-16-years.json` | Log of edition-year fixes | CURRENT (log) |
| `master/audit.py` | Audit helper | UNVERIFIED whether still used |
| `master/check.py`, `master/data-checks.json` | Data-quality checks | Draft, pending Kanchi's go |
| `org-facts.json` | Org types, same_as merges, not_same, deletions, replaces | **CURRENT**. Read by build_master and clean.py. |
| `org-revenue.json` + `revenue/add.py` | Revenue for every Security company | **CURRENT**. Feeds the Orgs tab. |
| `event-facts.json` | Kanchi's event facts, e.g. SADEX last held 2025 | **CURRENT** |
| `removed-events.json` | 10 events dropped from the master (15, 40, 55, 63, 72, 112, 166, 102, 28, 100) | **CURRENT**. They are still present in events.json. |
| `dashboard-rules.json` | Display rules (green = DJI dock, drone name order, partner highlights, Venn split) | **CURRENT** |
| `priority/v2/verdicts.json` | Final per-event verdicts (147) | **CURRENT** |
| `priority/v2/how-we-decided.json` | Text for the "How we decided" tab | **CURRENT** |
| `priority/v2/export_verdicts.py` | Exports the priority Sheet | **CURRENT** |
| `priority/v2/BRIEF.md` | The logic given to the 4 verdict agents | **CURRENT** (reference) |
| `priority/v2/all-events.json`, `in-A..D.json` | Evidence packs per event | Working files for verdicts.json |
| `priority/v2/out-A..D.json` | The 4 agents' outputs | Merged into verdicts.json |
| `priority/gov-dock-fit.json` | Government dock fit (yes, maybe, no) | **CURRENT**. Behind the "Government dock fit" tab. |
| `priority/kanchi-event-calls.json` | Kanchi's explicit event calls | **CURRENT** input. Unverified whether v2 read it directly or via the brief. |
| `ui-canvas/views.py` + `views-tpl.html` | Builder for the canvas Views board | **CURRENT** |
| `ui-canvas/evpage.py` + `v2.html` | Builder for event pages (ETS, Nordic) from master data | **CURRENT** |

## 4. Inputs to the master: where each one has been merged

The master build reads every row below, as of rev 249. The "events.json" column says whether the same data is also in the old events.json and the old dashboard.

| Source | What it is | In master? | In events.json? |
|---|---|---|---|
| `sweep/partners-tab.json` | Export of Kanchi's Partners tab (353 rows) | Yes | Yes, partly (130 counted partner rows added on 16 Dec) |
| `deep/uk-events-a.json`, `uk-events-b.json`, `us-events.json`, `nordic-europe.json`, `me-italy.json` | Top-20 deep buyer sweep, by region | Yes, via the top20 export and leftover events.json rows | Yes (deep.py merged 280 wn rows) |
| `deep/followup.json`, `followup-input.json` | Follow-up dock checks | No. They are UNVERIFIED checks and were skipped on purpose. | No |
| `deep/known.json` | Orgs already known per event (an input to the sweep) | n/a (reference) | n/a |
| `deep/BRIEF.md`, `deep/EXH-BRIEF.md` | Briefs for the sweeps | n/a | n/a |
| `deep/exh-nordic.json`, `deep/exh-secshows.json` | Exhibitor sweep (Nordic and security shows) | Yes | UNVERIFIED (probably not) |
| `exhibitors/<id>.json` + `<id>-status.json`, `xpo_us.json` | Top-20 exhibitor and sponsor lists, one file per event. Status-only files mean no list was found. | Yes | Yes, at 13:11Z via exmerge.py (e.x and e.a partner). Files edited after that are unverified, e.g. 122.json at 13:28. |
| `wn.tsv` | Wider-net rows | Yes | Partly (batch 1 added to the page on 16 Dec); unverified in full |
| `sweep/b1.tsv` → `sweep/b1rows.json` | Wider-net batch 1, Apr–Dec Europe and Middle East (87 orgs) | Yes | Yes (added 16 Dec) |
| `gaps/<id>.json` + status, `gaps/add.py` | Orgs for the 39 events that had none (288 rows). `[]` means no public list. | Yes | **NOT in events.json** |
| `extra/asis-europe-2027.json` + checks.md | ASIS Europe 2027 speakers and sponsors (27 rows) | Yes | **NOT in events.json** |
| `extra/gsx-2027-exhibitors.json` + checks.md | GSX 2027 exhibitors with booths | Yes | **NOT in events.json** |
| `extra/security-canada.json` + checks.md | Security Canada research | Yes | Only a note (`events.before-seccanada-note.json` backup). Rows unverified. |
| `extra/canada-docks.json` + checks.md | The 8 Canadian agencies at events | Yes | Dock flags yes (dockmap); rows unverified |
| `extra/network-rail.json` + checks.md | Network Rail at events | Yes | Dock flags yes; rows unverified |
| `extra/unitree-bd.json` + checks.md | Unitree and Boston Dynamics rows | Yes | UNVERIFIED |
| `extra/spik-kanchi.json` | SPIK 2026 exhibitors from Kanchi | Yes | **NOT in events.json** |
| `extra/ets-2027-floorplan.json` + checks.md + .pdf | ETS 2027 floor plan (18 rows) | Yes (rev 249) | **NOT in events.json** |
| `sweep/dock-map.json` (from `dockmap.py`) | Every dock account with brand, DJI flag and evidence | Yes (dock flags at every event) | Yes (e.dk) |
| `sweep/si-docks-2026-12-16.json` | Secura Intelligence live "With a dock" list (101) | Via dock-map | Via dock-map |
| `sweep/account-segments.json` | Older SI export (1,271 accounts) | Via dock-map | Yes (e.ac via seg.py) |
| `sweep/inbound-dock-status.json` | Sanitised inbound "Has a dock" list (no contacts) | Via dock-map | Yes |
| `events.json` | Old model. Its leftover rows feed the master. | Yes (leftovers) | — |

**Summary of what is not merged into events.json:** gaps/, most of extra/ (ASIS, GSX, SPIK, ETS floor plan, Security Canada rows), deep/exh-*, the edition-year fixes, the org-facts deletions, merges and types, and revenue. So the master has more and cleaner data than events.json. Don't treat events.json as complete.

## 5. events.json and its backups (oldest to newest)

Every backup is SUPERSEDED by the next. The newest is `events.json` (16 Dec 17:30), which is itself superseded by the master for data use. Backups are named for the change that came after them.

| File | Time | Taken before |
|---|---|---|
| `events.before-b1.json` | 06:25 | Wider-net batch 1 |
| `verdicts/events.before-ess-merge.json` | 11:01 | Emergency Services Show merged into ETS |
| `events.before-deep.json` | 11:20 | Deep sweep rows (deep.py) |
| `verdicts/events.before-verdicts.json` (+ `index.before-verdicts.html`) | 12:18 | Verdicts in e.v and the verdict pill |
| `verdicts/events.before-exhibitors.json` | 12:56 | First exhibitor merge |
| `verdicts/events.before-dockmap.json` | 13:08 | Dock mapping |
| `verdicts/events.before-exhibitors2.json` | 13:11 | Second exhibitor merge |
| `verdicts/events.before-airbus.json` | 13:23 | Airbus moved to enterprise |
| `verdicts/events.before-si-docks.json` | 14:21 | SI live dock list |
| `verdicts/events.before-network-rail.json` | 15:18 | Network Rail |
| `verdicts/events.before-gmfrs.json` | 15:26 | Greater Manchester Fire and Rescue |
| `verdicts/events.before-uk-police-docks.json` | 15:31 | 32 UK police dock users |
| `verdicts/events.before-spain-moi.json` | 15:47 | Spanish Ministry of Interior |
| `verdicts/events.before-canada-docks.json` | 17:19 | Canadian agencies |
| `verdicts/events.before-seccanada-note.json` | 17:30 | Security Canada note |

Note: `network-rail` (15:18) is larger than later backups. This is probably because of a later cleanup, but it is unverified.

## 6. Superseded, abandoned and one-off files

| File(s) | Status |
|---|---|
| `priority/priority.py`, `priority-draft.json`, `export_priority.py`, `priority-rules.json`, `event-agenda.json` | **ABANDONED**. This is the scored priority draft. Kanchi rejected scoring on 16 Dec 17:34Z. Replaced by `priority/v2/`. |
| `verdicts/list.json`, `results.json`, `pushed.json`, `mk.py` | First-pass verdicts behind the research Sheet. **SUPERSEDED** by `priority/v2/verdicts.json`. They are still in events.json as e.v. |
| `dock-users-by-event.csv`, `dock-accounts-all.csv` (13:10) | Early dock exports. **SUPERSEDED** by the master Sheet's "Dock users" tab, which adds the UK police, Spain, Canada and others. |
| `build.py` (15 Dec) | Original Sheet export → events.json. SCRIPT (one-off). Paths point to /tmp. |
| `research.py`, `lis.py`, `ets.py`, `seg.py`, `patch3.py`, `patch4.py`, `patch5.py`, `deep.py`, `exmerge.py` | Earlier events.json patch scripts. SCRIPT (one-off). Their output is in events.json and flows to the master via leftovers. `dockmap.py` is still live, because it rebuilds dock-map.json. |
| `clean.py` | events.json → one row per org (feeds new-dash). Will need redoing at the one-time rebuild; it doesn't fold accents. |
| `new-dash/` (build.py, page.py, data.json, iacp.json, tpl.html, ptpl.html, List.dc.html, EventIACP.dc.html) | Builders and copies for canvas boards 1 and 2. These are built from events.json via clean.py, not from the master. **SUPERSEDED** as the data path by `ui-canvas/`. Don't know stpartner or dtpartner. |
| `ui/` (index.html, drawer-rows.json, patch_drawer.py, rows.py) | Drawer A port for the old dashboard. **SHELVED** by Kanchi. |
| `index.html` (root, 13:24) | The old dashboard page source (matches the live artifact, unverified). STALE with the old dashboard. |
| `design-canvas/` (A.tpl, B.tpl, Main/Page/Compare.dc.html, gen.py, genC.py, canvas.json) | Sources for the earlier boards A, B and C. Local copies lag the live canvas (local canvas.json lists only 3 boards). **SUPERSEDED** by the live canvas artifact. |
| `ui-canvas/v2.html` | Copy of board 3 (EventV2) used as the template | CURRENT template |

## 7. Uploads from Kanchi (`uploads/hearth/`, named by id)

| File | What it is | Notes |
|---|---|---|
| `1af11c3c-nitin-meeting-brief.md` (15 Dec) | message.md: the Nitin meeting transcript and the first brief | Source of the goal |
| `2b261105-view-idea.png` (15 Dec) | image.png: a view idea attached to "Visualize event prioritization data" | |
| `6db06d35-dock-vs-security-ask.md` (16 Dec 07:22) | message.md: the ask to tell dock and drone accounts apart from big security companies | |
| `private/41af17b2-inbound-leads-2026.csv` (16 Dec 09:03) | CSV: inbound leads Jun–Dec 2026 | **Contains contacts.** Use the sanitised `sweep/inbound-dock-status.json` instead. |
| `f3f6d59f-image.png` (16 Dec 12:45) | PNG image | UNVERIFIED which message it belongs to |
| `fe272d0b-leaders-in-security-2027.pdf` | PDF: Leaders in Security 2027 deck (Centurian Media) | Same file as `event-views/fe272d0b-FlytBase_-_Leaders_in_Security_2027.pdf`. Orgs merged via lis.py. |
| `e1f585f5-ets-2027-floorplan.pdf` | PDF: ETS 2027 floor plan | Same file as `event-views/extra/ets-2027-floorplan.pdf` |

## 8. Threads (all done by 16 Dec)

| Thread | What it did |
|---|---|
| Find important orgs at Jan–Mar 2027 events | Built the wider-net Sheet, the top-20 deep buyer sweep (`deep/`) and exhibitors for 11 events |
| Visualize event prioritization data | Built the original dashboard and events.json. Added the champions, partners, segments, inbound docks and drawer cleanup plan. |
| Build a fresh events dashboard | Started as the UI thread. It became the data owner: master Sheet, org types and names, revenue, dock users, priority v2 verdicts and dashboard-rules.json. |
| Research every event to GSX depth | Research Sheet verdicts, `verdicts/`, `gaps/`, dockmap, `exhibitors/` for 10 events, Network Rail and the Canada sweep |
| Design the events dashboard UI | Canvas boards 3 to 6 (event page v2, ETS, Nordic and Views) and the ETS floor plan rows |

## 9. Project root

| File | What it is |
|---|---|
| `HANDOFF.md` | Handoff for another agent |
| `INDEX.md` | This file |
| `memory/` | Copies of all 12 project memory notes (index: `memory/MEMORY.md`), exported 17 Dec. Since 17 Dec these are the working notes here; the data itself is in the events database (`db/`). |
| `exports/` | The zip of all these files |
| `artifact.c9fa0dc9-….link` | Link to Kanchi's list (do not modify it) |
