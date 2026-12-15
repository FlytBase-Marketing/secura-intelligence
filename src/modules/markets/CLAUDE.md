# Module: markets

**Purpose:** Markets and Countries (V7-5, owner decisions 10 Nov 2026, `docs/v7-build-plan.md`): which countries to work first (rule 9.14 country priority), each country's profile facts with quotes (basics, who decides, money bands, thresholds, procurement, buying window, flight rules, rules on Chinese drones), frameworks, docks by maker, competitors, resellers, the country's sources, and the market reports.

**Screen words:** copied from the V7 boards (`V7_Markets`, `V7_MarketsReports`, `V7_Country*`); vocabularies in `rules/vocab.ts`. Never coin a label.

**FR / rules:** rule 9.14 (`docs/rules.md`), S-local-31, S-local-32, S-local-40 (`market_report` only), S-local-30 (a dock counts only where its fact is), FR-SIG-6 (quote or nothing), FR-SIG-8 (rejection codes).

**Tables owned:** `country` (iso2 pk, `id` uuid for the audit log, EU/EEA, languages, `priority_override` + reason/by/at), `country_fact` (section, label, fact, means_for_us, who_decides for money bands, rule_level + covers_police_fire for rules that can block DJI docks, `source_item_id` + quote, status proposed/accepted/rejected + reject_reason, captured_via manual/ai_extract/import), `framework` (who can buy, value, term, holders, page + quote, status), `market_report` (name, covers, version, built_at, file in the private bucket `market-reports`, status ready/proposed, changes_md). Views `v_country_market` (per country counts + `computed_priority`), `v_country_resellers`. `account.kind` gains `reseller`; `account_relationship.rel_type` gains `resells_in` / `resells_for` (table owned by accounts). `rule_version 'country_priority'` (`highMinVerifiedDji` 2, `mediumMinDji` 1). Migration `20261110190000_s_local_31_32_markets.sql`. (`messaging_cell`, the V7-5c messaging matrix, was removed with the playbooks by S-local-120, owner decision 32, 27 Nov 2026.)

**RPCs:** `propose_country_fact` and `add_framework` (`evidence.write`; idempotent on country + section/name + page), `decide_country_fact` / `decide_framework` (`country.decide`: approver, admin; a rejection needs a reason code), `set_country_priority` (`country.decide`, reason required; null clears), `upsert_country` (`country.manage`: admin), `record_market_report` (proposed: `evidence.write`; ready: service role or `rules.manage`). All audited.

**Allowed imports:** `@/shared/*`, `@/modules/extraction` (`checkQuote`, types), `@/modules/extraction/server` (`readSnapshot`, in actions), `@/modules/accounts` (`AGENCY_TYPE_LABELS`). Others import `@/modules/markets` (rules, vocab, `MarketsLoading`) or `@/modules/markets/server` (panels, `CountryProcurementPanel({countryCode})` for the account Procurement tab, `marketsCsv`, queries).

**Rules (never break):**
- A country fact counts only once accepted. Proposals show "Pending review"; rejected rows are not shown.
- Every fact and framework has a saved page and a quote that is on its saved text. The app checks it (`checkQuote`) before the RPC; SQL cannot read snapshots.
- Docks: each account counts once by its strongest proof (DJI Verified > DJI not Verified > competitor > maker not named), only at the account holding the fact; hand-set Verified counts and is labelled. Same in `rules/country-priority.ts` (`dockClassOf`) and the view.
- A binding rule (restriction or ban) blocks High only when a person accepted it as covering police or fire; a ban that covers them also blocks Medium.
- The loader writes proposals only (`captured_via 'import'`); nothing is accepted automatically.

**Pure rules (tests next to them):** `countryPriority`, `effectivePriority`, `priorityBucket`, `dockClassOf`, `countryPriorityWhy` (`rules/country-priority.test.ts`); `findQuoteOnPage` (`rules/quote-find.test.ts`, checker injected so scripts can load it).

**Routes:** `/markets` (Countries: quick views, TileMap, table, Export → `/markets/export`, Set priority by hand), `/markets/reports` (+ `/markets/reports/[id]` opens the file by a signed link), `/countries/[cc]` + `/procurement`, `/flight-rules`, `/market`, `/sources`.

**Loader:** `npx tsx --env-file=.env.local scripts/research/load-country-facts.ts --dry` then without `--dry` (as the DB-test approver). Report generator: `scripts/research/report-eu/run.sh` step 6 uploads a Ready version (`report-eu/upload.mts`).

**Verify:** `npx vitest run src/modules/markets`; DB `RUN_DB_TESTS=1 npx vitest run tests/db/v7-markets.test.ts` (RLS, role refusals, TS ↔ view parity, scenario on test codes QX / QY); smoke paths in `scripts/smoke/render.ts`.

**Remediation plan Phase 2 (19 Nov 2026):** `getDockAccounts` throws when its stage or parent read fails, and the open dock tenders throw when the superseded check fails (were: rows shown with blanks).

**Remediation plan Phase 5 item 6 (19 Nov 2026, owner-approved labels):** Who decides → **Approvers**; What it means for us → **Next step** (docks table) / **Implications** (Add a fact); Who can buy → **Eligible buyers**; Holders → **Suppliers**; What the sources say → **Brands**; "Also used" has no heading. Add a fact / Add framework take the saved page's **web address** (or a Pages link), never an id: `pageIdOf` finds the newest saved copy by `normalizeUrl` (imports `@/modules/evidence`, client-safe entry).

**Decision 30 (23 Nov 2026):** Markets › Countries is the kit table pattern: Country frozen with the region as `CellSub`; columns Country, Priority, Accounts, Accounts with a dock, Verified DJI, Maker not named, Competitor, Open dock tenders, Rules on Chinese drones (counts right-aligned; the DFR/SSP tab uses the `dfr_`/`ssp_` counts via `getCountryMarket(segment)`). URL sorting (`?sort=&dir=`), default Accounts with a dock (ties keep Priority order). The Why text left the table: it is on the country record's status line and in the CSV export. Reports: first column frozen.
