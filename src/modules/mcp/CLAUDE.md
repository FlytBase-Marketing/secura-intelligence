# Module: mcp

**Purpose:** the MCP server (S-local-111, owner 23 Nov 2026): colleagues connect their own agents (Claude Code, Cursor, Claude Desktop, Codex, scripts) to the app's data at `/api/mcp` with a personal API key made in **Settings › API keys**. Read only, except the outreach tools (owner decision 32, `MCP_OUTREACH_WRITE_TOOLS`, `server/outreach-tools.ts`): they log outreach a person already did, set next steps and move board cards through the outreach RPCs as the key's owner, audited as `ai_agent`; nothing is sent or deleted. Every account the key's owner can see; only active flytbase.com members.

**Tables owned (S-local-111, `20261123030000_s_local_111_mcp_api_keys.sql`):** `mcp_api_key`, `mcp_request`; RPCs `create_mcp_api_key`, `revoke_mcp_api_key` (people, audited), `resolve_mcp_api_key`, `log_mcp_request` (service role only); `job_switch` row `mcp`.

**Allowed imports:** `@/shared/*`; `@/modules/researcher` (`compact`, `withoutCrm`, tool-name lists), `@/modules/researcher/server` (`researcherTools`), `@/modules/accounts` + `/server` (`listAccounts`, `parseAccountListParams`, `AGENCY_TYPES`), `@/modules/claims` (`DFR_STAGES`), `@/modules/admin/server` (`listAppUsers`).

**How a call runs**
1. `server/auth.ts`: `Authorization: Bearer smi_…` → sha256 → `resolve_mcp_api_key` (not revoked, not expired, owner active, email on `allowed_email_domain()`); `mcp` switch off → 503; 60 calls a minute per key → 429.
2. `server/session.ts`: the owner's own Supabase session. The service role makes an Auth admin magic-link token (no email sent), verified into a normal session (ES256, access-token hook claims); kept in memory per person, opened again after 45 minutes. The service role never reads data for the caller.
3. `server/mcp-server.ts`: a stateless `McpServer` per request (`WebStandardStreamableHTTPServerTransport`, JSON responses; GET/DELETE → 405). Tools run inside `runAsSessionClient` (`src/shared/supabase/server.ts`), so every `createClient()` returns the owner's client: module reads, `requireUser()`, `authorize()` and RLS are unchanged.
4. Tools: the Researcher's read tools listed in `rules/tools.ts` (`MCP_RESEARCHER_TOOLS`; their own `run()` strips CRM data and caps output) + `list_accounts` (paged, ≤ 100 a page). Never radar, AI jobs, skill writes or record changes (`MCP_NEVER`, tested). App links become full addresses (`absoluteLinks`). Each call → `mcp_request`.

**UI (Settings › API keys, `/settings/api-keys`):** Create API key (Name, Expiration 30 days / 90 days / 1 year / No expiration; the key shown once), the API keys table (Key prefix, Owner for admins, Created, Last used, Expires "Never", Status, Calls (30 days), Revoke), Connect (server address + Prompt / Claude Code / Cursor / Claude Desktop tabs; the Prompt lets an agent set itself up, `ui/connect-snippets.ts`), the tool list.

**Never:** store or log a plain key; offer a tool that writes, costs money or runs AI; send CRM data; let a key outlive its owner's sign-in.

**Verify:** `npx vitest run src/modules/mcp`; `RUN_DB_TESTS=1 npx vitest run tests/db/s-local-111-mcp-api-keys.test.ts`; with the app running: `MCP_BASE=http://localhost:3000 RUN_DB_TESTS=1 npx tsx --env-file=.env.local --import ./scripts/seed/real/register.mjs scripts/dev/try-mcp.mts` (no key / unknown key 401, initialize, tools/list, count_accounts BE = Markets, list_accounts, no CRM keys, calls logged, revoked 401).

**Later (phase 2):** OAuth sign-in for Claude.ai and ChatGPT web connectors (they can't send a header).
