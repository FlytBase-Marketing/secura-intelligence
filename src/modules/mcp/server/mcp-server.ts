import "server-only";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { ZodObject, ZodRawShape } from "zod";
import { z } from "zod";
import { AGENCY_TYPES } from "@/modules/accounts";
import { listAccounts, parseAccountListParams } from "@/modules/accounts/server";
import { DFR_STAGES } from "@/modules/claims";
import { compact, withoutCrm } from "@/modules/researcher";
import { researcherTools, type ToolOutput, type ToolTrace } from "@/modules/researcher/server";
import { SEGMENTS } from "@/shared/segment";
import { runAsSessionClient, type ServerClient } from "@/shared/supabase/server";
import { absoluteLinks, MCP_INSTRUCTIONS, MCP_RESEARCHER_TOOLS } from "../rules/tools";
import { authenticateMcpRequest, logMcpCall, type McpCaller } from "./auth";
import { registerOutreachTools } from "./outreach-tools";
import { sessionClientFor } from "./session";

/**
 * The MCP server (S-local-111): Streamable HTTP, stateless (one server per request, JSON responses), read tools only.
 * Each tool runs as the key's owner (`runAsSessionClient`), so every query is the screen's own query under RLS.
 */
const SERVER_INFO = { name: "secura-marketing-intelligence", version: "1.0.0" };

type CallResult = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

type Ctx = { caller: McpCaller; client: ServerClient; origin: string };

const errText = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 300);

function toResult(out: ToolOutput, origin: string): CallResult {
  return { content: [{ type: "text", text: JSON.stringify(absoluteLinks(out, origin)) }], isError: !out.ok };
}

/** Runs one tool as the caller, logs it, and turns a throw into a plain error the agent can relay. */
async function runTool(ctx: Ctx, tool: string, input: unknown, fn: () => Promise<{ out: ToolOutput; rows: number | null }>): Promise<CallResult> {
  const t0 = performance.now();
  let out: ToolOutput;
  let rows: number | null = null;
  try {
    ({ out, rows } = await runAsSessionClient(ctx.client, fn));
  } catch (err) {
    console.error(`mcp: ${tool} failed`, err);
    out = { ok: false, summary: `${tool} failed: ${errText(err)}` };
  }
  await logMcpCall(ctx.caller, { tool, input: JSON.stringify(input ?? {}), ok: out.ok, rows, ms: performance.now() - t0 });
  return toResult(out, ctx.origin);
}

const listAccountsInput = z.object({
  q: z.string().trim().max(100).optional().describe("Name or alias (any spelling)"),
  country: z.string().regex(/^[A-Za-z]{2}$/).optional().describe("ISO country code, e.g. BE"),
  agencyType: z.enum(AGENCY_TYPES).optional(),
  tier: z.enum(["1", "2", "3", "none"]).optional(),
  stage: z.enum([...DFR_STAGES, "none"] as [string, ...string[]]).optional().describe("Drone stage"),
  segment: z.enum(SEGMENTS).optional().describe("dfr = public-safety agencies, ssp = private security companies"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(100),
});

export function buildMcpServer(ctx: Ctx): McpServer {
  const server = new McpServer(SERVER_INFO, { instructions: MCP_INSTRUCTIONS });

  // The Researcher's read tools, one tool set per call so each call's trace is its own.
  const probe = researcherTools({ db: ctx.client, onTrace: () => {}, spent: () => 0, perTurnUsd: 0 });
  for (const name of MCP_RESEARCHER_TOOLS) {
    const def = probe[name];
    if (!def?.execute) continue;
    server.registerTool(
      name,
      { description: typeof def.description === "string" ? def.description : name, inputSchema: def.inputSchema as unknown as ZodObject<ZodRawShape>, annotations: { readOnlyHint: true, openWorldHint: false } },
      async (input: unknown) =>
        runTool(ctx, name, input, async () => {
          let trace: ToolTrace | null = null;
          const set = researcherTools({ db: ctx.client, onTrace: (t) => void (trace = t), spent: () => 0, perTurnUsd: 0 });
          // The tool's own input schema already validated `input` (MCP SDK); the Researcher's run() strips CRM data and caps the output.
          const execute = set[name]?.execute as ((i: unknown, o: { toolCallId: string; messages: [] }) => Promise<ToolOutput>) | undefined;
          if (!execute) return { out: { ok: false, summary: `${name} is not available.` }, rows: null };
          const out = await execute(input, { toolCallId: `mcp-${Date.now()}`, messages: [] });
          return { out, rows: (trace as ToolTrace | null)?.resultCount ?? null };
        }),
    );
  }

  server.registerTool(
    "list_accounts",
    {
      description:
        "Every account we hold, page by page (up to 100 a page), with optional filters. Each row: id, name, type, country, region, drone and dock stage, tier and score, Verified DJI dock, last fact date, href. Use count_accounts for totals and get_account for one account in full.",
      inputSchema: listAccountsInput,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) =>
      runTool(ctx, "list_accounts", input, async () => {
        const res = await listAccounts(
          parseAccountListParams({
            view: "all",
            q: input.q ?? "",
            ...(input.country ? { country: input.country } : {}),
            ...(input.agencyType ? { agencyType: input.agencyType } : {}),
            ...(input.tier ? { tier: input.tier } : {}),
            ...(input.stage ? { stage: input.stage } : {}),
            ...(input.segment ? { seg: input.segment } : {}),
            page: String(input.page),
            pageSize: String(input.pageSize),
          }),
        );
        const pages = Math.max(1, Math.ceil(res.total / res.pageSize));
        const rows = res.rows.map((r) => ({
          id: r.id,
          name: r.name,
          nativeName: r.nativeName,
          kind: r.kind,
          agencyType: r.agencyType,
          country: r.countryCode,
          region: r.region,
          stage: r.stage,
          dockStage: r.dockStage,
          tier: r.tier,
          score: r.score,
          verifiedDjiDock: r.djiDockProven,
          facts: r.claimCount,
          lastFactDate: r.lastClaimDate,
          href: `/accounts/${r.id}`,
        }));
        const out: ToolOutput = {
          ok: true,
          summary: `${res.total} accounts match. Page ${res.page} of ${pages}${res.page < pages ? `; next: page ${res.page + 1}` : ""}.`,
          data: compact(withoutCrm({ total: res.total, page: res.page, pageSize: res.pageSize, pages, rows }), { maxRows: 100, maxString: 200 }),
        };
        return { out, rows: res.total };
      }),
  );

  registerOutreachTools(server, (tool, input, fn) => runTool(ctx, tool, input, fn));

  return server;
}

/** POST /api/mcp. Stateless: no session id, no server-to-client stream, so GET and DELETE are 405. */
export async function handleMcpRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return Response.json({ error: "Use POST (MCP Streamable HTTP, stateless)." }, { status: 405, headers: { allow: "POST" } });
  }
  const caller = await authenticateMcpRequest(request);
  if (caller instanceof Response) return caller;
  let client: ServerClient;
  try {
    client = await sessionClientFor(caller.userId, caller.email);
  } catch (err) {
    console.error("mcp: session", err);
    return Response.json({ error: "Could not sign in as the key's owner. Try again." }, { status: 500 });
  }
  const server = buildMcpServer({ caller, client, origin: new URL(request.url).origin });
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return runAsSessionClient(client, () => transport.handleRequest(request));
}
