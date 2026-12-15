# Build phases — Secura Marketing Intelligence V1

How we build [PRD.md](./PRD.md) V1 in phases that can each be dogfood-tested. **Work on one phase at a time.** A phase is done only when its exit gate passes **and** the owner has dogfood-tested it and the bugs found are fixed.

## Approach

We follow the standard incremental-delivery pattern:

1. **Walking skeleton.** The thinnest end-to-end slice (auth → page → database → deploy), wired and running before any feature.
2. **Foundation layers.** Pure rules first (cheap to test), then the data spine (schema, RLS, RPCs). Each layer is tested on its own.
3. **Vertical slices.** Connect the layers one user journey at a time, **manual path first** (PRD 20.4 #11). AI is added only on top of a working manual screen.
4. **Integrations.** Outside systems (Lemlist, collectors, jobs) are plugged into a loop that already works.
5. **AI on top**, then its quality loop.
6. **Harden and polish.** Reports, edge states, security sweep, release gate.

PRD **Phase 0** (manual dry run on 2–3 agencies, plus collecting ≈50 test-set pages with correct answers) is the owner's work and runs alongside phases 1–9. The test set is needed in P11.

## Status tracker

| Phase | Name | Status | Dogfood sign-off |
| --- | --- | --- | --- |
| P1 | Walking skeleton | done | ✅ 29 Oct 2026 |
| P2 | Rules engine | done | ✅ 29 Oct 2026 |
| P3 | Data spine | done | ✅ 29 Oct 2026 |
| P4 | Paste URL → mentions → resolve | done | ✅ 29 Oct 2026 |
| P5 | Claims, evidence, signal queue | done | ✅ 30 Oct 2026 |
| P5b | Simplify the flow: To do inbox + plain words + Dock Radar patterns | done | ✅ 30 Oct 2026 |
| P6a | People, champions, rank ladders, Champion profile, events & communities | done | ✅ 30 Oct 2026 |
| P6a+ | Sources that are not web pages: pasted text, team notes, files; AI event fill-in waits for an AI key | done (AI fill-in pending) | ✅ 30 Oct 2026 |
| P6b | SCUBA scoring + blocking (Block / Never, To do › Came back, Blocked page) | done | ✅ 30 Oct 2026 |
| P6d | Foundations for account-first research: dates true to sources, edit a fact, text in its box, universe + research status, agency review screen, truthful re-seed | done (re-seed rebuilt 31 Oct 2026 as proposals from a full read of 42 pages, checked by script and by an independent audit) | ✅ 31 Oct 2026 |
| P9a | Import research JSON (one answer format, grounding checks → proposals) | **dogfooding** (built 31 Oct 2026) | — |
| P10a | AI page reader + second reviewer, gold set + eval gate | **dogfooding** (built 31 Oct 2026; local dev on the ChatGPT sign-in through `npm run ai:proxy`; production needs a real API key) | — |
| P10b | Research agent (feeds as tools, playbooks, run trace) + Kundli | **dogfooding** (built 1 Nov 2026, S-local-13d applied) | — |
| P9b | Feeds as tools: registers (TED), news per agency (Google News RSS), agency sites; Research › Feeds | **dogfooding** (built 31 Oct 2026, S-10 applied; the news and agency-site lanes ship switched OFF until the owner records the fetching direction, NFR-6) | — |
| P10d | The Researcher chat (AI SDK, panel on every page + `/researcher`, tools over the app, approval cards), S-local-17; country-scoped names and blocks; English renderings on review and page | **dogfooding** (built 1 Nov 2026) | — |
| P10c | Run-ready set: Firecrawl, Ask the researcher (discovery by geography), parked suggestions (S-local-16), Inbox, auto-read, live highlight | **dogfooding** (built 1 Nov 2026 after the UX audit; dev data reset) | — |
| P9c | Tenders page + bids + register sources in Settings (owner decision 13; S-local-20, S-local-21) | **dogfooding** (built 1 Nov 2026; migrations `20261101210000`, `211000`, `212000`, `223000`) | — |
| P11a | AI quality loop: test-set tooling, eval gate incl. Kundli, acceptance rate, auto-pause + alerts, drift check, origin filter (S-local-23a) | **dogfooding** (built 2 Nov 2026; migration `20261102100000`; reader-v1 drift found, see P11a) | — |
| P11b | Stale records (re-check) + Priority accounts, Buying signals, Next best action (S-local-23b; sampling not built) | **dogfooding** (built 2 Nov 2026; migrations `20261102120000`, `141000`) | — |
| P9e | Events: event pages, expected editions, accounts attending, event signals (owner decision 15; S-local-23c; AI event suggestions wait for audited cases) | **dogfooding** (built 2 Nov 2026; migration `20261102140000`) | — |
| P9d | Waivers page + FAA Part 107 connector (S-local-22, S-local-23d; list-page authorities not built) | **dogfooding** (built 2 Nov 2026; migration `20261102160000`) | — |
| P6c | Warm paths from the CRMs (Argus + FlytForce; suggestions only; S-local-10, S-local-15) | done (Argus still lacks `list_accounts` / `list_contacts`, so its sync runs on a fixture; FlytForce runs live) | ✅ 31 Oct 2026 |
| P7 | Suppression, leads, briefs (manual V1 milestone) | **dogfooding** (built 31 Oct 2026; S-6 applied, migration `20261031160000_p7_leads_briefs.sql`) | — |
| P8 | Outreach and outcomes | **ON HOLD** (owner, 29 Oct 2026: scope ends at Qualified) | — |
| P9 | Jobs, collectors, CSV import | delivered as P9a–P9c (job runner, switches, feeds, universe CSV); speaker/exhibitor CSV comes with P9e | — |
| P10 | AI extraction and Review queue | delivered as P10a–P10d | — |
| P11 | AI quality loop | split into P11a and P11b (above) | — |
| P12 | V1 release hardening (reports, admin console, RLS sweep, NFR-9/12, AI-off e2e; see release-checklist.md) | **dogfooding** (built 2 Nov 2026; migration `20261102180000`) | — |
| V7-0 | V7: decisions and docs (7 owner decisions, CLAUDE.md, rules, glossary, design, S-local-31…41 drafts) | done (S-local-31…41 approved 10 Nov 2026) | ✅ 10 Nov 2026 |
| V7-1 | V7: kit, shell, legacy route group, evidence rename (S-local-41) | built (kit `src/shared/kit`, shell `src/shared/shell`, Blade light for hidden pages, S-local-41 applied) | — (owner tests at the end, 10 Nov 2026) |
| V7-2 | V7: Accounts and Contacts (S-local-33, 37) | built | — |
| V7-3 | V7: Signals and notifications (S-local-35, 36) | built (detect_changes job needs a Railway cron) | — |
| V7-4 | V7: Leads / MQL board (S-local-34) | built (`/leads` list + `?view=board`, Qualify/Disqualify modals approver/admin only, `v_lead_board` + parity test) | — |
| V7-5 | V7: Markets and Countries (S-local-31, 32, messaging_cell, market_report) | built (74 country facts loaded as proposals; messaging matrix cells built 11 Nov 2026, `messaging_cell` applied) | — |
| V7-6 | V7: Events (S-local-38) | built | — |
| V7-7 | V7: Review queue, Add page, Settings (S-local-40) | built (11 Nov 2026: `/review` 5 tabs + Match drawer + Retry, `/accounts/[id]/review` in the kit, `/add-page`, `/settings/ai`, `/settings/sources` + `/new`, `/settings/members` with invites; S-local-40 applied `20261111150000`) | — |
| V7-8 | V7: Outreach screens and data, no sending (S-local-39) | removed 27 Nov 2026 (decision 32; S-local-37 saved views stay) | — |
| V7-9 | V7: Dashboard | built (10 Nov 2026), dogfooding | — |
| V7-10 | V7: AI text fields (10a–10d) | built (11 Nov 2026; S-local-43 applied `20261111170000` + `20261111171000`): account_brief, signal_summary, contact_summary, country_summary, event_why_go, personal_fields with the citation validator, cache tables, job `ai_text` (`/api/jobs/ai-text`), Write now, AI-off "Not written yet"; gold sets + `npm run eval -- --step <step> --gate` pass for all six. Reader v4 (contact_status) is a **draft**: it does not pass the reader gate against the live v1 score (see extraction CLAUDE.md) | — |
| V7-11 | V7: hidden pages restyled, Blade removed, hardening | built (Blade removed 11 Nov 2026; gate: typecheck, lint, 2,419 unit tests, build pass; DB tests 475/480 with timeouts on the shared dev DB) | — |
| R1 | Radar: scheduled searching of every account (owner decision 20) | building (12 Nov 2026): rule 9.16 + `rule_version 'radar'` (`20261112100000`), query order (`20261112101000`), worker `npm run radar` (news, registers, reading lanes), shared Google/Firecrawl pace, Scheduled jobs card in Settings › Research sources. Web lane waits for S-local-47; country sources from the maps next | — |
| R2 | Researcher v2: RAG over the database, skills, radar tools (owner decision 22) | built (12 Nov 2026; S-local-50 applied): module `search` (index, local bge-m3 embeddings, hybrid search; `npm run index`, worker lane `indexing`), Researcher tools `search_database` / `read_search_result`, radar tools behind AI SDK tool approval with per-conversation auto-approve, skills (`agent_skill`, Settings › AI › Skills, create / install via approval, 7 seeds), prompt `chat-v2` (gate `npm run eval:chat`: 14/14). Dogfood: ask about Belgian tenders and docks, approve one radar search, install a skill | — |
| V8-1 | Auto-accept with Undo (owner decision 23) | in progress: S-local-51 approved 18 Nov 2026; migration, job and screens being built | — |
| V8-2 | Jobs view: every worker, radar lane and AI step as a card | not started | — |
| V8-3 | Redesign: keep the current layout, add colour (owner, 17 Nov 2026; the 3 directions were not taken). Kit tokens and components done; every screen planned in a Design canvas, then page by page | in progress: colour tokens in the kit (17 Nov 2026) | — |
| V8-4 | Radar upgrades from Dock Radar 2.0 (owner decision 24): always-on radar + daily summary, pre-read check, new sources (trade press, tender portals, permit lists, DJI Case Planet), reading rules (dock counts, scrambled text, not-an-agency, name fold, trial follow-up), image and video reading | in progress (18 Nov 2026): code built and unit-tested (3,038 tests); S-local-52 / S-local-53 approved and applied to dev; radar started under launchd; reader prompt v5 (images) is a draft until it passes the gate | — |
| V8-5 | Contextual review: the same fact grouped across pages per account, a test set from Claude's decisions, a clearer per-account review and saved-page view, auto-accept on whole facts, name matching with context (plan `~/.claude/plans/contextual-reader-and-auto-accept.md`, owner approved 18 Nov 2026; the reader stays page-only) | in progress (18 Nov 2026): Part A built (rule `accounts/rules/fact-clusters.ts`, read `getAccountFactGroups`, actions accept / add as proof; Belgium 12 accounts: 388 page groups → 219 facts); Part B built (8,520 cases from Claude's decisions; auto-accept fails the 5% gate: current 29.2%, Part C 27.3%; owner sample of 50 waiting); Part G screens with the V8 session | — |
| S-local-48 | Performance: Dashboard and Signals timeouts | built (12 Nov 2026): app batching (one `nav_counts` and claims check per request, Priority widget batched); S-local-48 read model applied (`20261112130000`, `…140000`, `…141000`): `v_signal` / `v_account_timeline` / `nav_counts()` precomputed in `private`, pg_cron `read-model`; `npm run perf:queries` 11/12 under 1 s (was 5/12) | — |
| SC-1 | Social Calendar: month calendar + ideas by content pillar, schedule, creative uploads (decision 33, S-local-124; plan only, no Buffer) | **dogfooding** (built 15 Dec 2026 on branch `feat/social-calendar`; migration `20261215100000` applied to dev) | — |
| SC-2 | Social Calendar → Buffer drafts on Secura by FlytBase (LinkedIn only), post text, alt text, delete creatives, I posted it myself (decision 34, S-local-126) | built 15 Dec 2026 on `feat/social-buffer`; migration applied to dev; draft round trip tested against Buffer | — |

