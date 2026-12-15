/**
 * Which tools the MCP server offers (S-local-111). Pure.
 * The MCP server reuses the Researcher's read tools (same queries as the screens, CRM removed, outputs capped) and
 * adds `list_accounts` for paging through every account. It offers reads only: no radar searches (paid, and they save
 * pages), no AI jobs (read_page, translate_page), no skill installs, no record changes.
 */
export const MCP_RESEARCHER_TOOLS = [
  "search_accounts",
  "get_account",
  "count_accounts",
  "get_markets",
  "get_signals",
  "get_contacts",
  "get_leads",
  "get_priority_accounts",
  "get_events",
  "get_tenders",
  "get_waivers",
  "search_database",
  "read_search_result",
  "get_page",
  "read_saved",
  "get_history",
  "get_inbox",
  "get_review",
  "get_outreach",
  "get_run",
  "plan_region",
  "list_radar_sources",
] as const;

export const MCP_OWN_TOOLS = ["list_accounts", "get_outreach_account", "get_outreach_report"] as const;

/**
 * Owner decision 32 (O1 step 6): the only record-changing tools the MCP server offers. Each calls an outreach RPC as
 * the key's owner with source 'ai_agent' (audited). Nothing is sent, nothing is deleted.
 */
export const MCP_OUTREACH_WRITE_TOOLS = [
  "outreach_add_accounts",
  "outreach_log_touch",
  "outreach_update_touch",
  "outreach_set_next_step",
  "outreach_finish_next_step",
  "outreach_mark_handled",
  "outreach_move_card",
  "outreach_close_account",
  "outreach_reopen_account",
  "outreach_link_accounts",
  "outreach_add_contact",
] as const;

export const MCP_TOOLS = [...MCP_RESEARCHER_TOOLS, ...MCP_OWN_TOOLS, ...MCP_OUTREACH_WRITE_TOOLS] as const;
export type McpToolName = (typeof MCP_TOOLS)[number];

/** Tools the MCP server never offers, whatever the Researcher adds later. Checked by the test. */
export const MCP_NEVER = /^(radar_|run_radar_feed$|read_page$|translate_page$|save_skill$|preview_skill_file$|add_|approve_|reject_|create_|link_|dismiss_|set_|qualify_|disqualify_|decide_|start_|run_playbook$|write_)/;

/** What every agent reads first (MCP `instructions`). Words are the app's own (glossary, rules 9.1, 9.2, 9.12). */
export const MCP_INSTRUCTIONS = [
  "Secura Marketing Intelligence: FlytBase Secura's research CRM for public-safety drone-in-a-box (DFR) and private security (SSP) sales.",
  "Read only, except the outreach_* tools: they log outreach a person already did, set next steps and move board cards, as the key's owner (audited as the agent). Nothing is ever sent. You see what the key's owner sees in the app; customer and CRM data is never included.",
  "Outreach: get_outreach (or get_outreach_report) for every account in outreach; get_outreach_account for one account's people, routes and activities with their ids.",
  "Which tool: numbers and comparisons → count_accounts, get_markets (never count from search results). One account → search_accounts then get_account. Walk every account → list_accounts (page by page). Free text across pages, facts, events and tenders → search_database then read_search_result.",
  "Evidence words: Verified (one Primary or Strong source), Likely, Single weak source, Sources disagree. Only Verified facts count as proof.",
  "MQL (marketing qualified lead) = a Verified DJI dock_deployment fact + a Champion or Decision maker whose job is verified within 12 months + Tier 1 or 2.",
  "Stage words: 'will', 'plans to' are Intent, never Deployed. A fact's event date exists only when the page states it; otherwise say 'seen in an article from <date>'.",
  "Every row carries an href into the app; give it to the person so they can check the proof.",
].join("\n");

/** Relative app links (`/accounts/…`) in a tool output become full addresses an agent can hand to a person. */
export function absoluteLinks<T>(value: T, origin: string): T {
  const base = origin.replace(/\/+$/, "");
  const walk = (v: unknown, key: string | null): unknown => {
    if (typeof v === "string") return key !== null && /^(href|url)$/i.test(key) && v.startsWith("/") && !v.startsWith("//") ? `${base}${v}` : v;
    if (Array.isArray(v)) return v.map((x) => walk(x, null));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, walk(x, k)]));
    return v;
  };
  return walk(value, null) as T;
}
