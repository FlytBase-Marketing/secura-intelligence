# Module: outreach

**Purpose:** the outreach tracker (owner decision 32, 27 Nov 2026): tracked accounts, touches, next steps, partner routes and Gmail threads, built from `~/.openclaw/workspace/outreach-tracker`. Plan: `~/.claude/plans/okay-i-want-you-zany-taco-of-ed26c2b7-5fcf-4cf4-9120-1387f5fe9ade.md`, phase O1 in `docs/build-phases.md`.

**State (15 Dec 2026):** S-local-120/121/123 applied to dev. Screens: Board, Tasks, Accounts, Activity, Map, account Outreach tab (with Email threads), Settings › Email. Gmail code is in (`server/gmail/`) but untested against Google until the OAuth client is added. MCP outreach tools and the import script are in. See `spec.md`.

**Tables owned:** `compliance_signoff`. From S-local-121: `outreach_account`, `outreach_touch`, `outreach_next_step`, `outreach_route`, `outreach_contact`, `gmail_connection`, `gmail_thread`.

**RPCs:** `record_compliance_signoff` (admin, `compliance.signoff`); the `outreach_*` and `gmail_*` RPCs of S-local-121 (listed in `spec.md`). SQL twin of `rules/eu-eea.ts`: `public.is_eu_eea()`.

**Allowed imports:** `@/shared/*`, `@/modules/admin/server` (`getCurrentAppUser`, `listAppUsers`), `@/modules/accounts` (kinds, types, labels), `@/modules/evidence/server` (`saveTextSource`, `addMention` for New account / Add person). Reads `account`, `employment`, `person`, `person_email` and `partner` through Supabase joins (read only).

**Screens:** Outreach › Tasks (`/outreach`), Outreach › Accounts (`/outreach/accounts`), the account record's Outreach tab and header button, Add to outreach in the Accounts bulk bar; Settings › GDPR sign-off (`ComplianceSettingsPanel`).

**Never:** automated sending; email content in an AI prompt, the search index or the Researcher; a Gmail token outside the server (encrypted at rest, `GMAIL_TOKEN_KEY`); reading another person's mailbox.

**Verify:** `npx vitest run src/modules/outreach`; `RUN_DB_TESTS=1 npx vitest run tests/db/s-local-121-outreach.test.ts`.
