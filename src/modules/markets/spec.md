# markets: spec (V7-5)

| Item | Source | Where |
| --- | --- | --- |
| Country priority High / Medium / Low, hand-set wins, computed stays visible | Rule 9.14, owner decision 4 | `rules/country-priority.ts`, `v_country_market`, `set_country_priority` |
| Countries, profile facts with quotes, frameworks | S-local-31 | `country`, `country_fact`, `framework`, RPCs |
| Resellers and competitors | S-local-32 | `account.kind 'reseller'`, `resells_in` / `resells_for`, `v_country_resellers`; competitors from `dock_deployment` vendors |
| Market reports | S-local-40 (market_report part) | `market_report`, bucket `market-reports`, `record_market_report`, Reports tab |
| Open dock tenders | V7-5 | `register_record` tender, lifecycle early/open, deadline not passed, dock words, not superseded |
| Sources tab | V7-5 (S-local-40 source tree is V7-7) | `v_feed_health` filtered by country + pages behind the facts |
| Messaging matrix | S-local-39 (`messaging_cell`) | **removed** 27 Nov 2026 (S-local-120, owner decision 32) |

Screens: `V7_Markets`, `V7_MarketsReports`, `V7_CountryNO*`, `V7_CountryBE*`.

Known gaps: the AI Summary (`country_summary`, another phase) shows "Not written yet"; "Accounts that can call off" and "Missing data" on the Procurement board need framework → account links not yet modelled; "Research this country" opens `/researcher?ask=…` (the Researcher does not read `ask` yet).
