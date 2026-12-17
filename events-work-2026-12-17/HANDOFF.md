# Secura Events: handoff

Written 17 Dec 2026 for Kanchi to give to another agent. It covers the goal, the decisions, the standing rules and where things stand. For every file and artifact, and for what supersedes what, see [INDEX.md](INDEX.md).

This was written from project memory (copied into `memory/`), the project chat, the thread histories and the file listing. It does not re-check the data itself. Anything marked "unverified" was not confirmed.

## 1. The goal

FlytBase's Secura line sells drone-dock autonomy (drone-in-a-box and drone as first responder) to police, fire, public safety, critical infrastructure, enterprise security and security service companies.

Kanchi, Nitin (CEO) and Vaishali have about 150 to 170 security and drone industry events for 2027. They will pick about 5 to 10 for Secura, and send partners to others. The aim is to put budget where the most leads show up. A lead is a verified dock user, above all a DJI dock user.

The work so far does three things:

1. It collects which organisations attended, spoke at or exhibited at each event, and in which edition year. This is the master data.
2. It gives each event a reasoned verdict, with no scoring.
3. It shows the data in views so the three people can decide together. The views never decide for them.

## 2. Where things stand (end of 16 Dec 2026)

| Piece | State | Where |
|---|---|---|
| Master data (single source of truth) | Current. Sheet rev 249, 1,997 rows, about 1,070 orgs, 147 events, verify.py 0 fails | Sheet "Secura events 2027: master data" https://claude.ai/artifact/QjekNvgdd9JMt6bY8pFm7A, built from `event-views/master/` |
| Event verdicts (no scoring) | Current. 147 events: Go 20, Attend with tech partner 14, Refer to local partner 49, Skip 24, No-go 40. Kanchi still has to vet them | Sheet "Secura events 2027: priority draft" https://claude.ai/artifact/Mg2eGsYRDD8BK2weEHGoFr, tab "Event verdicts" (rev 15). File `event-views/priority/v2/verdicts.json` |
| Views (accounts to shows, year by geography, calendar, security vs drone Venn, opportunity map) | Built 16 Dec 17:56Z from master and verdicts | Design canvas "Event drawer redesign" https://claude.ai/artifact/P4xwhuHWV1h6HPtGAUcnv7, artboard "6. Views" |
| New dashboard (fresh start, Secura branding) | Mockups only: a list, IACP, ETS and Nordic event pages, and Views. Not rebuilt on the latest data | Same design canvas, page "New dashboard" |
| Original dashboard "Secura events 2027: where to show up" | STALE. Live version 1797424661-00a5. Built on events.json with the old scoring formula. Do not republish until Kanchi asks | https://claude.ai/artifact/GFbs8NsFxQCrwVfMVJrMrr |

Kanchi said on 16 Dec: "lets stop working on dashboard every single time. we'll do it later once and for all." When the data changes, update only the data and the master Sheet. Rebuild the dashboards once, when she asks.

## 3. How the data flows (short version)

- Inputs are listed in INDEX.md section 4. They include Kanchi's Sheet tabs, the deep sweeps, exhibitor lists, gaps, extra and the dock lists.
- `event-views/master/build_master.py` merges them into `master/sheet-exports/att.json`, which has one row per org × event × edition year.
- `master/export_sheet.py` turns that into `master/master.xlsx`, which is imported into the master Sheet. The safe re-import steps are in `memory/master-data.md`.
- `master/verify.py` checks that every source row landed. It must show 0 fails before a re-import.
- `priority/v2/` reads att.json and writes the verdicts. `ui-canvas/views.py` and `evpage.py` read att.json and verdicts.json to build the canvas pages.
- `events.json` is the OLD data model behind the original dashboard. It is now only one input to the master, and it is NOT complete. Use att.json and the master Sheet for anything new.

## 4. Kanchi's standing rules

Data

