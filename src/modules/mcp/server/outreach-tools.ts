import "server-only";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { CLOSE_REASONS, ROUTE_TYPES, TOUCH_CHANNELS, TOUCH_OUTCOMES } from "@/modules/outreach";
import { outreachAccountReport, outreachReport } from "@/modules/outreach/server";
import { compact } from "@/modules/researcher";
import type { ToolOutput } from "@/modules/researcher/server";
import { createClient } from "@/shared/supabase/server";

/**
 * Outreach tools on the MCP server (owner decision 32, O1 step 6). Reads: the tracker report and one account. Writes:
 * a narrow set (MCP_OUTREACH_WRITE_TOOLS) that call the same RPCs as the screens, as the key's owner under RLS, with
 * source 'ai_agent' so the audit log shows the agent. No sending, no deleting, no other record changes; the
 * Researcher chat does not get these.
 */
type Run = (tool: string, input: unknown, fn: () => Promise<{ out: ToolOutput; rows: number | null }>) => Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }>;

const uuid = z.uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("YYYY-MM-DD");
const READ = { readOnlyHint: true, openWorldHint: false } as const;
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } as const;

async function rpc(name: string, args: Record<string, unknown>, done: string): Promise<{ out: ToolOutput; rows: number | null }> {
  const db = await createClient();
  const { data, error } = await (db.rpc as unknown as (n: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string; code?: string } | null }>)(name, args);
  if (error) return { out: { ok: false, summary: `${done} failed: ${error.message}` }, rows: null };
  return { out: { ok: true, summary: done, data: { result: data ?? null } }, rows: 1 };
}

const touchFields = {
  accountId: uuid.describe("The account contacted (a partner or vendor when you reached the target through them)"),
  touchedOn: day,
  channel: z.enum(TOUCH_CHANNELS),
  direction: z.enum(["out", "in"]).default("out"),
  outcome: z.enum(TOUCH_OUTCOMES).default("no_reply"),
  personId: uuid.optional().describe("The contact (person id from get_outreach_account)"),
  alsoCountsFor: z.array(uuid).max(50).optional().describe("Accounts this activity was about (when contacting a partner or vendor about them)"),
  viaAccountId: uuid.optional().describe("A partner that now handles the conversation"),
  doneByName: z.string().max(80).optional().describe("A teammate who did it, by name"),
  eventName: z.string().max(200).optional(),
  nextFollowup: day.optional().describe("Overrides the cadence date for the next follow-up"),
  notes: z.string().max(2000).optional(),
};

const toFields = (i: Partial<Record<keyof typeof touchFields, unknown>>) => {
  const f: Record<string, unknown> = {};
  const map: Record<string, string> = {
    accountId: "account_id",
    touchedOn: "touched_on",
    channel: "channel",
    direction: "direction",
    outcome: "outcome",
    personId: "person_id",
    alsoCountsFor: "about_account_ids",
    viaAccountId: "via_account_id",
    doneByName: "done_by_name",
    eventName: "event_name",
    nextFollowup: "next_followup",
    notes: "notes",
  };
  for (const [k, v] of Object.entries(i)) if (v !== undefined && map[k]) f[map[k] as string] = v;
  return f;
};

