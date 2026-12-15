import { describe, expect, it, vi } from "vitest";
import { crmKeysIn } from "../rules/no-crm";

/**
 * Remediation plan Phase 7 (19 Nov 2026): the Researcher's tool outputs never carry CRM-derived data (owner decisions
 * 8, 12): way in, warm paths, suppression, CRM systems and status, customers, deals. The screens' queries are mocked
 * with rows that do carry them, as the real ones do; every read tool's output must come back clean.
 */
const ACCOUNT = "11111111-1111-4111-8111-111111111111";

vi.mock("@/modules/accounts/server", () => ({
  parseAccountListParams: (p: unknown) => p,
  listAccounts: vi.fn(async () => ({ total: 1, rows: [{ id: ACCOUNT, name: "Politie Antwerpen", tier: 2, wayIn: "warm", crmSystems: ["argus"], countryCode: "BE" }] })),
  getAccount: vi.fn(async () => ({
    status: "found",
    account: { id: ACCOUNT, name: "Politie Antwerpen", tier: 2, wayIn: "nearby", crmSystems: ["flytforce"], block: null },
    claims: [{ id: "c1", claimType: "dock_deployment", confidence: "verified" }],
    people: [{ name: "Jan Peeters", title: "Commissaris" }],
    relations: [],
    dock: null,
  })),
  getAgencyReview: vi.fn(async () => ({ status: "found", groups: [] })),
  listReviewQueue: vi.fn(async () => ({ total: 0, rows: [] })),
  getAccountHistory: vi.fn(async () => ({
    canRead: true,
    rows: [
      { id: "h1", at: "2026-11-01", table: "account_dfr_profile", field: "path_in", from: "", to: "via partner X", reason: null, by: "Devang", source: "ui", sourceItemId: null },
      { id: "h2", at: "2026-11-02", table: "suppression", field: null, from: "", to: "customer", reason: "live customer", by: null, source: "job", sourceItemId: null },
      { id: "h3", at: "2026-11-03", table: "claim", field: "confidence", from: "likely", to: "verified", reason: null, by: "Devang", source: "ui", sourceItemId: null },
    ],
  })),
  listAccountsWithPendingBatches: vi.fn(async () => []),
}));
vi.mock("@/modules/leads/server", () => ({
  listLeads: vi.fn(async () => ({ rows: [], total: 0 })),
  getLeadsPage: vi.fn(async () => ({
    leads: [],
    candidates: [],
    almost: [
      {
        accountId: ACCOUNT,
        name: "Politie Antwerpen",
        champions: [{ name: "Jan Peeters", approachable: false, reasons: ["account_suppressed", "email_opted_out"], email: null }],
        missing: ["approachable_champion"],
        accountSuppressed: true,
      },
    ],
    canQualify: true,
  })),
}));
vi.mock("@/modules/recommendations/server", () => ({
  getPriorityAccounts: vi.fn(async () => ({ rows: [{ accountId: ACCOUNT, name: "Politie Antwerpen", signals: [] }], lowHidden: 0 })),
  getAccountTimeline: vi.fn(async () => [
    { kind: "dock_deployment", origin: "fact", label: "Dock", text: "Two DJI Dock 3 (Verified)", when: "1 Nov 2026", href: "/claims/c1", proof: true },
    { kind: "warm_intro", origin: "crm", label: "Warm introduction", text: "Former colleague of a customer", when: "1 Nov 2026", href: null, proof: false },
  ]),
  getSignalsPage: vi.fn(async () => ({ rows: [], total: 0, counts: {} })),
  listAccountChanges: vi.fn(async () => []),
}));
vi.mock("@/modules/events/server", () => ({
  summarizeEvents: vi.fn(async () => ({
    summary: "Drone Expo: 2 champions (1 Tier 1), 1 leads, 3 customers, 4 target accounts",
    rows: [{ seriesId: "s1", name: "Drone Expo", champions: 2, tier1Champions: 1, leads: 1, customers: 3, targetAccounts: 4, people: 9, next: null, latest: null, website: null }],
  })),
}));
vi.mock("@/modules/collectors/server", () => ({ listResearchRuns: vi.fn(async () => []), researcherWebTools: vi.fn(), runFeed: vi.fn() }));
vi.mock("@/modules/evidence/server", () => ({ getPageAi: vi.fn(), getPageTranslation: vi.fn(), getSavedPage: vi.fn(), getSnapshotText: vi.fn() }));
vi.mock("@/modules/extraction/server", () => ({ aiProviderConfig: vi.fn(), readPage: vi.fn(), translatePage: vi.fn(), verifyPage: vi.fn() }));
vi.mock("@/modules/waivers/server", () => ({ summarizeWaivers: vi.fn() }));
vi.mock("@/modules/tenders/server", () => ({ summarizeTenders: vi.fn() }));
vi.mock("@/modules/todo/server", () => ({ listPendingNames: vi.fn(), listProcessingErrors: vi.fn() }));
const search = vi.hoisted(() => ({ searchDatabase: vi.fn(), getChunk: vi.fn() }));
vi.mock("@/modules/search/server", () => ({ getChunk: search.getChunk, searchDatabase: search.searchDatabase, SEARCH_TOO_SLOW: "The search took too long. Try a narrower search." }));
vi.mock("@/modules/admin/server", () => ({ getJobsBoard: vi.fn() }));
vi.mock("@/modules/champions/server", () => ({ listContacts: vi.fn(async () => ({ rows: [], total: 0 })) }));
vi.mock("@/modules/markets/server", () => ({ getCountryMarket: vi.fn(async () => []), getDockAccounts: vi.fn(async () => []) }));