| O1 | Outreach tracker in the app (owner decision 32): remove Campaigns / Playbooks / Resources and the messaging matrix (S-local-120); tracker schema (S-local-121), rules, screens, Gmail, MCP tools, import | in progress: steps 1–2 (27 Nov 2026); step 3 schema + rules applied to dev 15 Dec 2026; steps 4–6 built 15 Dec 2026 (screens, board S-local-125, Gmail code untested until the Google OAuth client exists, MCP tools); step 7 import script dry-run, write waits for the owner | — |
Status values: `not started` · `in progress` · `dogfooding` · `done`.

## Exit gate (every phase)

- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` all pass.
- New migrations are applied to the dev Supabase project; RLS tests pass; generated types are up to date.
- Every rule touched has table-driven tests. Every rule enforced in SQL has a parity test.
- Module `CLAUDE.md` + `spec.md` exist for every module touched.
- Any schema beyond Appendix G has an **approved** entry in [schema-changes.md](./schema-changes.md).
- The phase's dogfood checklist is handed to the owner. Bugs found are fixed, and the status is set to `done`.

---

## Stage A — Skeleton and foundations

### P1 — Walking skeleton

**Goal:** a signed-in user can open every V1 page shell on a real hosted database, with security on from day one.

**Build**
- Dependencies: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `vitest`, `supabase` CLI. Add `typecheck`, `test`, `test:db`, `check` scripts. `engines.node >=22`. `noUncheckedIndexedAccess`. UI: Razorpay Blade, dark, brand `#A3E635` (switched from Tailwind on 29 Oct 2026, see `docs/design.md`). Playwright is added in P12 with the E2E test.
- Layout: `src/modules/<module>/{index.ts,rules,server,ui}`, `src/shared/*` (Supabase clients, env, auth, permissions, audit helpers, UI kit).
- Lint import-boundary rule: a module may import only `src/shared/*` and other modules' `index.ts`.
- Env validation with Zod (server-only and public split).
- Link the hosted Supabase project (`npx supabase link`). First migration: extensions (`pg_trgm`, `unaccent`, `btree_gist`), `app_user`, `audit_log`, `job_run`, `rule_version`, the `authorize(permission)` function and permission table, the custom access-token hook (role in the JWT), and RLS on everything.
- Auth: **Google OAuth** via Supabase Auth (decided 29 Oct 2026). The domain is restricted three ways: Google consent screen *Internal*, the `hd` hint, and the `guard_auth_user_domain` trigger on `auth.users`. `proxy.ts` guards every route; sign-in/out pages; `/auth/callback`. The first user to sign in becomes admin (audited).
- App shell + menu: Review, Signals, Leads, Champions, Briefs, Accounts, Resolve, Sources, Settings, as empty pages with titles.
- Optional: Railway deploy of the skeleton.

**PRD:** 4.1, 7.2, 14.2–14.4, NFR-9, G.6, G.7.

**Dogfood checklist**
- [ ] Sign in with a company email; you land on the app shell.
- [ ] A non-company email is refused.
- [ ] Signed-out access to any page redirects to sign-in.
- [ ] Every menu item opens its page.
- [ ] Settings shows your user and role.
- [ ] (Test) a query with the anon key returns no rows from any table.

### P2 — Rules engine (pure TypeScript, no database)

**Goal:** every business rule exists once, as a pure function with a table-driven test.