export function registerOutreachTools(server: McpServer, run: Run) {
  server.registerTool(
    "get_outreach_account",
    { description: "One account in outreach: board column, status, next step, people (with person ids), partner routes and every activity, newest first.", inputSchema: z.object({ accountId: uuid }), annotations: READ },
    async (input) =>
      run("get_outreach_account", input, async () => {
        const r = await outreachAccountReport(input.accountId);
        if (!r) return { out: { ok: false, summary: "This account is not in outreach. Use outreach_add_accounts first." }, rows: 0 };
        return { out: { ok: true, summary: `${r.name}: ${r.board}, ${r.status}.`, data: compact(r, { maxRows: 200, maxString: 600 }) }, rows: r.activities.length };
      }),
  );

  server.registerTool(
    "outreach_add_accounts",
    { description: "Add app accounts to outreach (Target list). Safe to repeat. Up to 200 ids.", inputSchema: z.object({ accountIds: z.array(uuid).min(1).max(200), qualifiedOn: day.optional() }), annotations: WRITE },
    async (i) => run("outreach_add_accounts", i, () => rpc("outreach_add_accounts", { p_account_ids: i.accountIds, p_qualified_on: i.qualifiedOn ?? null, p_source: "ai_agent" }, "Added to outreach")),
  );

  server.registerTool(
    "outreach_log_touch",
    { description: "Log one activity (email, LinkedIn, call, meeting, event, other) that a person already did. Nothing is sent.", inputSchema: z.object(touchFields), annotations: WRITE },
    async (i) => run("outreach_log_touch", i, () => rpc("outreach_save_touch", { p_id: null, p_fields: toFields(i), p_source: "ai_agent" }, "Activity logged")),
  );

  server.registerTool(
    "outreach_update_touch",
    {
      description: "Correct a logged activity (only the fields given change; the row is marked edited so Gmail sync never overwrites it).",
      inputSchema: z.object({ touchId: uuid, ...Object.fromEntries(Object.entries(touchFields).map(([k, v]) => [k, (v as z.ZodType).optional()])) }),
      annotations: WRITE,
    },
    async (i) => {
      const { touchId, ...rest } = i as { touchId: string } & Record<string, unknown>;
      return run("outreach_update_touch", i, () => rpc("outreach_save_touch", { p_id: touchId, p_fields: toFields(rest), p_source: "ai_agent" }, "Activity updated"));
    },
  );

  server.registerTool(
    "outreach_set_next_step",
    { description: "Set the account's next step (replaces the cadence date until done or cleared).", inputSchema: z.object({ accountId: uuid, action: z.string().min(1).max(300), dueOn: day, ownerUserId: uuid.optional(), ownerName: z.string().max(80).optional() }), annotations: WRITE },
    async (i) =>
      run("outreach_set_next_step", i, () =>
        rpc("outreach_save_next_step", { p_account_id: i.accountId, p_action: i.action, p_due_on: i.dueOn, p_owner_user_id: i.ownerUserId ?? null, p_owner_name: i.ownerName ?? null, p_source: "ai_agent" }, "Next step saved"),
      ),
  );

  server.registerTool(
    "outreach_finish_next_step",
    { description: "Finish the open next step: done (optionally with the activity that did it) or clear.", inputSchema: z.object({ accountId: uuid, mode: z.enum(["done", "clear"]), touchId: uuid.optional() }), annotations: WRITE },
    async (i) => run("outreach_finish_next_step", i, () => rpc("outreach_finish_next_step", { p_account_id: i.accountId, p_mode: i.mode, p_touch_id: i.touchId ?? null, p_source: "ai_agent" }, "Next step finished")),
  );

  server.registerTool(
    "outreach_mark_handled",
    { description: "Mark every waiting reply of the account as done.", inputSchema: z.object({ accountId: uuid }), annotations: WRITE },
    async (i) => run("outreach_mark_handled", i, () => rpc("outreach_mark_handled", { p_account_id: i.accountId, p_source: "ai_agent" }, "Replies marked as done")),
  );

  server.registerTool(
    "outreach_move_card",
    {
      description: "Move the account on the Outreach board: target, sent, replied, meeting (needs meetingOn), converted. Moving back or out of dead needs a reason. To move to dead use outreach_close_account.",
      inputSchema: z.object({ accountId: uuid, stage: z.enum(["target", "sent", "replied", "meeting", "converted"]), reason: z.string().max(500).optional(), meetingOn: day.optional() }),
      annotations: WRITE,
    },
    async (i) => run("outreach_move_card", i, () => rpc("outreach_set_stage", { p_account_id: i.accountId, p_stage: i.stage, p_reason: i.reason ?? null, p_meeting_on: i.meetingOn ?? null, p_source: "ai_agent" }, "Card moved")),
  );

  server.registerTool(
    "outreach_close_account",
    { description: "Close the account (the board's Dead column). Reason other needs a note.", inputSchema: z.object({ accountId: uuid, reason: z.enum(CLOSE_REASONS), note: z.string().max(500).optional() }), annotations: WRITE },
    async (i) => run("outreach_close_account", i, () => rpc("outreach_close_account", { p_account_id: i.accountId, p_reason: i.reason, p_note: i.note ?? null, p_source: "ai_agent" }, "Closed")),
  );

  server.registerTool(
    "outreach_reopen_account",
    { description: "Reopen a closed account (back to its column before Close).", inputSchema: z.object({ accountId: uuid }), annotations: WRITE },
    async (i) => run("outreach_reopen_account", i, () => rpc("outreach_reopen_account", { p_account_id: i.accountId, p_source: "ai_agent" }, "Reopened")),
  );

  server.registerTool(
    "outreach_link_accounts",
    { description: "Record that a partner or vendor can reach an account for us (a route).", inputSchema: z.object({ fromAccountId: uuid, toAccountId: uuid, type: z.enum(ROUTE_TYPES).default("works_with"), source: z.string().max(500).optional() }), annotations: WRITE },
    async (i) =>
      run("outreach_link_accounts", i, () => rpc("outreach_save_route", { p_from_account_id: i.fromAccountId, p_to_account_id: i.toAccountId, p_route_type: i.type, p_note: i.source ?? null, p_source: "ai_agent" }, "Route saved")),
  );

  server.registerTool(
    "outreach_add_contact",
    { description: "Save a work phone and notes for an existing contact (person id). Professional details only.", inputSchema: z.object({ personId: uuid, workPhone: z.string().max(40).optional(), notes: z.string().max(2000).optional() }), annotations: WRITE },
    async (i) =>
      run("outreach_add_contact", i, () => rpc("outreach_save_contact_details", { p_person_id: i.personId, p_work_phone: i.workPhone ?? "", p_notes: i.notes ?? "", p_source: "ai_agent" }, "Contact details saved")),
  );

  // The report is the Researcher's get_outreach (registered with the read tools); this keeps it callable by days.
  server.registerTool(
    "get_outreach_report",
    { description: "The outreach tracker report for a period: every account with board column, status, next step, due date; Next step coverage and On-time rate.", inputSchema: z.object({ days: z.number().int().min(1).max(365).default(30) }), annotations: READ },
    async (i) =>
      run("get_outreach_report", i, async () => {
        const r = await outreachReport({ days: i.days });
        return { out: { ok: true, summary: `${r.total} accounts in outreach.`, data: compact(r, { maxRows: 500, maxString: 300 }) }, rows: r.total };
      }),
  );
}
