# outreach: spec

Owner decision 32 (27 Nov 2026). Full plan in `~/.claude/plans/okay-i-want-you-zany-taco-of-ed26c2b7-5fcf-4cf4-9120-1387f5fe9ade.md`.

| ID | Requirement | State |
| --- | --- | --- |
| NFR-5 | No email to an EU/EEA account before a recorded GDPR sign-off | sign-off screen kept; rule `rules/send-guard.ts` (tested); used by sending in O1 step 5 |
| O1-2 | Remove Campaigns, Playbooks, Resources, the messaging matrix, the AI `personal_fields` step | done in code; S-local-120 (`20261215000000`) tried on a throw-away database |
| O1-3 | Tracker schema (S-local-121, `20261215010000`), status / next step / cadence rules | built and tried on a throw-away database (`tests/db/s-local-121-outreach.test.ts` passes there); `rules/status.ts`, `account-type.ts`, `send-guard.ts`, `vocab.ts` with tests; waiting for the owner's OK to apply to dev |
| O1-4 | Tasks, Accounts, Activity, Map; account Outreach tab; Add to outreach; New account and Add person forms | built 15 Dec 2026: Board (`/outreach`), Tasks, Accounts, Activity (`/outreach/activity`, Export CSV), Map (`/outreach/map`, shapes `public/outreach/world.json`, Natural Earth, public domain), the account Outreach tab, Add to outreach (account header, Accounts bulk bar, SSP popup), New account and Add person (team note → mention → create, `server/add-records.ts`) |
| O1-5 | Gmail: connect, sync, link, read, send (hand-typed) | built 15 Dec 2026, not tried against Google yet (needs the OAuth client): `server/gmail/` (crypto, client, oauth, sync, actions), routes `/api/outreach/gmail/connect` and `/callback`, job `/api/jobs/gmail-sync` and radar lane `gmail` (10 min), Settings › Email, Email threads on the account tab; pure parts `rules/gmail-mime.ts`, `rules/gmail-read.ts` tested |
| O1-6 | MCP outreach tools | built 15 Dec 2026: `get_outreach` = the tracker report (`server/report.ts`), `get_outreach_account`, `get_outreach_report`, writes `outreach_*` (mcp/rules/tools.ts MCP_OUTREACH_WRITE_TOOLS, source ai_agent); `~/.openclaw/workspace/outreach-tracker/tracker.mjs` rewritten on them (old CLI kept as tracker-v1.mjs) |
| O1-7 | Import the old tracker | script `scripts/outreach/import-tracker.mts` (dry run by default, decisions file, `--write --as <email>`); dry run 15 Dec 2026: 15 accounts (12 by Secura id, 3 by suggested match), 30 activities, 4 links, 10 contacts to add by hand; waiting for the owner's OK to write |

## Screens (words in `src/shared/ui/words-outreach.ts`)

- Outreach › Board (`/outreach`, S-local-123): six columns (Target list, Outreach sent, Replied, Meeting set, Converted, Dead), one card per account; drag or Move on the card; `ui/board.tsx`, rule `rules/board-stage.ts`. Tasks moved to `/outreach/tasks`.

- `server/queries.ts` › `getOutreachBoard()` loads every tracked account with activities, steps, routes and contacts and runs `rules/status.ts`; `getAccountOutreach(id)` does the same for one account.
- `server/panels.tsx`: `OutreachTasksPanel`, `OutreachAccountsPanel`, `AccountOutreachTab`, `AccountOutreachHeaderAction`; next-step sentences from the rule's codes (`nextStepText`).
- `server/actions.ts`: one server action per RPC; `ui/outreach-actions.tsx`: the dialogs.

## Rules (pure, `rules/`)

- `status.ts`: port of the tracker's `status.js`. `deriveAccount` → status (reply, not_contacted, waiting, due, sequence_finished, closed), stage (new, attempted, connected, meeting_booked, closed), flag, follow-up date; `nextStep` → one coded next step; `metrics` → Next step coverage and On-time rate. Params `rule_version 'outreach'` (`DEFAULT_OUTREACH_PARAMS`: first touch 3 days, cadence 3/5/7/14, recycle 90).
- `account-type.ts`: public_safety / private_security / vendor / partner from segment, kind and the partner row (never stored).
- `send-guard.ts`: refuses no recipient, EU/EEA without the GDPR sign-off, a suppressed account, a suppressed recipient.
- `vocab.ts`: closed lists; `vocab.test.ts` checks they equal the SQL CHECK lists.

## Data (S-local-121)

Tables: `outreach_account`, `outreach_touch`, `outreach_next_step`, `outreach_route`, `outreach_contact`, `gmail_connection`, `gmail_thread`. Views: `v_account_last_contact`, `v_person_last_contact` (logged outbound touches); `v_lead_standing.in_campaign` = a logged outbound touch.
RPCs (authenticated, `outreach.write`, Auto-accept user refused, `p_source` ui | ai_agent, audited): `outreach_add_accounts`, `outreach_update_account`, `outreach_close_account`, `outreach_reopen_account`, `outreach_remove_account`, `outreach_save_touch`, `outreach_void_touch`, `outreach_mark_handled`, `outreach_save_next_step`, `outreach_finish_next_step`, `outreach_save_route`, `outreach_end_route`, `outreach_save_contact_details`, `gmail_link_thread`, `gmail_unlink_thread`, `gmail_set_auto_pickup`. Service role only: `gmail_save_connection`, `gmail_disconnect`, `gmail_sync_thread`, `gmail_auto_link_thread`, `gmail_record_sync`.

Known tracker behaviour kept as it is: an inbound touch with no outbound touch before it leaves the account "not contacted".