**Build** (in each owning module's `rules/`)
- `claims/rules`: confidence (9.1, 9.2 incl. equal-or-higher-tier contradictions and the disputed flag), stage ladder + current stage (9.3, most recent Confirmed), claim key (9.4), freshness/stale (9.5).
- `accounts/rules`: score + tier (9.7), agency-type suggester (FR-ACCT-3, multilingual patterns), survivorship (FR-ACCT-10), suppression effective (9.9).
- `champions/rules`: promotion ladder (9.8), still-in-role (FR-CHAMP-6), approachable (glossary).
- `briefs/rules`: readiness (9.10).
- `leads/rules`: lead qualification (9.12), lead progress forward-only (FR-LOOP-5).
- `evidence/rules`: URL normalisation, cleaned-text content hash (FR-SRC-13), origin = root.
- `extraction/rules`: quote normalise + check (FR-SIG-6: NFKC, whitespace, straight quotes, joined hyphenation; returns position).
- Thresholds are passed in as parameters (later read from `rule_version.params`), never hard-coded inside the rule.

**Dogfood checklist**
- [ ] Read the test report. Every row of each rule table in [rules.md](./rules.md) has a named test.
- [ ] Two Strong items with the same origin → Likely. One Primary → Confirmed.
- [ ] A weak-blog contradiction against a Primary source → still Confirmed + disputed.
- [ ] A 2022 Ended does not outrank a 2026 Deployed.
- [ ] The quote check passes a line-broken, smart-quoted Portuguese quote and fails a paraphrase.

### P3 — Data spine

**Goal:** the core tables, constraints, triggers, RLS and write RPCs exist on the hosted DB, with seeded example data you can browse.

**Build**
- Migrations: `account`, `account_alias`, `account_relationship`, `account_dfr_profile`, `suppression`, `person`, `person_email`, `employment`, `source`, `source_item`, `mention`, `claim`, `claim_evidence`, `import_batch`, `import_row`, `activity_quarantine`. All CHECKs, unique and exclusion constraints, and indexes per [schema.md](./schema.md).
- Triggers: origin must be root; no parent cycles; `claim_evidence` → `recompute_confidence()`; no UPDATE on `source_item`.
- RPCs (all audited, all `authorize()`d): `create_account`, `create_person`, `add_source_item` (idempotent on normalised URL + hash), `add_evidence`, `set_dfr_profile`, `set_confidence_override`, `merge_account`, `merge_person`.
- `rule_version` v1 seeds for source tiers, confidence, stage ladder, score weights, tier cut-offs.
- Generated TS types. RLS tests (anon, member, approver, admin). SQL↔TS parity tests for confidence.
- Seed script with the Atlas example (Tagus Regional Guard, Skyline Integrations, Maria Costa, itm-101/103).
- UI: read-only Accounts list (paged) and Account page (aliases, profile, claims with confidence).
- Likely S-n drafts: S-11, S-14, S-15.

**PRD:** 10.1–10.5, FR-ACCT-1/2/6/7/10, FR-SRC-5/6, FR-SIG-1/2/3, G.2–G.6.

**Dogfood checklist**
- [ ] Browse the seeded accounts; open Tagus Regional Guard and see aliases, profile and claims.
- [ ] Claim clm-002 shows Likely (two quotes, one origin).
- [ ] (Test) the same URL + content twice → one `source_item`.
- [ ] (Test) a member cannot set a Confirmed override; a lead can, and it shows as manual.
- [ ] (Test) a copy of a copy is rejected unless it points to the root.

---

## Stage B — Manual core loop (AI off), connected slice by slice

### P4 — Paste URL → mentions → resolve

**Goal:** walkthrough 6.6, steps 1–5, done entirely by hand.

**Build**
- Paste URL → server fetch → clean main text → immutable snapshot (stored text) → `source_item`. An existing URL with the same content opens the existing item; changed content creates a new version (`supersedes_item_id`).
- Saved-page viewer. Select text → create a mention (account/person/event) with prefix/suffix anchors and context.
- Mark a page as a copy, translation or summary of another (search of saved pages → origin, derivation).
- Resolve queue `/resolve` (`v_resolve_queue`): top-3 candidates with scores. Link, pick another, or create via `create_account/create_person/create_edition`. A reason is required when a candidate scores above 0.6. Exact domain/alias auto-links.
- Event series/editions created from mentions (FR-EVT-1/2/4).
- Unread pages list (the pages with nothing marked yet). The same list becomes the Review queue's Unread tab in P10.

**PRD:** 6.6, 10.4, FR-SRC-5/6/9, FR-ACCT-1/7/9, FR-EVT-1/2/4, FR-AIC-1, G.5.

**Dogfood checklist**
- [ ] Paste a real DJI partner case study; the saved text appears.
- [ ] Paste it again → the same item opens.
- [ ] Highlight the agency, a person and an event as mentions.
- [ ] In Resolve: an alias match goes to review; confirm it and see the new alias. Create a new person with an employment row.
- [ ] Creating while a strong candidate exists asks for a reason.
- [ ] Mark a second page as a translation of the first.

### P5 — Claims, evidence and the signal queue

**Goal:** turn quotes into claims, watch confidence compute, and work the signal queue.

**Build**
- Select a quote in a saved page → new claim (type, program, subject, typed `value` per claim type, stage, event date + precision) or add evidence to an existing claim (stance supports/contradicts).
- Claim-type registry with a Zod schema per type, including `dock_deployment` (S-7/S-12).
- Confidence shown live with "why" (tier, origins, rule version). Contradictions side by side; disputed flag. Lead/admin override with reason.
- Claim-key merge suggestion (never automatic).
- `/signals`: claims with no owner or no confidence decision, oldest first, with a menu badge. Assign owner, next action, due date.
- Account page: DFR stage tile with anchor claim, Likely stages labelled, "sources disagree" box. Universe list filter `/accounts?program=dfr&kind=agency`.
- Origin (manual/AI) shown on every claim and evidence row (FR-AIC-6).

**PRD:** 8.3, 9.1–9.5, 10.5 worked trace, FR-UNIV-3.

**Dogfood checklist**
- [ ] Reproduce trace 10.5: two copies → Likely; add a quote from the agency press release → Confirmed; the agency stage tile updates.
- [ ] Add a contradicting quote from a weak blog → still Confirmed, disputed shown.
- [ ] A claim with no quote cannot be saved.
- [ ] Signal queue count matches the list; a claim leaves it once it has an owner **and** is marked Reviewed (FR-SIG-7: no owner OR no confidence decision).
- [ ] Creating a second claim with the same key suggests a merge.

### P5b — Simplify the flow (To do inbox, plain words, Dock Radar patterns)

**Why:** the owner found Review, Resolve and Signals confusing (database words, no order, too many decisions). Owner chose one "To do" inbox. Also copies six Dock Radar patterns with their bugs fixed. Plan: approved 30 Oct 2026; design in `docs/design.md` §7.

**Build**
- `src/shared/ui/words.ts` (screen words), `factSentence` / `proofExplanation` (`@/modules/claims`), one-click `markFactCheckedAction` / `archiveFactAction` (+ `update_claim_triage` reason).
- `/todo` with ① Read new pages, ② Match names ("Is "GRT" the same as …? Yes, same / No, it's new / Not relevant"), ③ Check facts ("Looks right ✓ / Find proof / Not relevant"); menu To do + Saved pages; old routes redirect.
- "Who published this?" when saving; "What is this?" when selecting text; guided fact form that offers the existing same fact first.
- Fact page: sentence + status + "what would make this proven", Agrees/Disagrees, Follow-up with Mark checked; set-by-hand, combine-duplicates and technical details collapsed.
- Dock Radar patterns: cited-lines check (P10 brief), disagreement band on the account page, person-always-wins ladder, collectors design (fetch → judge → Promote), back-off rule (escalation bug fixed), block list proposal S-local-8.

**Dogfood checklist**
- [ ] From To do, add a page by answering "Who published this?".
- [ ] Open it, select a name → "An organisation"; back on To do, ② asks "Is X the same as Y?" → Yes, same. The badge drops at once.
- [ ] Select a sentence → "A fact" → "They have docks" → save. Doing it again offers "You already have this fact — add this as proof".
- [ ] ③ shows the fact as a sentence with a plain status → Looks right ✓ removes it.
- [ ] The fact page explains what would make it proven, in plain words.
- [ ] An account where two pages give different dock counts shows "Where sources disagree".
- [ ] No rule numbers, "claim", "mention", "evidence", "triage", "resolve" or "Phase" anywhere on these screens.

### P6 — People, champions, network and kundali (split into P6a and P6b, 30 Oct 2026)

> **P6a** = everything below except scoring. **P6b** = SCUBA scoring (replaces "Score/tier recompute" below, S-local-9) + blocking (S-local-8: Block / Never, To do › Came back, Blocked page in the sidebar).

**Goal:** from a confirmed claim to a champion with a kundali.

**Build**
- Person page: emails (status), employment history (dated, `last_verified_at`, native title, seniority from multilingual titles).
- Champion creation via `create_champion()` only from a Confirmed proof-of-involvement claim. Champion role, buying role. Status ladder (Champion and Lost need approver/admin).
- Person moves: close employment, mark the old champion Lost, open a new employment row (FR-CHAMP-8 by hand).
- Event appearances, communities, memberships (each backed by a claim).
- Kundali claims (`kundali.statement|past_work|team|network_path`) and `v_kundali` shown as the **Champion profile** on the person/champion page (naming per docs/design/intelligence-artifacts.md).
- Score/tier recompute on `account_dfr_profile` with per-dimension breakdown and rule version. `fit_override` (approver/admin).
- `/champions` list by role, stage, agency, owner.

**PRD:** 8.5–8.7, 9.6–9.8, Appendix B.

**Owner decisions (29 Oct 2026):** People UI follows Dock Radar: a People section on the account page grouped by seniority level, the Champions page as an operating table (column picker, group-by), and a **new person page** `/people/[id]` (job history, champion records, Champion profile, appearances, evidence). Seniority uses **AI-drafted, owner-approved country rank ladders** mapped to Dock Radar layers (S-local-3).

**Dogfood checklist**
- [ ] A person with only a job title cannot become a Candidate.
- [ ] Create a Candidate from a Confirmed claim; set roles.
- [ ] Move the person to another agency; the history and Lost status show.
- [ ] Add a speaking appearance and a kundali statement; the kundali view shows source links and dates.
- [ ] The agency shows score, tier and a breakdown you can explain.

### P6b — dogfood checklist (built 30 Oct 2026)
- [ ] Settings › Scores › "Re-check all scores"; open Tagus Regional Guard: five SCUBA rows, each with a reason, a tier and N/15.
- [ ] Set Budget by hand with a reason: "Set by hand by you" shows, the total and tier change; "Use the suggestion" puts it back.
- [ ] Fill in Way in and Next step on the Score card.
- [ ] Add or set aside a fact for an agency: its score re-checks by itself.
- [ ] On a saved page, mark a name and choose Match names › "Never show this name again"; mark the same name on another page: it does not appear anywhere (only counted on the Blocked page).
- [ ] Block (soft) an organisation; mark its name on a new page: it appears in To do › Came back with Keep blocked / Let it through / Unblock.
- [ ] Set a website to Never and try to save a page from it: a clear message, and the Blocked page counts it.
- [ ] Block a person: "Make possible champion" is refused in plain words. Unblock them from the Blocked page; the change shows who did it.

### P6a+ — Sources that are not web pages (owner request, 30 Oct 2026)

**Why:** some events and facts have no web page to save (the team was there, a PDF agenda, an event app, a closed workshop). S-local-11.

**Built:** `capture_kind` on `source_item` (pasted text, file, team note; internal `secura://` addresses), "Add a page" in To do offers *A web page / Pasted text / Our team's note*, and **Add event** on the person page offers *Already saved / A web page / Pasted text / Our team saw it*: the source is saved, the event name must be in its text, then mention → series/edition → appearance. Team notes are Weak and signed; an approver can set a team-note fact Proven by hand.

**Next:** file upload (PDF/DOCX/image → stored original + extracted text), then the AI event fill-in (prompt `events/v1`, proposals only, manual twin, eval set and switch).

**Dogfood checklist**
- [ ] Add "Commercial UAV Expo 2026" to a person from pasted agenda text; the text appears in Saved pages with where it came from.
- [ ] Add an event with "Our team saw it"; the note shows your name.
- [ ] Write a team note in To do, highlight a sentence as a fact: it stays "Not proven yet"; as an approver set it Proven, then make the person a possible champion.
- [ ] An event name that isn't in the pasted text is refused with a clear message.

### P6c — Warm paths from the Argus CRM (owner request, 30 Oct 2026)

**Goal:** show "Warm path available" on an agency or person when someone who already trusts Secura (a live customer or partner in Argus) is provably linked to them. A suggestion only; a person decides.

**Build** (started 30 Oct 2026 by owner's call while P6d was still open; S-local-10 approved the same day)
- Step 0: explore Argus read-only; write the field mapping in `docs/design/crm-sync.md`. **Done 30 Oct 2026 (findings in `docs/design/crm-sync.md`):** Argus is an MCP server (`…/functions/v1/argus-mcp`, bearer key works); its 27 tools cover support issues, feature requests, releases and bugs, and **none lists accounts or contacts**. The client speaks MCP already; the sync needs `list_accounts` / `list_contacts` from the Argus owner. Until then the field map stays provisional and dogfood runs on `ARGUS_FIXTURE_FILE` (`scripts/seed/crm-fixture.example.json`).
- Read-only nightly sync + "Sync now" (job rules: kill switch, advisory lock, `job_run`, retries). Key only in server env (`ARGUS_API_URL`, `ARGUS_API_KEY`; `FLYTFORCE_MCP_URL`, `FLYTFORCE_API_KEY`). **Changed 31 Oct 2026 (S-local-15):** CRM names never go to To do. Companies link silently by exact domain or name, contacts by exact work email; a similar name waits as a candidate confirmed on the account page. Nothing is created from a CRM.
- **FlytForce (31 Oct 2026, owner):** FlytBase's sales CRM is read the same way. A per-CRM **lead policy** in Settings (won and open deals only / companies with a deal or inbound lead / every company) writes `other_crm` suppression rows so nothing from there becomes a lead, and **hide by default** keeps those agencies out of every list (accounts, champions, To do › Agencies with changes), each with a "N hidden … Show" line. Production needs a `vendor_readonly` FlytForce token.
- Live customers / open deals write CRM-sourced `suppression` rows (refreshed each sync), so customers never become leads.
- Pure rule `accounts/rules/warm-paths.ts`: former colleague at a customer, partner already selling there, already a CRM contact, formal tie (strong); same community, same panel (medium); same event (weak); customer in the same region ("Nearby customer", not a warm intro). One step only. Gated on a live customer, a contact checked in role ≤ 12 months and "Happy to give references" (marked in Secura).
- Account page: "Warm path available" chip + "Ways in" card ([Use as way in] fills `path_in`; [Not useful] with a reason, never suggested again). Person page: "Who can introduce them". Accounts/Leads: "Way in" column and filter. Settings: CRM sync status.
- Never: LinkedIn connections, CRM data in AI prompts, automatic `path_in`, SCUBA points for the way in.

**Dogfood checklist**
- [ ] An agency whose champion once worked at a customer shows "Warm path available" with its proof.
- [ ] Use as way in fills the path in; Not useful hides it for good.
- [ ] A live Argus customer cannot be qualified as a lead.
- [ ] With the Argus key removed, the app still works and Settings says sync is off.
- [ ] Settings › CRM sync › Sync now (fixture mode) puts the fixture's companies in To do › Match names; after matching one, Sync now again shows it as a customer with the "Happy to give references" switch.
- [ ] A customer in the same region shows "Nearby customer" without any introduction.
- [ ] Accounts list: the Way in column and filter work.
- [ ] Settings › CRM sync › FlytForce › Sync now runs; an agency that exists in FlytForce shows "In FlytForce" and, when the name was only similar, the "Is this agency … in FlytForce?" prompt; Yes links it, Not the same never asks again.
- [ ] Switching FlytForce's policy to "Every company" and syncing again suppresses every linked FlytForce agency (not a lead, no Ready brief); switching back expires those rows.
- [ ] With "Hide by default" on, the accounts list, champions list and To do › Agencies with changes hide FlytForce agencies and say how many; Show reveals them.

**Module:** `src/modules/crm` (CLAUDE.md, spec.md). Migration `20261030190000_p6c_crm_warm_paths.sql`. DB test `tests/db/p6c-crm.test.ts`.

### P7 — Suppression, leads and briefs (manual V1 milestone)

**Goal:** **with AI off, one DJI case study goes from paste to a Qualified lead** (FR-AIC-2 acceptance, scope per owner decision 29 Oct 2026). The Champion Brief is the hand-off pack sales receives; nothing after Qualified is built (P8 on hold).

**Built (31 Oct 2026)** — migration `20261031160000_p7_leads_briefs.sql` (S-6 lead ladder, `brief` per G.2 with `cited_claim_ids`, `v_brief_stale`, `lead_gate`, `qualify_lead`, `disqualify_lead`, `create_brief`, `update_brief`, `set_brief_ready`, `set_brief_status`, `add_suppression`, `end_suppression`).
- **Suppression** (accounts): account page › "Never email" card lists active rows; Add (reason, email or whole agency, source + verified date for customer / open deal / other CRM, 90-day expiry), End with a reason. Opt-outs keep the email hash. `v_suppression_effective` feeds the lead gate and brief readiness.
- **Leads** (`/leads`, module `leads`): Qualified · Ready to qualify (rule 9.12 met) · Almost there (what is missing, in plain words) · Disqualified. Qualify (choose the champion and the dock fact; the database re-checks tier 1/2, Proven DJI dock of the agency or its parent, champion not lost, not suppressed, one open lead) and Disqualify (reason list, note for "other"). Account page › Lead card shows the same standing. No job or AI touches a lead.
- **Champion Brief** (`/briefs`, `/briefs/[id]`, module `briefs`): "Write the Champion Brief" on a qualified lead creates it **pre-filled from accepted facts** (`rules/prefill.ts`, every line names its fact and the claim ids are kept); a person edits the five answers, path type, owner, next action, due date. **Mark Ready** (approver/admin) checks blanks, owner/next action/date, suppression (agency and the champion's emails) and still-in-role ≤ 12 months, then freezes `cited_claim_ids`; the brief shows **Stale** when a cited fact changed or was archived. Back to draft / Archive. Appendix A rendered as the pack. Readiness checklist on screen mirrors the database (`briefReadiness`).
- **Account Brief** (account page card, `rules/account-brief.ts`): cited bullets from accepted facts only; uncited bullets are dropped; never stored as fact.
- **P9b note:** the Leads page should honour the CRM hide / show params like the other lists once leads exist in volume.
- DB test `tests/db/p7-leads-briefs.test.ts`; smoke paths `/leads?show=all`, `/briefs`.

**PRD:** 8.8, 9.9–9.12, FR-LOOP-1/4, FR-ACCT-4, Appendix A.

**Dogfood checklist**
- [ ] End to end with AI off: paste → names → facts → Proven DJI dock + a champion with a checked job and a valid email → `/leads` shows the agency under "Ready to qualify" → Qualify → Write the brief → edit → Ready.
- [ ] An agency with a Skydio dock, or Tier 3, or no champion shows under "Almost there" with the missing part named, and Qualify is refused by the database too.
- [ ] A brief with a blank answer cannot be Ready (button disabled; the database refuses as well).
- [ ] A suppressed agency or email blocks Ready, with the reason shown; "Never email" › Add then End changes it.
- [ ] A champion verified more than 12 months ago blocks Ready; "Still in role" on the person page fixes it.
- [ ] A second open lead for the same agency is refused; after Disqualify it can be qualified again.
- [ ] Change (edit or archive) a fact the Ready brief cites → the brief shows Stale.

---

## Stage C — Connect the outside world

### P8 — Outreach and outcomes (ON HOLD)

> **On hold by owner decision (29 Oct 2026).** Outbound is marketing intelligence that aims to create inbound. Secura's scope ends at a **Qualified lead** handed to sales. Nothing in this phase is built until the owner reopens it. See CLAUDE.md › Owner decisions.


**Build**
- `campaign` records (region, country, wing, motion). Push a Ready brief's verified email to a Lemlist campaign → `outreach` row.
- Lemlist webhook route handler: shared-secret check, idempotent on (source system, source id), email → person or `activity_quarantine`. Link/dismiss quarantine items.
- Reply classification (genuine vs out-of-office, bounce, unsubscribe) through an audited RPC.
- `record_outcome()`: brief `outcome_stage` forward-only; champion → Engaged on a genuine reply; lead progress from activity.
- `v_funnel` (15.1) on a simple Reports page.

**Dogfood checklist**
- [ ] Push a brief → an outreach row appears (or a fixture in dry mode).
- [ ] Replay the same webhook twice → one activity.
- [ ] Unknown email → quarantine; add the person → link it.
- [ ] A genuine reply → brief Replied, champion Engaged, lead Interested. An out-of-office does not count.

### P9 — Jobs, collectors and bulk entry

**Build**
- Job runner: scheduled trigger (pg_cron + pg_net or Railway cron) → secured route handler; advisory lock; retries with backoff; `job_run` rows; job health in Settings.
- Audited switch table (S-local-1) with env-var hard overrides (`SECURA_*_DISABLED`).
- `/sources`: catalogue (tier, cadence, language, kill switch), saved searches, per-run and monthly budgets, Collectors tab (pages fetched, reviewed, yield, cost).
- Firecrawl partner-site crawl and ScraperAPI saved searches → the same `add_source_item` path as a pasted URL (S-10).
- CSV import: upload → column map → preview (matched/review/new) → approve (FR-SRC-8).
- Jobs: still-in-role reminders, stale-stage check, quarantine sweep, expired-suppression list.

**Dogfood checklist**
- [ ] Run a crawl on one partner site; the pages land in Unread.
- [ ] A run hits its budget and stops with `stopped: budget`.
- [ ] Switch a source off; the next run is skipped and the change is in the audit log.
- [ ] Import an agency CSV with native and English names of one agency → one account, two aliases.

> **31 Oct 2026:** the collector bullets above are superseded by **P9b**. Design: [docs/design/collectors.md](./design/collectors.md).

### P9b — Feeds as tools: registers, news, agency sites (account-first plan step 5)

**Goal:** every agency in the universe is watched in its own language, and official registers are read directly. Every page a feed finds is saved exactly like a pasted URL and waits for a person. You can see every feed, what it found, what it cost and what it missed.

**Built (31 Oct 2026)** — migration `20261031170000_p9b_feeds.sql` (S-10). Module `collectors`:
- **Tools:** `tender_search` (TED v3, no key; a notice becomes a text page at its own TED address, Primary), `news_search` (Google News RSS per query × language × country; links decoded to the publisher's URL), `feed_read` (newsroom RSS / Atom), `open_and_save` (same path as a pasted URL: `saveWebSource` → `add_source_item`; Never-blocked sites refused and counted; known addresses not fetched again).
- **Rules (pure, tested):** account-watch template (`rules/queries.ts`: names × native drone/dock words × vendor words × `site:`), native keyword starter lists for 12 languages (`rules/keywords.ts`, `rule_version keywords.native` overrides), word sort relevant / maybe / noise (`rules/word-sort.ts`), `isSuddenDrop` + `yieldFlag` (`rules/health.ts`), RSS/Atom parsing, TED body + notice rendering, `readability` (evidence).
- **Runner** (`server/runner.ts`): `feed_run_begin` (switches all → lane → feed, cooldown, one run per feed) → index → per page: save, word sort, readable flag, relevance judge (`relevance-v1`, a hint, only when the provider is on and in budget) → `feed_run_finish` with counts, cost, stop reason (`pages_cap` / `budget` / `done` / `error`) and the back-off state from `nextBackoffState`; alerts on first failure / every 7 days / restriction / sudden drop (logged and shown on the feed; no Slack yet). Scheduler `runDueFeeds` by cadence; route `POST /api/jobs/feeds[?feed=<id>]` (`JOB_SECRET`).
- **Account watches:** one disabled feed per agency with template queries ("Create watches for every agency" on Research; TED register feeds per country are created alongside, on). Cadence 3 / 7 / 14 days by tier. Queries editable on the agency's **Watch** card; a hand-edited list is locked from the template.
- **Pages:** a collected page carries the feed and the agency hint (shown on the To do card: "Found by … while looking for …", never a link), the word sort and the AI hint; **Watch / Dismiss** on the card (reversible, audited; undo from Research › Hidden pages). Noise pages are kept and hidden (`v_hidden_pages`); To do and the nav count see only the rest.
- **Research** (`/research`, replaces the Sources placeholder): switches, feeds per lane with pages this week / turned into facts / cost / status, agency watches tab, hidden pages tab, coverage (agencies with no page in 6 months); feed page with cadence + budgets, queries, runs, pages found, **Missed** (gold-set pages not saved).
- **Not built (P11 / later):** keyword suggestions from accepted quotes, the weekly 5% sample of hidden pages, Doffin and other registers, the fallback search provider, Slack alerts. The `source.default_tier` pre-fill waits for a source catalogue.
- DB test `tests/db/p9b-feeds.test.ts`; smoke paths `/research`, `/research?show=watches`, `/research?show=hidden`.

**Pending owner decision (NFR-6):** the news and agency-site lanes are switched **off**. Google News RSS terms restrict its use to personal feed readers, and the owner's 31 Oct direction ("we have to get the data") is not yet recorded in `CLAUDE.md`. Recording it (with the three "never" lines) is the owner's call; then an approver switches the lanes on in Research.

**Build**
- `collectors` module: one tool per feed type, each with budgets, back-off (`nextBackoffState`), advisory lock, `job_run`, switch:
  - `tender_search`: TED v3 (no key), then Doffin (free key); notices saved with `saveTextSource` + their register URL.
  - `news_search`: Google News RSS per query × language × country; links resolved to the publisher URL in batches; fallback provider with the same queries (owner picks: Firecrawl `/search` or Serper).
  - `site_search` / `feed_read`: `site:` searches and agency newsroom RSS.
  - `open_and_save`: dedupe by normalised URL, drop Never-blocked websites, fetch (Firecrawl when JavaScript is needed), `saveWebSource`.
- Pure rules with table tests: `queries.ts` (account-watch template: names + aliases × native keywords × vendor words × language/country), `readability` (page saved properly?), `isSuddenDrop`, word sort per language.
- **Account watch:** one feed row per agency, cadence by tier (`rule_version`), queries editable by a person (a hand-edited query is locked from automation). Pages carry the account as a hint, never a link.
- **Topic feeds:** native topic words × country → new agency names go to the **New agencies** box.
- Page row (S-10): feed, account hint, word sort, judge score + prompt version, Add / Watch / Dismiss (reversible, audited). AI relevance judge `relevance/v1` (hint only; off by default until P10a's provider exists).
- Trust level pre-filled from `source.default_tier` for known websites, on the paste path too.
- Keyword suggestions: words from accepted quotes not yet in a language's list → Settings › Keywords → a person approves a new `rule_version`.
- **Research › Feeds** screen: per feed pages this week, turned into facts, cost, status, switch, pages that may not have saved properly, **Missed** (gold-set pages not found). Weekly 5% sample of hidden/dismissed pages in To do.
- Health: failed-run alerts, sudden-drop alert, coverage map (agencies × months since the last page).

**Checked by the builder (1 Nov 2026):** TED Norway feed run live through `POST /api/jobs/feeds`: 1 notice found and saved (the relevance judge scored it "Unrelated": window cleaning with drones), a second run saved nothing new; the first, fuzzy query had saved 49 noise notices, removed and the query fixed (exact words + CPV). DB test 11/11. The Politiet watch cannot run until the news lane is switched on (owner decision above).

**Dogfood checklist**
- [ ] Research › "Create watches for every agency" → one watch per agency (off) and a TED feed per country (on). Switch the news lane on (owner decision) and the Politiet watch on → Run now → "Politiet tar i bruk droner som første respons" (politiet.no) is saved, shows "Found by Watch: Politiet while looking for Politiet" in To do, and waits in Politiet's review after reading.
- [ ] Run the TED feed for Norway → drone notices are saved, each once; running it again saves nothing new.
- [ ] Break a feed (bad URL) → the run is failed and you get an alert; a feed that suddenly returns almost nothing also alerts.
- [ ] A cookie-wall or JavaScript-only page is flagged "may not have saved properly".
- [ ] A Never-blocked website is skipped and counted.
- [ ] A run hits its budget and stops, saying why. Switch a feed off → the next run is skipped and the change is audited.
- [ ] Research › Feeds shows pages, facts, cost and the Missed list for each feed.
- [ ] Dismiss a page, run the feed again → it does not come back.

---

### P10c — Run-ready set: Firecrawl, Ask the researcher, parked suggestions, Inbox, auto-read, live highlight (1 Nov 2026)

**Why:** the owner's end-to-end test (UX audit, `docs/design/ux-audit-2026-11.md`) and the request "talk to the agent, give it a continent, see it use the collectors and bring back accounts". Built on the owner's go-ahead the same day. The dev project was reset first (`scripts/dev/reset-data.ts`: every content row gone, config, CRM links and the user devang.kumawat kept).

**Built**
- **Firecrawl** (`collectors/server/firecrawl.ts`, env `FIRECRAWL_API_KEY`): `web_search` for the researcher and the discovery runs; `scrape` as the fallback when our own fetch fails or the page did not save properly. Switch `firecrawl` in job_switch. Credits counted on the run. Google News stays off (NFR-6); Firecrawl is a paid API under its own terms.
- **Ask the researcher** (Research › Ask, Inbox › "Ask the researcher"): a request in plain words → one model call (`ask-v1`) → a plan (mode discover / account, region expanded to countries by `collectors/rules/geography.ts`, languages, English fallback marked) → Run. Discovery runs in the background (`after()` from next/server, `maxDuration` 3600 on the page) in batches of 12 countries: per country the native topic queries → Firecrawl search → the model picks which results to open with a reason each (`discovery-v1`) → open and save (same path as a pasted URL, Firecrawl fallback) → the reader proposes → the EU tender register. Every tool call is a step on the run (Research › Runs, `ai_run` step `discovery` with `goal` and `params`). Caps: `discoverCountriesPerRun` 12, `discoverSearchesPerCountry` 3, `discoverPagesPerCountry` 6, `discoverPerRunUsd` 3 (ai_budget).
- **Parked suggestions (S-local-16):** the reader and the import park suggestions under a pending name instead of dropping them; a person's Add / Existing / Not relevant moves or rejects them; the same spelling on other pages follows the decision. The AI's universe hint now carries native names and aliases.
- **Inbox** (`/inbox`, the home; `/todo` stays as "Manual steps"): accounts pending review (Review (n)), **Match review** (one card per pending name and country: pages, parked suggestions, suggested type; Add · Existing… · Not relevant; checkboxes with **Approve selected** and **Add all shown**; a name that looks like an account you hold is held as "Needs a look"), **Processing errors** (pages that did not save properly), **Came back**, an "AI is paused" banner. Menu badge = `nav_counts.inbox`.
- **Auto-read:** every page a feed, the agent or a discovery run saves is read by the AI at once (`SaveContext.autoRead`); the relevance judge runs only when the reader cannot.
- **Live highlight (R1):** `/pages/[id]?answer=<id>` · `?evidence=<id>` · `?s=&e=` open the page scrolled to the words (outlined); AI suggestions are tinted in the text; the page's **AI suggestions** card lists every suggestion (status, verification, Show in text, failed-validation rows); the masthead links the accounts the page is about and says when the AI read it; review, fact and account-page proof links carry the anchor; accepting a suggestion keeps the proof's location.
- **Words:** `ORIGIN_WORDS` (Source: AI / Import / Manual), `SUGGESTION_WORDS`, `INBOX_WORDS` (standard CRM / review-tool vocabulary, audit § 2b).
- Tests: `collectors/rules/geography.test.ts`, `tests/db/s-local-16.test.ts`; smoke `/inbox`, `/research?show=ask`.
- **Not in this phase:** Merge screens and the duplicate finder (R4c), the account page regroup (R5), the split Review screen (R3), Settings regroup (R6), person aliases, a live-updating run screen (refresh shows steps).

**Dogfood checklist**
- [ ] Settings › AI shows the provider on; Research › Ask shows no Firecrawl warning (key set).
- [ ] Ask "find drone first responder leads in Norway" → the plan shows Norway (Norwegian) → Run → Research › Runs shows the steps (searched, chose pages with reasons, opened, read, tender register) → the Inbox shows new names in Match review with parked suggestions and page links.
- [ ] Add all shown → accounts appear under Pending review with their suggestions → Review → the page opens at the highlighted words from a suggestion's page link → Approve → the fact shows "Source: AI, approved by you" and "View in source" opens the highlight.
- [ ] Ask "Europe" → the plan lists 40 countries in 4 runs; runs follow each other; the Inbox fills; Not relevant on a name rejects its suggestions; a name that looks like an existing account is held back.
- [ ] Paste a URL on Manual steps → the page is read at once and its AI suggestions card is filled.

### P9c — Tenders page, bids, register sources (owner decision 13, 1 Nov 2026)

Plan: `~/.claude/plans/just-like-dockradar-i-reactive-metcalfe.md`. S-local-20 and S-local-21 approved 1 Nov 2026 (self-review fixes applied: register settings on `feed`, winning supplier separate from dock words, numeric amounts only from register data, Researcher tenders on the page, mention reuse, in-app alerts, own bid bucket).

**Goal:** every drone or dock tender, for an agency in our CRM or not, in one page that says what to do: shape the spec (early notice), decide and track a bid (open), learn who won (awarded: DJI → lead candidate, competitor → renewal window), re-approach (cancelled).

**Build**
- Settings › Sources › Registers: add / edit / switch a register feed (country, kind, authority, adapter, URL, config, terms check). TED's country feeds show here.
- Adapters (module `collectors`): TED gains prior information and award notices; generic `ocds` (Find a Tender, then any OCDS portal) and `rss_atom`; Doffin (Norway). Each saves a Primary `source_item` and calls `record_register_item` with code-parsed fields; the buyer becomes a `mention` (parks if unknown).
- Module `tenders` (pure rules: lane, vendor words, insights; panels for `/tenders` and the account page) and module `bids` (stage rule, RPCs, Bids tab, account "Bids" section).
- `/tenders`: insight strip (Closing soon, Shape the spec, Needs a bid decision, Awarded this quarter by winning supplier, with the dock named, New agencies found), lanes Early notice · Open · Closing soon · Closed · Awarded, filters (country, lane, in CRM / not, vendor named, new this week, source), detail drawer (notice text with highlights, documents, account facts, buyer history), actions (match / add account, review suggestions, hide, ask the Researcher, start bid).
- Bids tab: board by stage, in-app deadline alerts (14 / 3 days, Q&A deadline; Slack later), win rate by country and bidder, lost reasons.
- Researcher: `propose_bid_decision` write tool; `get_tenders` read tool.
- Words in `src/shared/ui/words.ts` (`TENDER_WORDS`, `BID_WORDS`), procurement-standard labels.

**Built (1 Nov 2026)**
- Modules `tenders` (`register_record`, `v_tender_list`, rules lane / dock words / insights, `/tenders`, account page › Tenders) and `bids` (`bid`, `bid_document`, private bucket, stage rule + stats, Bids tab, account page › Bids); Settings › Registers in `collectors`; TED award / prior notices parsed; generic OCDS adapter (UK Find a Tender live); RSS/Atom register feeds save pages only (the reader proposes the fields).
- Board: insight strip, lanes, filters (lane, country, buyer in/out of accounts, names a dock, new this week, show hidden), Watch / Dismiss, Start a bid decision, Who wins (winning suppliers, docks named with words), Tenders found on other pages (Researcher / reader suggestions). Noise and dismissed notices hidden by default. Menu badge = open tenders closing within 14 days still undecided or in preparation.
- Researcher: `get_tenders`, `decide_bid` (approval card).
- Backfill `scripts/backfill-register-records.ts` (31 TED notices on dev, 1 Nov 2026).
- Tests: `src/modules/tenders/rules/tenders.test.ts`, `src/modules/bids/rules/*.test.ts`, `src/modules/collectors/rules/registers.test.ts`, DB `tests/db/p9c-tenders-bids.test.ts` (9 tests); smoke `/tenders`, `/tenders?lane=awarded`, `/tenders?tab=bids`, `/settings/registers`.
- **Not built:** Doffin (needs a free key: a person registers and adds it as an OCDS / own adapter when the key exists), SAM.gov, Slack deadline alerts (in-app badge only), translation of non-English titles on the board, the `tender` claim's `lifecycle` / `supplier` / `awardDate` / `contractEnd` fields in the reader prompt (needs the eval gate).
- **Restart `next dev`** before dogfooding: the long-running dev server kept an old TED parser in memory (pages saved without a record; fixed by the backfill).

**Dogfood checklist**
- [ ] Settings › Data sources: add connector "Find a Tender (UK)"; it refuses to switch on while Terms of use: Not reviewed; Review terms of use → Mark as reviewed, switch on, Sync now.
- [ ] Sync TED (EU) for Norway → the board shows six columns (Planning · Act now · Open · Closed · Awarded · Cancelled) with counts; a notice closing in 10 days is in Act now with "Closes in 10 days"; filters change the counts in every column.
- [ ] A notice from a buyer we do not hold shows Unmatched; match or add the account → it links and its parked suggestions follow.
- [ ] An awarded notice shows its Awarded supplier; if it mentions DJI Dock, Technologies mentioned quotes the words and its facts are offered for review on the account.
- [ ] A tender the Researcher found on the web shows under AI suggestions: tenders (Source: AI).
- [ ] Bid/No-Bid → Bid → Proposal → Submitted → Closed lost with reason Price; each step audited; a member cannot set Closed lost.
- [ ] With AI off, the page still lists every notice (Source: Integration).
- [ ] Every label on /tenders, Bids and Settings › Data sources is in the ux-audit § 2b table with its convention.

### P9d — Waivers page and waiver collectors (after P9c)

**Built (2 Nov 2026)**: migration `20261102160000_p9d_waivers.sql` (S-local-22 `waiver` claim type; S-local-23d `operator_classes`; `v_waiver_list`; waiver rows in Buying signals), module `waivers`, connector `faa_part107`.
- **Connector:** Settings › Data sources › **FAA Part 107 waivers** reads the FAA's public "Waivers Issued" list (an HTML table, newest first, 25 a page; `robots.txt` allows it). It keeps only **public-safety operators** (`operator_classes`: police, sheriff, fire, rescue, EMS, emergency management… and never a company or a school). For each it saves the **Certificate of Waiver PDF's text** as a Primary page and the list's columns as the register record (waiver number, issued, expiration date, regulations waived, docks named with their words). Like every source, it stays off until the terms of use are reviewed.
  - Checked live on 2 Nov 2026: of 75 recent waivers, 12 were public-safety, e.g. Anacortes Police Department (§ 107.31, .39, .145: beyond visual line of sight and over people).
- **`/waivers`** (menu › Discovery):
  - insight strip: Issued in the last 30 days · Expiration date: next 90 days · Technologies mentioned: DJI Dock · Competitor dock named · Unmatched operators · Warm introduction or nearby customer;
  - a **Show** filter;
  - each certificate with the regulations waived in the FAA's words (§ number kept), View certificate, and **Add as fact** (a matched operator only; proof = the certificate's "Waiver Number: …" words, so it is Proven from a Primary page).
  - The page says plainly that police COAs are not public.
- **`waiver` fact type** (S-local-22) in the claims rules and the manual fact form ("A waiver").
- Researcher read tool `get_waivers`.
- **Not done, with reasons:**
  - `list_page` (other countries' regulators): no non-US list was verified as a real, public source, and PRD 11.2 puts other regulators in V2.
  - "Where DFR is spreading" (new operators by state): the state is only in the certificate's address text, not parsed yet.
  - `waiver.*` AI suggestion fields: a reader prompt change needs audited test-set cases first.

**Dogfood checklist**
- [ ] Settings › Data sources › Add data source › **FAA Part 107 waivers**: it stays off until Review terms of use is done; then switch on and Sync now. The sync history shows how many waivers it read and how many it saved.
- [ ] `/waivers` lists only police / sheriff / fire / emergency operators, newest first; the regulations read "Visual line of sight aircraft operation (§ 107.31)" etc.; the coverage note is shown.
- [ ] Open a certificate (View certificate), match the operator's name to an account; back on `/waivers` the row shows the account and **Add as fact** works; the account's Buying signals show the waiver.
- [ ] Expiration date: next 90 days lists certificates in their renewal window.
- [ ] Ask the Researcher "Which police departments got BVLOS waivers recently?": it answers from `get_waivers`.

Original scope (kept for reference): Needs S-local-22 approved. Adapters `faa_part107` (issued list + PDFs, code parsing first) and `list_page` (UK CAA, NL ILT, IT ENAC, Nordic authorities, Canada as configured); public-safety operator rule; `/waivers` with insight strip (newly cleared to fly, renewal window ≤ 90 days, DJI Dock named, competitor dock named, not in our CRM, where DFR is spreading, next to a customer), waived sections in plain words, operator history, propose facts (stage, dock, person role) into review.

## Stage D — AI on top of the working manual screens

### P10 — AI extraction and the Review queue

**Build**
- **Kundli runner** (manual click per account, token-capped): web search/fetch via Firecrawl/ScraperAPI → `source_item`; a dated Kundli document citing source_item ids; proposals into the Review queue (`kundli_run`). **Account Brief** card, auto-regenerated from accepted claims (`account_brief` cache). **Settings → Prompts** editor (`prompt_version`: new version → try on an account → make live). See docs/design/intelligence-artifacts.md.
- LLM provider interface (OpenAI-compatible: base URL, key, **pinned** model id from env), with timeouts and cost tracking.
- Supabase Queues (`pgmq`) + worker. One page per call.
- Prompts in the repo, one job each, versioned: `names-v1`, `claims-v1`, `copies-v1`, `kundali-v1`. The stage-word rule is in every prompt.
- Zod output schemas with closed vocabularies; quote check before anything is written; rejects are logged with the run.
- Proposals written through **the same RPCs** with `captured_via = ai_extract` and run/model/prompt provenance (S-8, S-9, S-1).
- `/review`: grouped by page, quote highlighted, accept / edit / reject with reason code, explicit bulk accept of on-screen items, `accepted_by` recorded. Unread pages tab. Menu badge.
- Switches for all AI, each step and each source. Pause above the queue limit (200). Per-run and monthly budgets. Graceful failure → Unread.

**Dogfood checklist**
- [ ] AI processes a real page; proposals appear with highlighted quotes.
- [ ] A fabricated quote never reaches the queue.
- [ ] A proposal changes no confidence until accepted.
- [ ] Turn all AI off → the page goes to Unread and the manual flow still works.
- [ ] Kill the model (bad key) → pages still land, no manual action is blocked.

### P10a — AI page reader + second reader (account-first plan step 3)

**Built 31 Oct 2026.** Migration `20261031150000_p10a_ai_reader.sql` (S-local-13c `prompt_version`, `ai_run`, `ai_run_step`; S-local-1 `ai_switch`; `ai_budget`). Module `extraction`: provider (`AI_BASE_URL` + pinned models; local dev = `npm run ai:proxy`, the ChatGPT sign-in on 127.0.0.1, model `gpt-6-luna`), `reader-v1` and `verifier-v1` prompts (seeded live, later versions drafted in Settings › AI and gated), `readPage` (one page per call → the same grounding checks as the import → `propose_answer` origin ai; agencies link only when already held, else their names wait in To do), `verifyPage` (ok / wrong / not_supported + missed items proposed as "found by the second reader"), the worker (`POST /api/jobs/extract`: switches, budgets, 200-open pause, oldest pages first), "Read with AI" on every saved page, Settings › AI (switches, budget and usage, runs, prompt versions with Make live behind the gate), `npm run eval` on the gold set (17 pages, 46 audited rows) with `--gate`. **Baseline (31 Oct 2026, reader-v1, gpt-6-luna):** precision 0.32, recall 0.57, quotes found 100%, 3 overstated stages, 2 invented dates on 17 cases; precision is low partly because the gold set lists only audited rows. Prompt iteration against this baseline is P11's loop.

**Dogfood checklist**
- [ ] `npm run ai:proxy` in one terminal; Settings › AI shows "Provider on" with the reader and second-reader models.
- [ ] Open a saved page (e.g. the Alberta RCMP October news) › Read with AI: proposals appear on the agency's review screen marked "From AI", each with the page's own words; the second reader's Wrong / Not supported flags show where it disagrees; refused rows are listed in Settings › AI › Last runs.
- [ ] A page naming an agency we do not hold: nothing is proposed, the name waits in To do › New agencies.
- [ ] Switch "All AI" off: Read with AI explains it is off; the manual path still works; existing proposals stay reviewable. Switch it on again; the change shows "set by … on …".
- [ ] Settings › AI › Read the next pages now: unread pages are read, oldest first; the run shows pages, proposals and cost.
- [ ] `npm run eval`: a score lands on reader-v1. Draft a worse prompt (delete the date rule) in Settings › AI, `npm run eval -- --prompt <id> --gate` fails, and Make live refuses it.
- [ ] Bad base URL in `.env.local`: pages still save and wait in Unread; Settings › AI says AI is off.

### P10b — Research agent with feeds as tools + Kundli (account-first plan step 4)

**Goal:** one click researches one agency: the agent searches with our feeds, saves the pages it reads, and you can watch every step. Facts still come only from the page reader (P10a) and a person.

**Built (1 Nov 2026)** — migration `20261101090000_p10b_research_agent.sql` (S-local-13d: `kundli_doc`, `save_kundli_doc`, `v_account_research`). The agent lives in `extraction/server/research/agent.ts`; its tools are the feeds' tools, injected by the collectors module (`collectors/server/research.ts`), so one implementation serves the scheduler and the agent.
- **The loop:** one agency, one playbook (`extraction/playbooks/*.md`: find dock evidence · date the stage · find who leads · write the Kundli), at most N steps. Each turn the model returns ONE step as strict JSON (`tool`, `input`, `why`) from the fixed tools `news_search`, `site_search`, `tender_search`, `open_and_save`, `read_saved`, `stop`; the code runs it and appends the result to the trace. Caps from `rule_version ai_budget` (`agentMaxSteps` 12, `agentMaxSearches` 6, `agentMaxPages` 8, `agentPerRunUsd` 0.5, `agentReadPages` 5); the run stops at the first cap and says which. The news lane switch governs the agent's web searches too (NFR-6): while it is off, only the register and known pages are available.
- **What it writes:** saved pages (same path as a pasted URL, with the agency as hint; a TED notice is saved from the API rendering, Primary), the trace (`ai_run` + `ai_run_step`: tool, input, results, saved pages, skipped links, "why next", cost), then the page reader runs on the new pages (in budget) so the agency's review fills up. For the Kundli playbook: the dossier from the pages read, every bullet under What we know / Timeline / Who leads citing `[page:<id>]`; uncited or unknown-cited bullets are dropped (`checkKundliDoc`); saved as `kundli_doc` v1, v2, … Never a fact, never a prerequisite.
- **Screens:** account page › **Research** card (playbook, Research now (approver/admin), last researched, the Kundli, the last runs with their steps); Research › **Research runs** tab (every run, steps expandable, saved pages linked). Scheduled research: `POST /api/jobs/research[?limit=N]` for Tier 1/2 agencies with no page in six months ("find dock evidence"); `researchDueAction` for a manual batch.
- **Tests:** `extraction/rules/research.test.ts` (fixed tools, caps and stop rule, the news switch, Kundli citations), `tests/db/p10b-research.test.ts` (RLS, versions, unknown pages refused, audit as ai_agent, steps, the view). Smoke `/research?show=runs`.
- **Not built:** playbook editing in Settings (playbooks are versioned in git; the research system prompt `research-v1` is a `prompt_version` editable in Settings › AI), "check a vendor claim" playbook, `feed_read` and `note` as agent tools, a live-updating run screen (refresh shows the steps), Doffin, Slack alerts, the gold-set "found its audited pages" check for runs (P11).

**Checked by the builder (1 Nov 2026):** two live runs on Politiet with the news lane off: 7 steps in 32 s (read the known politiet.no page, searched TED three ways, stopped with a reason), then 8 steps that saved the TED notice "Drone systems" (769513-2025, Norwegian Police Shared Services) as a Primary page with Politiet as the hint.

**Dogfood checklist**
- [ ] On Politiet › Research, choose "Find dock evidence" › Research now → the run shows its steps (searched …, opened …, why next) and the pages it saved appear in To do with "Found by Watch: Politiet while looking for Politiet"; after reading, proposals wait in Politiet's review marked "From AI".
- [ ] With the news lane off, the run says the web searches are unavailable and uses the register only; switch the lane on (owner decision) → the first query is the agency's name × native drone words.
- [ ] "Write the Kundli" → a dated document under the Research card, every fact line citing a saved page; a line without a citation is not there.
- [ ] Switch the research assistant off in Settings › AI → Research now says so and does nothing. Set `agentMaxSteps` low in `ai_budget` → the run stops with "step cap".
- [ ] Research › Research runs lists every run with its steps and cost.

### P11 — AI quality loop

**Build**
- `src/modules/extraction/evals/`: case format (page text, tier, expected names, claims, stages, quotes) and a scoring runner (precision, recall, quotes found = 100%, overstated stages = 0).
- Kundli prompt gate: owner review of a trial run + automatic checks (every line cites a saved source_item, quotes found, no future-intent → Deployed).
- Go-live gate: `npm run eval:gate` compares a candidate prompt/model with the live one and fails CI if it scores lower. The result is stored with the version.
- Acceptance rate per source, claim type and prompt version. Auto-pause job (<70% for two weeks) + Slack alert; lead can resume.
- Origin filter on every list. Weekly "AI & collectors" report. Monthly drift-check job.

**Dogfood checklist**
- [ ] Run the gate with a deliberately worse prompt → it fails.
- [ ] Reject a proposal and add it to the test set as a new case.
- [ ] The weekly report shows acceptance, yield, cost per accepted claim and switches that are off.

### P11a — AI quality loop (owner decision 14, 2 Nov 2026)

**Built (2 Nov 2026)**: migration `20261102100000_p11a_ai_quality.sql` (S-local-23a).
- **Approval rate** by prompt version, fact type and source: view `v_ai_acceptance` (decided AI suggestions per week). Shown on **Settings › AI › Monitoring** (last 4 weeks) with the top rejection reason.
- **Auto-pause** (FR-AIC-10): `POST /api/jobs/ai-quality` (daily, job `ai_quality`). For a source or AI feature, the approval rate over `pauseAfterDays` (14) is checked against `pauseBelowAcceptance` (70%), with at least `pauseMinDecisions` (10, `ai_budget` v2) reviewed. If it is below, the switch goes off through `set_ai_switch` (the job may now call it, audited as `job`), an `ai_alert` is raised and Slack gets a line when `SLACK_ALERT_WEBHOOK_URL` is set. An approver resumes it with the switch in AI features and resolves the alert in Monitoring. Rule `extraction/rules/auto-pause.ts` (tested).
- **Drift check** (PRD 15.2): `POST /api/jobs/ai-drift` (monthly, job `ai_drift`) re-runs the test set on the live reader prompt. If it scores lower than recorded on any gate line, it raises a drift alert. The recorded score is not overwritten.
- **Kundli gate**: the Kundli writer now uses its own versioned prompt `prompts/kundli/v1.md` (step `kundli`, its switch respected). `npm run eval -- --step kundli [--prompt <id>]` writes one trial Kundli per test-set agency and runs the automatic checks (`rules/kundli-score.ts`, tested): every fact line cited, citations only to given pages, quoted words on the cited page, no "deployed" from future-intent words. `set_prompt_live` refuses a Kundli version until an admin clicks **Mark trial reviewed** (`mark_prompt_reviewed`) and the checks passed.
- **Gate**: `npm run eval:gate [-- --prompt <id>]`. The eval core moved to `extraction/server/eval.ts` (shared with the drift check). `set_prompt_live` now also refuses more invented dates than live.
- **Test set**: `scripts/dev/eval-add-case.ts <answer id> [--dry]` adds a reviewed page as a case: approved rows are expected, rejected ones are left out, and edited ones are listed to add by hand. It is marked "from review decisions (owner to spot-check)".
- **Origin filter** (FR-AIC-6): `OriginFilter` (`src/shared/ui/origin-filter.tsx`, `?origin=ai|import|manual`) on Inbox › Pending review and the account review screen. There, Accept all agreed acts only on what is shown.
- Shared: `src/shared/job-auth.ts` (constant-time `JOB_SECRET` check, used by the new routes), `src/shared/slack.ts`.
- **First drift result (2 Nov 2026, reader-v1, gpt-6-luna via the local proxy):** precision 0.244, recall 0.478, quotes found 100%, **9 overstated stages, 6 invented dates** on 17 pages, against the recorded 31 Oct score of 0.32 / 0.57 / 3 / 2. Same prompt, so the model behind the proxy changed or varies. This is what the drift alert is for; the next step is a reader-v2 draft run through `eval:gate`. While checking it, a flaw was fixed: `npm run eval` used to overwrite the live version's recorded score (the gate's baseline). It now only compares, and the 31 Oct baseline was restored.
- **Not done here:** the gold set is still 17 pages from 6 agencies. Growing it to the 30 audited agencies is the owner's audit work (PRD Phase 0), which `eval-add-case` speeds up. There is no CI (the folder is not a git repo), so the gate runs locally. Drift-check model calls are not recorded as `ai_run` cost; the job skips when the monthly budget is used. The claims list (`/signals`) has no page any more, so it got no filter.

**Dogfood checklist**
- [ ] Settings › AI › Monitoring shows the approval rate by prompt version, fact type and source, alerts, what is switched off and each live prompt's test-set score.
- [ ] Draft a worse reader prompt (delete the date rule) in Settings › AI › Prompts, then run `npm run eval:gate -- --prompt <id>`: GATE fail, and Make live refuses it.
- [ ] `npm run eval -- --step kundli`: each test-set agency gets a trial Kundli and the checks print. A Kundli draft cannot go live until **Mark trial reviewed** is clicked.
- [ ] Reject a few AI suggestions on one page, then `npx tsx --env-file=.env.local scripts/dev/eval-add-case.ts <answer id> --dry`: the case lists the approved rows only.
- [ ] Call `/api/jobs/ai-quality` (Bearer JOB_SECRET) after a source had ≥ 10 reviewed suggestions under 70% in 14 days: the source is switched off, an alert shows in Monitoring, and its switch says it was changed by the automatic pause. Switch it back on, then Resolve.
- [ ] Inbox › Pending review and an account's review screen: Source = AI shows only AI suggestions.

### P11b — Stale records, Priority accounts, Buying signals (owner decision 14, 2 Nov 2026)

**Built (2 Nov 2026)**: migration `20261102120000_p11b_stale_priority.sql` (S-local-23b), new module `recommendations`.
- **Rules in `rule_version`:** `recheck` (`employmentMonths` 12, `stageMonths` 12) and `priority` (`highSignalDays` 30, `mediumSignalDays` 90), read through `rule_param_int`. `v_dfr_account_profile.stage_stale` now reads `stageMonths`.
- **Stale records** (9.5, FR-CHAMP-6): view `v_stale_records` lists champions whose job was not verified within 12 months and Deployed stages with no recent evidence. It shows in Inbox › **Stale records**. A `nav_counts.stale` key was tried and removed again (`20261102141000`): it made the per-navigation count about 0.4 s slower and no screen used it.
- **The database agrees with 9.12:** `lead_gate` now refuses a champion whose job ended or was not verified recently (`employment_ended`, `not_verified_recently`), the same as `checkApproachable`.
- **Lead re-check** (FR-LOOP-6): an open lead shows **Flagged** with the reason (dock fact no longer Proven, champion lost, champion's job stale).
- **Buying signals:** view `v_account_timeline` reads accepted facts, AI suggestions pending review, tender notices, warm introductions, research runs and stale records. Only facts count as proof. It appears on the account page › **Buying signals** card.
- **Priority accounts** (Inbox, first section): **Priority** High / Medium / Low comes from the SCUBA tier, the qualification criteria and how recent the buying signals are (`rules/priority.ts`). Each row shows the latest buying signals with links, the Qualification ("Would qualify" / "N criteria missing") and one **Next best action** button that opens an existing screen (`rules/next-action.ts`). Low is counted, not shown.
- Researcher read tool `get_priority_accounts`.
- **Speed:** `v_account_timeline` over 90 days takes about 2 s on dev (most of it is `v_tender_list`). Priority accounts streams in its own Suspense, so the rest of the Inbox is not held up. It goes into the P12 performance pass.
- **Not done:** sampling (needs an owner decision); a daily re-check job (the views are live, so no job is needed); sorting the Leads page by Priority (it would make leads and recommendations import each other; the Inbox list is the ranked view); the `chat-v1` prompt does not name the new tool (a prompt change goes through the gate; the tool description is enough).

**Dogfood checklist**
- [ ] Inbox opens with **Priority accounts**: High first, each row with up to three buying signals (Fact / Pending review / Source: Integration), its Qualification and one Next best action. Clicking the button opens the right screen and changes nothing by itself.
- [ ] An account page shows **Buying signals**, newest first; a fact links to the fact, a pending suggestion to its source.
- [ ] Inbox › **Stale records** lists a contact whose job was never verified. Verify it on their page and it disappears.
- [ ] Qualify a lead whose champion's job was not verified in 12 months: it is refused with "not verified in the last 12 months".
- [ ] An open lead whose dock fact you contradict with a Primary source shows **Flagged** on the Leads page.
- [ ] Ask the Researcher "Which accounts should I work on?": it answers from the priority list and acts only through approval cards.

### P9e — Events: where our champions, leads and target accounts go (owner decision 15, 2 Nov 2026)

**Built (2 Nov 2026)**: migration `20261102140000_p9e_events.sql` (S-local-23c).
- **`/events`** (menu › Discovery): every event with plain counts across its editions: **Champions** (Tier 1 shown apart, FR-EVT-7), **Leads**, **Customers** (live CRM customers), **Target accounts attending** (Tier 1/2), **People**, and the **Next edition** (Expected / Confirmed). Sorted by Tier 1 champions, then champions, leads and target accounts. Each count opens the event page. The **Communities** tab ranks communities by current members the same way.
- **`/events/[id]`**: the editions, each with its status and **Attendees**: accounts there through their people (a speaker, panelist, attendee… at their current job) or as themselves (exhibitor, presenter, delegation, sponsor), badged Champion / Lead / Customer / Tier.
  - **Add next edition (expected)** creates next year's edition in the event's usual month (FR-EVT-5).
  - **Set dates** records the organiser's dates and marks it Confirmed.
  - **Add account** records an account at an edition from a saved page and words that are on it (checked like any proof). This is for exhibitor lists that name only the organisation.
- **Buying signals:** a person or account at an event appears on the account's timeline (origin Event).
- Researcher read tool `get_events`. `merge_account` re-points the new `event_presence`.
- **Not done, with reasons:**
  - AI event suggestions from pages (a reader `event` question): the test set has no audited event rows, so any reader version that adds them would lose precision and fail the gate by construction. It needs the owner to audit event cases first.
  - Event-site connectors: they use the page-list connector built in P9d.
  - Speaker/exhibitor CSV import: still open (FR-EVT-4). Today an event and a person's role come in through the person page (Add event from a saved page, P6a) and accounts through Add account here.

**Dogfood checklist**
- [ ] On a person's page, add an event from a saved speaker page (2025 edition), then the same event for 2026: `/events` shows one event, two editions; the event page lists them under each edition.
- [ ] Make that person a champion: the event's Champions count goes up (Tier 1 apart if the agency is Tier 1).
- [ ] On the event page, **Add account** with an exhibitor list you saved: wrong words are refused; the right words add it, and it shows under Attendees and in the account's Buying signals.
- [ ] **Add next edition (expected)** on an annual event: the new edition shows as Expected in its usual month; **Set dates** makes it Confirmed.
- [ ] Ask the Researcher "Which events should we attend?": it answers from the counts and links to Events.

---

## Stage E — Harden and polish

### P12 — V1 release hardening

**Build**
- Reports: weekly output, claim quality (precision sample, Contradicted count, stale stages, tier mix).
- Audit viewer (admin). Settings polish (jobs, switches, rule versions).
- Full RLS policy sweep. NFR-9 security checklist (auth on every page, webhook secret, service role server-only).
- Playwright AI-off end-to-end test (journey 6.2/6.6 → Ready brief), part of the release check.
- Performance: every list paged, under 1 s at G.8 volumes. Empty, loading and error states. Accessibility pass.
- V1-live gate from PRD section 18.

**Built (2 Nov 2026)**: migration `20261102180000_p12_rls_report.sql` (S-local-24); module `reports`; admin console. Full list and open items: [release-checklist.md](./release-checklist.md).
- **Reports** (`/reports`, menu footer): **Weekly output** (facts triaged, AI suggestions approved, leads qualified, briefs Ready per week; sent / replies / meetings "on hold"), **Claim quality** (sample precision "not measured: the sample review is not built", facts whose sources disagree, stale Deployed stages, tier mix), **AI and collectors** (reviewed and approval rate over 30 days, cost per approved suggestion, switches off, each feed's pages / with a fact / yield / cost).
- **Settings › Administration:** **Audit log** (approvers and admins, paged, by record type and changed-by), **Jobs** (each kill switch, last run, failures in 7 days), **Rule versions** (read only).
- **RLS sweep:** `rls_report()` + `tests/db/rls-sweep.test.ts` cover every table and view from the catalog. 83 relations clean.
- **NFR-9:** all 7 job routes use the constant-time `refuseJobCall` (`src/shared/job-auth.ts`, tested). `tests/security/client-imports.test.ts` checks that no `"use client"` file imports the admin client, server env, a server entry or `server-only` (135 files).
- **NFR-12:** `src/shared/paging.ts` (`selectAll`, `pageRange`; tested). Reads that asked for 2,000–10,000 rows were silently cut at 1,000 by PostgREST: Leads page, account watches, feeds, coverage, CRM sync, accounts "Group by parent", priority. They now page.
- **States:** `src/app/(app)/error.tsx` (Next 16 `retry`) and `loading.tsx` for every page.
- **AI-off end to end:** `npm run test:e2e` (`scripts/e2e/ai-off.ts`). All AI off → a Primary case-study page → Proven DJI dock fact → contact with a verified job and email → champion → Tier 1 → qualified lead → Champion Brief Ready, through the RPCs the screens call. Then a browser checks the Inbox says AI is off, the Leads page lists the lead, the brief says Ready, the account shows Qualified, and nothing errors. The switch is restored and the data removed.
- **Bugs this phase found and fixed:**
  - The Inbox's "AI is paused" line never showed: a bare `catch` swallowed Next's request-time signal.
  - Every page had a hydration mismatch from the Researcher panel: the panel now renders after mount.
  - `/tenders` tabs spilled past the page edge (TabNav → Tabs).
  - The P5 `nav_counts` DB test still expected the P5 key list.
  - The Inbox failed in the browser with "Could not load the inbox": P11a's `parseOriginFilter` lived in a `"use client"` file and a Server Component called it. It moved to `src/shared/ui/origin-filter-values.ts`.
  - The smoke only checked server HTML, so it missed this. `smoke:render` now also reads each page's rendered text for "Could not load" / "Something went wrong".
- **Not done:** axe accessibility scan (package not installed); CI wiring (no git repo); a second-person sample review for precision (PRD NFR-1, needs a decision on who samples).

**Dogfood checklist**
- [ ] `/reports`: the three tabs show numbers that match what you did this week; the on-hold and not-measured rows say so.
- [ ] Settings › Audit log: filter by "claim" and "AI": rows link to their records. A member is told only approvers and admins can read it.
- [ ] Settings › Jobs: switch `ai_quality` off and on; the switch shows who set it.
- [ ] `npm run test:e2e` passes with the dev server running.
- [ ] Walk through [release-checklist.md](./release-checklist.md) and decide the Open items (reader-v2, test-set size, news lane switches).
- [ ] A full week of the 6.7 routine run in the app.
- [ ] The AI-off E2E test passes.
- [ ] Every V1 acceptance criterion in PRD section 8 is ticked.

---

## V2 (not planned in detail)

Hand-offs (FR-HAND), V2 sources (grants, initiatives, GCC/US procurement, news), AI email drafts (FR-BRIEF-5), lead re-check (FR-LOOP-6), job-move detection, expected editions (FR-EVT-5), event/community ranking (FR-EVT-7), monthly "what works" report, MCP agent, read-only Voyager sync.### P6d — Foundations for account-first research (owner decision 10; plan `~/.claude/plans/okay-so-i-have-mellow-gizmo.md` step 1)

Built: dates true to the sources (S-local-12, `factWhen`, `grounding.ts`), edit a fact (`update_claim_fields`, locked fields), text in its box (two-line titles, the overflow guard in `smoke:render`), universe import + research status (S-local-13a/14), the agency review screen with proposals (S-local-13b, `/accounts/[id]/review`, To do › Agencies with changes).

**Truthful re-seed (1.6, 31 Oct 2026).** `scripts/seed/real/real-data.json` holds 18 agencies as **proposals** in the review screen's shape (121 answers, 23 people, after the audit removed 13 overstated rows), written from a full read of every page (`cache-pages.ts` caches the cleaned text with the app's own fetcher), checked by `check-drafts.ts` (words on the page with the app's quote check, value inside the words, stage wording, dates stated with a year, people named) and re-audited by an independent reader (OK / WRONG / NOT SUPPORTED / MISSED) before loading. `npm run seed:real` saves the pages, marks and matches the names and people, and loads every answer with `propose_answer` (origin import); no fact, champion, event or score is written. Dates only where a page states them with a year (Alberta "Launched on June 18, 2026", "dates back to May of 2024"; York "beginning in May 2026"; Medicine Hat "August 14, 2026"; Policía Nacional "San Fermín 2026"). Dropped from the old seed: publication-date and URL dates, a city taken from a venue, paraphrased sites and topics, BTP's "deployed" (a demonstration), the "Ronge" quote as proof for Rogne. Added: Politiet DJI Dock 3, "inntil 300 millioner kroner", stage expanded (the station counts stay as notes: the page counts stations with two boxes each); Hamburg DJI Dock 3 × 2, pilot, Sebastian Krause; NSW two roof ports at Moree Police Station as a note (drones counted in the future tense, no maker). Each agency's `notes[]` says what was left out and why.

**Dogfood checklist**
- [ ] To do › Agencies with changes lists the seeded agencies; opening one shows its proposals with the words highlighted and the page link.
- [ ] Accepting a dock + date group creates the fact with "since …"; a stage group with no date shows "seen in an article from …".
- [ ] A rejected answer is never proposed again (`npm run seed:real:remove` then `npm run seed:real` keeps it rejected).
- [ ] Editing a fact locks the field; Re-check score never overwrites it.
- [ ] No text leaves its box on any page at 1440 px and 390 px (`npm run smoke:render`).
- [ ] The universe CSV import creates "Not researched yet" agencies through the approve step.



> Open from P6d: `propose_answer` dedupes by account + field + value + page regardless of `group_key` (two docks counted 2 on one page collapse). Dedupe per group here.


**Built 31 Oct 2026.** `src/modules/extraction/rules/answer-schema.ts` (the one answer format, JSON Schema at `/imports/research/schema`) and `answer-check.ts` (the grounding checks, pure, table-tested: words on the page, value inside the words, stage wording, dates with a year, people named, a date needs its fact); `/imports/research` (Settings › Import research, module `imports`): pages saved through the app's fetcher, every answer checked, the agency's name marked and linked only when it already exists (else it waits in To do › New agencies), people matched by exact name, passing rows → `propose_answer` (origin import); refused rows listed with their reason and never stored. `scripts/seed/real/to-answer-sets.ts` turns the seed into this format: the six audited agencies import with zero refusals; a doctored file is refused row by row.

**Dogfood checklist**
- [ ] Settings › Import research › upload a file made with `npx tsx scripts/seed/real/to-answer-sets.ts out.json alberta-rcmp york`: both agencies show "Waiting for review" with their answers (already-proposed rows count, nothing doubles) and Open review works.
- [ ] Edit the file: change Alberta's date to 2026-07-01, add a dock site "Calgary" with the stage's words. Upload: both rows are listed as refused with the reason; nothing else changes.
- [ ] Put a new agency name in `account.nameWords` that is on the page but not in our universe: the set shows "Agency not matched yet", the name waits in To do › New agencies, and no agency or answer was created.
- [ ] A people row for a person we do not hold: refused "the person is not matched yet", the name waits in Match names; after matching, upload again and the row is proposed.
- [ ] The JSON Schema link downloads a schema that validates the example file.


### P10d — The Researcher chat (1 Nov 2026)

Owner: "the researcher does not even look like an AI agent … take a premade chat SDK and connect it to these tools." Plan: `~/.claude/plans/go-ahead-and-tellme-smooth-sun.md`.

**Built**
- Vercel AI SDK (`ai` 7, `@ai-sdk/react` 4, `@ai-sdk/openai-compatible` 3) over the same provider config; `scripts/dev/codex-proxy.ts` now streams and maps tool calls (local dev).
- Module `researcher`: route `POST /api/researcher` (session → 401, 10 turns a minute, AI switch `chat`, monthly budget, 12 steps, 0.5 USD tools per turn), prompt `chat-v1`, 16 tools that run at once (reads over your data, web search / site / news / tender register, open and save, read saved, read with AI, translate) and 11 write tools the model can only propose (add accounts, match a name, not relevant, approve / reject suggestions, start discovery, run a playbook incl. Kundli, qualify / disqualify, write the brief, research status).
- UI: the Researcher button in the top bar (⌘J) opens a side panel on every page (knows the account or page you are on); `/researcher` lists conversations and continues them. Tool cards show what it is doing and what it found with links; approval cards show exactly what will change and run the same server action as the screen on Approve.
- Also landed: English under non-English words on review cards and the page's AI card; the page translation card and "Translate to English" on the masthead; the reader takes the country from the website ending; an AI name with no country never auto-links; name and account blocks are country-scoped; "Add all shown" only takes names with a public-safety type (others pick a type on the row).

**Dogfood checklist (owner)**
1. On the Inbox press ⌘J, click "What is waiting in my Inbox?": a tool card, then the answer with links.
2. Ask "Find public-safety agencies with drone programmes in Norway": it plans, searches in Norwegian, opens pages; names appear in Match review.
3. Ask it to add the real agencies: an approval card lists them with type; Decline once (nothing changes), then Approve; the accounts exist with English names.
4. On an account with suggestions ask "go through its pending suggestions": an approve card lists the facts; Approve; the facts appear with their proof.
5. As a member ask for a discovery: the card refuses on Approve ("Only an approver or admin").
6. Close the tab mid-answer, open `/researcher`: the conversation is there.
7. Re-import the universe (Settings › Import agencies, `scripts/seed/universe-303.csv`) so national forces link instead of waiting.

**Firecrawl review (1 Nov 2026):** moved to the v2 API (country + location on search, PDFs capped at 40 pages, final URL after redirects, scrape as a visitor from the country, robots.txt asked before the fallback). Open for the owner: Firecrawl's `news` source could become the news lane (today Google News RSS, switched off under NFR-6).

**Dev:** `npx tsx --env-file=.env.local scripts/dev/try-researcher.ts "…"` runs one turn as the DB-test approver; `scripts/dev/reseed-prompts.ts` copies changed prompt files into the dev project's live rows.

## V7 (10 Nov 2026)

Source plan: [v7-build-plan.md](./v7-build-plan.md). Phase breakdown: `~/.claude/plans/read-the-v7-plan-nested-hamming.md`. Owner decisions: CLAUDE.md decision 18, rules 9.2, 9.5, 9.6, 9.12, 9.14, 9.15.

Order fixes against the source plan: the account Procurement tab ships in V7-2 with tenders and bids only (country sections join in V7-5); saved views ship in V7-2, "Add to campaign" in V7-8; the evidence rename (S-local-41) lands in V7-1 before any V7 screen reads the labels; `messaging_cell` and `market_report` are created in V7-5.

Every V7 phase ends with the standard exit gate (`npm run check`, `npm run smoke:render`, migrations on dev + `db:types` + `test:db`, module docs) and the owner's dogfood sign-off before the next one.

| Phase | Builds | Schema | Done when |
| --- | --- | --- | --- |
| V7-0 | Decisions, docs, S-local drafts | — | Owner approves the drafts needed for V7-1 / V7-2 |
| V7-1 | 1a kit + `/settings/kit`; 1b shell (sidebar, top bar, Scope menu, Researcher drawer ⌘J, `/dashboard` placeholder); 1c `(legacy)` group + Other pages + light `globals.css`; 1d evidence rename | S-local-41 | Every existing page renders; kit passes 44px / contrast |
| V7-2 | 2a Accounts list; 2b account record + `/kundli`; 2c Contacts | S-local-33, 37 | Norwegian Police Service record matches the V7 boards |
| V7-3 | Signals list + drawer, bid section, bell, Watch | S-local-35, 36 | Signal priority parity test passes |
| V7-4 | Leads list, Qualify modal, board | S-local-34 | Board column parity test passes |
| V7-5 | 5a Countries + country record; 5b loader to proposals; 5c messaging matrix + reports | S-local-31, 32 (+ messaging_cell, market_report) | Belgium and Norway profiles reviewed |
| V7-6 | Events list, series, edition (6 tabs) | S-local-38 | Event ROI shows for a past edition |
| V7-7 | Review queue (5 tabs), Add page, Settings (AI, sources tree, members) | S-local-40 | Review flow works with AI off |
| V7-8 | Campaigns + wizard, Playbooks, Resources | S-local-39 | Launch blocked with all checks shown |
| V7-9 | Dashboard KPIs + widgets | — | Only reviewed data counts |
| V7-10 | 10a account_brief + citation validator; 10b signal / contact summaries; 10c country / event; 10d personal fields + reader v4 | cache tables | Eval gate per step |
| V7-11 | 11a restyle hidden pages; 11b remove Blade; 11c smoke 1440/390, click-through, checklist | — | No Blade imports left |

## O1: the outreach tracker in the app (owner decision 32, 27 Nov 2026)

Plan: `~/.claude/plans/okay-i-want-you-zany-taco-of-ed26c2b7-5fcf-4cf4-9120-1387f5fe9ade.md`. Each step ends with `npm run check` and `npm run smoke:render`; the owner signs off before the next.

1. Docs: decision 32, S-local-120 / 121, this section.
2. Removal: Campaigns, Playbooks, Resources, the messaging matrix, the AI `personal_fields` step; S-local-120 written (not applied).
3. Schema and rules: S-local-121, `outreach/rules` ports with tests; both migrations tried on a throw-away database, then `db:push` to dev and `db:types`.
4. Screens: Outreach › Tasks, Accounts, Activity, Map; the account's Outreach tab; Add to outreach (record, list bulk bar, SSP popup); New account and Add person forms; Leads "In outreach".
5. Gmail: OAuth, sync lane + job route, link / unlink, reader, send with the EU/EEA and suppression guards.
6. MCP outreach tools; `tracker.mjs` on MCP.
7. Import the old tracker (dry run, decisions, write); dogfood; retire the old project.