- Never modify Kanchi's own Sheet "Events Jan–Mar 2027: accounts and competitors" (https://claude.ai/artifact/RwaNDiu3KF5JF9cs7iyn7B). It covers all of 2027 despite its title. Read only.
- One master Sheet for all event data. Its Corrections tab is Kanchi's and is never deleted.
- The data holds facts only: org, type, event, year, role, source and dock brand. Display rules live in `event-views/dashboard-rules.json`. Never hard-code an org fact as a rule.
- Never guess an edition year. 2027 counts only when a 2027 source says so.
- Don't add new events when mapping dock users. Map to existing events only.
- One name per org. Merges go in `org-facts.json` (`same_as`), and pairs found to differ go in `not_same`.
- Org types are Kanchi's calls and are stored in `org-facts.json`. The "Other" type is gone.
- Revenue figures are never estimated by us. Use `org-revenue.json`.

Priority logic (no scoring)

- Leads come first. A verified DJI dock user is the strongest lead. FlytBase customers count. Grey docks (DJI not confirmed) are secondary.
- Next comes ICP without a dock: security companies over USD 500m, enterprise security leaders, police and public safety, and governments that could plausibly run docks. As a feel, about 5 ICP equal 1 dock user.
- Signals confirm and never decide. Drone competitors present are a plus. The champions are Taryn Evans, Simon Bachelor and Christiaan De Ridder.
- There are five verdicts: Go, Attend with tech partner, Refer to local partner, Skip and No-go.
- Kanchi rejected scoring on 16 Dec. The old scored draft is abandoned.

Green dock rule

- Green means any org with evidence of running a DJI dock, from any source.
- Another brand, or no named brand, is grey "DJI not confirmed".

Dashboard

- It organises data so humans decide. It must not tell her where to go.
- No keynote or speaking advice, ever. Champions speaking is still a signal.
- Keep a clear split between 2027 (confirmed for the 2027 edition) and past editions.
- Use Secura branding. The colours and fonts are in `memory/events-dashboard-rules.md`.
- Work in small, finished steps and keep replies short.

## 5. Open items (as of 16 Dec)

- Kanchi has to vet the 147 verdicts in the priority Sheet. Check the Sheet's versionsWithChanges before overwriting, because she edits it directly.
- Canadian agencies (RCMP, OPP, Toronto Police and others): are they DJI? They are grey until she confirms. Royal Thai Police and Sharjah Police are also grey.
- Do FlytBase customers count as leads? This is open in `memory/event-priority-logic.md`, even though the v2 brief counts them.
- The new types chosen from the ETS 2027 floor plan await Kanchi: Zetron, Dataminr, RapidSOS, Reveal Media and Excelerate as security tech, and Ordnance Survey as government. See `extra/ets-2027-floorplan-checks.md`.
- The one-time dashboard rebuild is waiting for Kanchi's go. When it happens:
  - make the new dashboard handle the stpartner and dtpartner types
  - make clean.py fold accents
  - add a "Data as of" stamp
  - apply Corrections automatically
- Re-check later:
  - the BAPCO 2027 exhibitor list (around Feb 2027)
  - SkySafe at GSX 2027 (no booth yet)
  - whether "DroneSense AI" is the same company as Versaterm DroneSense
  - IDS 2027, where only 16 of 59 exhibitors were captured
- `master/check.py` and `data-checks.json` are a consolidation draft that is pending Kanchi's go.

## 6. Tips for the next agent

- Read the project memory notes first, starting with `memory/master-data.md`. They hold the details this handoff skips. Copies of all of them, exported on 17 Dec, are in the `memory/` folder next to this file, and `memory/MEMORY.md` is their index. Since 17 Dec these notes are the live ones; the claude.ai project is frozen as history.
- Before editing anything, check INDEX.md for which file is current.
- Back up events.json before any script writes to it. The pattern is `verdicts/events.before-<change>.json`.
- Since 17 Dec all work happens in this folder (`events-work-2026-12-17/` in the secura-intelligence repo), tracked in git. Rebuild with `./pipeline.sh`.