const { researcherTools } = await import("./tools");

type Out = { ok: boolean; summary: string; data?: unknown };
async function call(name: string, input: Record<string, unknown>): Promise<Out> {
  const tools = researcherTools({ db: {} as never, onTrace: () => undefined, spent: () => 0, perTurnUsd: 1 });
  const t = tools[name];
  if (!t?.execute) throw new Error(`no tool ${name}`);
  // The SDK's options type wants a context the read tools never use.
  const execute = t.execute as (input: unknown, options: unknown) => Promise<unknown>;
  return (await execute(input, { toolCallId: "t", messages: [] })) as Out;
}

describe("Researcher tool outputs carry no CRM data (owner decisions 8, 12)", () => {
  it.each([
    ["search_accounts", { query: "Antwerpen", country: "BE" }],
    ["get_account", { accountId: ACCOUNT }],
    ["get_leads", {}],
    ["get_priority_accounts", { account: ACCOUNT }],
    ["get_history", { accountId: ACCOUNT }],
    ["get_events", {}],
  ])("%s", async (name, input) => {
    const out = await call(name, input);
    expect(out.ok).toBe(true);
    expect(crmKeysIn(out.data)).toEqual([]);
    const text = JSON.stringify(out);
    for (const word of ["wayIn", "crmSystems", "accountSuppressed", "account_suppressed", "email_opted_out", "warm_intro", "path_in", "customers", "Former colleague"]) expect(text).not.toContain(word);
  });

  it("keeps what is not CRM data", async () => {
    const acc = await call("get_account", { accountId: ACCOUNT });
    expect(acc.data).toMatchObject({ account: { name: "Politie Antwerpen", tier: 2 }, claims: [{ claimType: "dock_deployment" }] });
    const hist = (await call("get_history", { accountId: ACCOUNT })).data as { changes: { field: string }[] };
    expect(hist.changes.map((c) => c.field)).toEqual(["confidence"]);
    const events = await call("get_events", {});
    expect(events.summary).toContain("2 champions (1 Tier 1), 1 leads, 4 target accounts");
  });
});

/**
 * 19 Nov 2026, "find a contact at Gdańsk Regional State Fire Service HQ": the model sent `"k": "10"` (the step failed
 * with AI_InvalidToolInputError), then the search hit the statement timeout and the model saw the database's words.
 */
describe("search_database takes what the model sends and fails in plain words", () => {
  const owner = { k: "10", kinds: ["person", "account", "page"], query: "Gdańsk Regional State Fire Service HQ" };
  const schemaOf = (name: string) => {
    const t = researcherTools({ db: {} as never, onTrace: () => undefined, spent: () => 0, perTurnUsd: 1 })[name];
    return t?.inputSchema as unknown as { safeParse: (v: unknown) => { success: boolean; data?: Record<string, unknown> } };
  };

  it.each([
    [owner, { k: 10, kinds: ["person", "account", "page"] }],
    [{ query: "Gdańsk fire", kinds: ["contacts", "facts", "email"], k: 50 }, { k: 25, kinds: ["contacts", "facts", "email"] }],
    [{ query: "Gdańsk fire" }, { k: 10, kinds: undefined }],
  ])("input %j is accepted", (input, expected) => {
    const r = schemaOf("search_database").safeParse(input);
    expect(r.success).toBe(true);
    expect({ k: r.data?.k, kinds: r.data?.kinds }).toEqual(expected);
  });

  it.each([[{ kind: "contact", id: ACCOUNT, chunk: "1" }], [{ kind: "person", id: ACCOUNT }]])("read_search_result input %j is accepted", (input) => {
    expect(schemaOf("read_search_result").safeParse(input).success).toBe(true);
  });

  it("kind words are mapped, unknown ones dropped and named back", async () => {
    search.searchDatabase.mockResolvedValueOnce({ hits: [], mode: "full_text", note: null, matched: "all_words" });
    const out = await call("search_database", { query: "Gdańsk", kinds: ["contacts", "people", "fact", "email"], k: 10 });
    expect(search.searchDatabase).toHaveBeenLastCalledWith(expect.anything(), "Gdańsk", { country: null, accountId: null, kinds: ["person", "claim"] }, 10);
    expect(out.ok).toBe(true);
    expect(out.summary).toContain('Ignored kinds "email"');
  });

  it("a slow search is a plain failure that names the way on, never the database's words", async () => {
    search.searchDatabase.mockResolvedValueOnce({ hits: [], mode: "full_text", note: "The search took too long. Try a narrower search.", slow: true });
    const out = await call("search_database", { query: owner.query, kinds: owner.kinds, k: 10 });
    expect(out.ok).toBe(false);
    expect(out.summary).toContain("took too long");
    expect(out.summary).toContain("get_account");
    expect(out.summary).not.toMatch(/canceling statement|statement timeout|Search failed/);
  });

  it("an unknown kind on read_search_result is a plain failure", async () => {
    const out = await call("read_search_result", { kind: "email", id: ACCOUNT, chunk: 0 });
    expect(out.ok).toBe(false);
    expect(out.summary).toContain("not a kind in the index");
    expect(search.getChunk).not.toHaveBeenCalled();
  });
});
