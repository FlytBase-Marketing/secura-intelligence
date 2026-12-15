import "server-only";
import { outreachReport } from "@/modules/outreach/server";
import { z } from "zod";
import { AGENCY_TYPES } from "@/modules/accounts";
import { getAccountHistory, listAccounts, listAccountsWithPendingBatches, parseAccountListParams } from "@/modules/accounts/server";
import { getJobsBoard } from "@/modules/admin/server";
import { CONTACT_STATUSES } from "@/modules/champions";
import { listContacts, type ContactRow } from "@/modules/champions/server";
import { DFR_STAGES } from "@/modules/claims";
import { listLeads } from "@/modules/leads/server";
import { RULE_LEVEL_WORDS } from "@/modules/markets";
import { getCountryMarket, getDockAccounts, type CountryMarketRow } from "@/modules/markets/server";
import { getSignalsPage, listAccountChanges, type SignalListItem } from "@/modules/recommendations/server";
import { V8_JOBS_WORDS } from "@/shared/ui/words-v8-jobs";
import { isCrmKey, isCrmName } from "../rules/no-crm";
import { looseInt } from "../rules/tool-inputs";

/**
 * Read-only answers from the app's own screens for the Researcher (owner, 18 Nov 2026: "can the researcher read
 * every data in the app?"). Each function calls the query the screen itself uses (Markets, Accounts, Leads,
 * Contacts, Signals, Outreach, Settings › Jobs, the account History tab), never a new definition, with the
 * signed-in person's client (RLS). Nothing here writes. CRM fields are never returned.
 */
export type AppRead = { summary: string; data: Record<string, unknown>; links?: { label: string; href: string }[] };

const EXAMPLES = 20;
const ID_CHUNK = 200; // listAccounts takes at most 200 ids per request

/* ---------------- count_accounts ---------------- */

export const DOCK_FILTERS = ["any", "dji", "verified_dji", "competitor"] as const;
export const countAccountsInput = z.object({
  country: z.string().regex(/^[A-Za-z]{2}$/).transform((c) => c.toUpperCase()).optional(),
  agencyType: z.enum(AGENCY_TYPES).optional(),
  hasDock: z
    .enum(DOCK_FILTERS)
    .optional()
    .describe("any = any dock fact (Markets 'accounts with a dock'); dji = Accounts with known DJI Docks (Verified or not); verified_dji = a Verified DJI dock (Markets 'Verified'); competitor = only a competitor's dock"),
  dockStage: z.enum([...DFR_STAGES, "none"] as const).optional().describe("the Dock stage (stage of the dock / DFR programme); none = no dock stage"),
  tier: z.enum(["1", "2", "3", "none"]).optional().describe("tier (Fit + Intent); none = not scored"),
  isLead: z.boolean().optional().describe("true = a Marketing qualified lead (MQL) now"),
  hasChampion: z.boolean().optional().describe("true = at least one contact with the status Champion"),
  pendingAutoAccept: z.boolean().optional().describe("true = has items Added automatically still waiting for Keep or Undo"),
});
export type CountAccountsInput = z.infer<typeof countAccountsInput>;

const DOCK_WORDS: Record<(typeof DOCK_FILTERS)[number], string> = {
  any: "with a dock fact of any maker (each account counted once by its strongest proof, as Markets counts 'accounts with a dock')",
  dji: "with a known DJI Dock, Verified or not (Markets 'Accounts with known DJI Docks')",
  verified_dji: "with a Verified DJI dock fact of the account itself, including facts set to Verified by hand (Markets 'Verified' DJI docks)",
  competitor: "whose only dock facts name a competitor's dock (Markets 'Competitor docks')",
};

/** Accounts per Markets dock class: the Markets query per country (getDockAccounts), so the count equals Markets. */
async function dockAccountsFor(filter: (typeof DOCK_FILTERS)[number], country: string | undefined) {
  const countries = country ? [country] : (await getCountryMarket()).filter((r) => r.accountsWithDock > 0).map((r) => r.code);
  const rows = (await Promise.all(countries.map((c) => getDockAccounts(c)))).flat();
  const keep = rows.filter((r) =>
    filter === "any" ? true : filter === "dji" ? r.dockClass === "dji_verified" || r.dockClass === "dji_not_verified" : filter === "verified_dji" ? r.dockClass === "dji_verified" : r.dockClass === "competitor",
  );
  return new Map(keep.map((r) => [r.accountId, { dock: r.dock, evidence: r.evidence, setByHand: r.setByHand }]));
}

async function mqlAccountIds(country: string | undefined): Promise<Set<string>> {
  const out = new Set<string>();
  for (let offset = 0; offset < 5000; offset += 200) {
    const r = await listLeads({ scopeCountry: null, view: "mql", country: country ?? "", owner: "", tier: "", q: "", offset, limit: 200 });
    for (const row of r.rows) out.add(row.accountId);
    if (r.rows.length < 200 || offset + 200 >= r.total) break;
  }
  return out;
}

/** Every contact row of the Contacts list for these filters (pages of 1,000). */
async function allContacts(f: { country?: string; status?: ContactRow["status"] | "none"; accountId?: string }): Promise<{ rows: ContactRow[]; total: number }> {
  const rows: ContactRow[] = [];
  let total = 0;
  for (let offset = 0; offset < 20_000; offset += 1000) {
    const r = await listContacts({ scopeCountry: null, view: "all", country: f.country ?? "", accountId: f.accountId ?? "", status: f.status ?? "", q: "", offset, limit: 1000 });
    rows.push(...r.rows);
    total = r.total;
    if (r.rows.length < 1000 || rows.length >= r.total) break;
  }
  return { rows, total };
}

export async function countAccounts(input: CountAccountsInput): Promise<AppRead> {
  for (const k of ["isLead", "hasChampion", "pendingAutoAccept"] as const) {
    if (input[k] === false) throw new Error(`${k}: false is not supported; count without it and subtract, or leave it out.`);
  }
  const words: string[] = [];
  const sets: Set<string>[] = [];
  let dockInfo: Map<string, { dock: string; evidence: string | null; setByHand: boolean }> | null = null;
  if (input.hasDock) {
    dockInfo = await dockAccountsFor(input.hasDock, input.country);
    sets.push(new Set(dockInfo.keys()));
    words.push(DOCK_WORDS[input.hasDock]);
  }
  if (input.isLead) {
    sets.push(await mqlAccountIds(input.country));
    words.push("that are a Marketing qualified lead (MQL) now (the Leads page's MQL view)");
  }
  if (input.hasChampion) {
    const c = await allContacts({ country: input.country, status: "champion" });
    sets.push(new Set(c.rows.map((r) => r.accountId)));
    words.push("with at least one contact whose status is Champion (the Contacts list)");
  }
  if (input.pendingAutoAccept) {
    const p = await listAccountsWithPendingBatches();
    sets.push(new Set(p.map((r) => r.accountId)));
    words.push("with items Added automatically still waiting for Keep or Undo");
  }
  if (input.country) words.unshift(`in ${input.country}`);
  if (input.agencyType) words.push(`of agency type ${input.agencyType}`);
  if (input.dockStage) words.push(input.dockStage === "none" ? "with no Dock stage" : `whose Dock stage is ${input.dockStage}`);
  if (input.tier) words.push(input.tier === "none" ? "not scored yet" : `in Tier ${input.tier}`);

  // The Accounts list's own filters (country, type, Dock stage, tier) over every account we hold, including the
  // ones the list hides by default, so the totals agree with Markets (which counts every account).
  const base: Record<string, string> = { view: "all", showCrm: "1", showBlocked: "1", pageSize: String(EXAMPLES) };
  if (input.country) base.country = input.country;
  if (input.agencyType) base.agencyType = input.agencyType;
  if (input.dockStage) base.stage = input.dockStage;
  if (input.tier) base.tier = input.tier;

  let total = 0;
  const examples: Array<Record<string, unknown>> = [];
  const take = (rows: Awaited<ReturnType<typeof listAccounts>>["rows"]) => {
    for (const r of rows) {
      if (examples.length >= EXAMPLES) return;
      const d = dockInfo?.get(r.id);
      examples.push({ id: r.id, name: r.name, country: r.countryCode, agencyType: r.agencyType, tier: r.tier, dockStage: r.dockStage, dock: d?.dock, dockEvidence: d?.evidence, dockSetByHand: d?.setByHand || undefined, href: `/accounts/${r.id}` });
    }
  };
  if (sets.length > 0) {
    const [firstSet, ...rest] = sets as [Set<string>, ...Set<string>[]];
    const ids = [...firstSet].filter((id) => rest.every((s) => s.has(id)));
    for (let i = 0; i < ids.length; i += ID_CHUNK) {
      const res = await listAccounts(parseAccountListParams({ ...base, ids: ids.slice(i, i + ID_CHUNK).join(",") }));
      total += res.total;
      take(res.rows);
    }
  } else {
    const res = await listAccounts(parseAccountListParams(base));
    total = res.total;
    take(res.rows);
  }
  const definition = `Accounts${words.length ? ` ${words.join(", ")}` : " we hold"}. Merged records are not counted.`;
  return {
    summary: `${total} account${total === 1 ? "" : "s"}. Definition: ${definition}`,
    data: { count: total, definition, examples, examplesShown: examples.length },
    links: input.country ? [{ label: `Open ${input.country} in Markets`, href: `/countries/${input.country}` }] : [{ label: "Open Markets", href: "/markets" }],
  };
}

/* ---------------- get_markets ---------------- */

const PRIORITY_WORD: Record<string, string> = { high: "High", medium: "Medium", low: "Low", no_dock: "No dock found" };

function marketLine(r: CountryMarketRow) {
  return {
    country: r.code,
    name: r.name,
    priority: PRIORITY_WORD[r.bucket] ?? r.bucket,
    priorityWhy: r.why,
    priorityOverride: r.override ? { value: PRIORITY_WORD[r.override.value], reason: r.override.reason, by: r.override.by, at: r.override.at } : undefined,
    accounts: r.accounts,
    accountsWithDock: r.accountsWithDock,
    accountsWithKnownDjiDocks: r.djiVerified + r.djiNotVerified,
    verifiedDjiDocks: r.djiVerified,
    verifiedDjiDocksSetByHand: r.djiVerifiedByHand,
    djiNotVerified: r.djiNotVerified,
    competitorDocks: r.competitor,
    dockMakerNotNamed: r.makerNotNamed,
    openDockTenders: r.openDockTenders,
    rulesOnChineseDrones: r.chineseRuleLevel ? (r.chineseRuleLabel ?? RULE_LEVEL_WORDS[r.chineseRuleLevel].label) : "No rule found",
    href: `/countries/${r.code}`,
  };
}

export async function marketsTable(country: string | undefined): Promise<AppRead> {
  const all = await getCountryMarket();
  if (country) {
    const r = all.find((x) => x.code === country);
    if (!r) throw new Error(`No country ${country} in Markets.`);
    return { summary: `${r.name} in Markets.`, data: { count: 1, countries: [marketLine(r)] }, links: [{ label: r.name, href: `/countries/${r.code}` }] };
  }
  const withDock = all.filter((r) => r.accountsWithDock > 0);
  const sum = (f: (r: CountryMarketRow) => number) => all.reduce((n, r) => n + f(r), 0);
  return {
    summary: `${all.length} countries; ${withDock.length} with at least one account with a dock. Sorted by Priority, then accounts with a dock.`,
    data: {
      count: all.length,
      totals: {
        accounts: sum((r) => r.accounts),
        accountsWithDock: sum((r) => r.accountsWithDock),
        accountsWithKnownDjiDocks: sum((r) => r.djiVerified + r.djiNotVerified),
        verifiedDjiDocks: sum((r) => r.djiVerified),
        competitorDocks: sum((r) => r.competitor),
        openDockTenders: sum((r) => r.openDockTenders),
      },
      countriesWithDock: withDock.map(marketLine),
      countriesWithoutDock: all.filter((r) => r.accountsWithDock === 0).map((r) => `${r.name} (${r.code}, ${r.accounts} accounts)`).join("; "),
    },
    links: [{ label: "Open Markets", href: "/markets" }],
  };
}

/* ---------------- get_signals ---------------- */

export const SIGNAL_VIEWS = ["all", "priority", "money", "bids", "new_dock", "competitor", "waiver", "check_needed"] as const;
export const signalsInput = z.object({
  view: z.enum(SIGNAL_VIEWS).default("all").describe("the Signals quick view: All, Priority, Money, Bids, New dock, Competitor, Waivers, Check needed"),
  type: z.enum(["money", "new_dock", "competitor", "waiver", "check_needed", "stage_moved", "expansion", "people", "event"]).optional(),
  country: z.string().regex(/^[A-Za-z]{2}$/).transform((c) => c.toUpperCase()).optional(),
  accountId: z.uuid().optional(),
  review: z.enum(["reviewed", "pending_review"]).optional(),
  sinceDays: looseInt(1, 500).optional().describe("only signals from the last N days (7 = this week)"),
});
export type SignalsInput = z.infer<typeof signalsInput>;

const signalLine = (s: SignalListItem) => ({
  type: s.typeLabel,
  when: s.occurredAt?.slice(0, 10) ?? null,
  account: s.accountLabel,
  accountId: s.accountId,
  country: s.countryCode,
  what: s.what,
  evidence: s.evidence,
  reviewed: s.reviewed ? "Reviewed" : "Pending review",
  priority: s.priority || undefined,
  hasBid: s.hasBid || undefined,
  href: `/signals?signal=${encodeURIComponent(s.key)}`,
  accountHref: s.accountId ? `/accounts/${s.accountId}` : undefined,
});

export async function signalsList(input: SignalsInput): Promise<AppRead> {
  const filters = { view: input.view === "all" ? "" : input.view, type: input.type ?? "", country: input.country ?? "", agencyType: "", review: input.review ?? "", account: input.accountId ?? "", q: "" };
  const page = await getSignalsPage(filters, null, 0, input.sinceDays ? 5000 : EXAMPLES);
  let rows = page.rows;
  let total = page.total;
  if (input.sinceDays) {
    const since = Date.now() - input.sinceDays * 86_400_000;
    rows = rows.filter((r) => r.occurredAt && Date.parse(r.occurredAt) >= since);
    total = rows.length;
  }
  const qs = new URLSearchParams(Object.entries({ view: filters.view, type: filters.type, country: filters.country, review: filters.review, account: filters.account }).filter(([, v]) => v));
  return {
    summary: `${total} signal${total === 1 ? "" : "s"}${input.sinceDays ? ` in the last ${input.sinceDays} days` : " in the Signals window (15 months)"}. Pending review rows are not proof.`,
    data: {
      count: total,
      quickViewCounts: page.counts,
      signals: rows.slice(0, EXAMPLES).map(signalLine),
    },
    links: [{ label: "Open Signals", href: `/signals${qs.size ? `?${qs}` : ""}` }],
  };
}

/* ---------------- get_contacts ---------------- */

export const contactsInput = z.object({
  country: z.string().regex(/^[A-Za-z]{2}$/).transform((c) => c.toUpperCase()).optional(),
  status: z.enum([...CONTACT_STATUSES, "none"] as const).optional().describe("contact status; none = Not checked yet"),
  accountId: z.uuid().optional(),
  hasEmail: z.boolean().optional().describe("true = a work email on record (verified or not); false = no email found"),
});
export type ContactsInput = z.infer<typeof contactsInput>;

export async function contactsList(input: ContactsInput): Promise<AppRead> {
  const { rows: all, total: listTotal } = await allContacts({ country: input.country, status: input.status, accountId: input.accountId });
  const rows = input.hasEmail === undefined ? all : all.filter((r) => (r.emailState !== "not_found") === input.hasEmail);
  const total = input.hasEmail === undefined ? listTotal : rows.length;
  const parts = [input.status ? `status ${input.status === "none" ? "Not checked yet" : input.status}` : null, input.country ? `in ${input.country}` : null, input.accountId ? "at this account" : null, input.hasEmail === true ? "with a work email" : input.hasEmail === false ? "with no email found" : null].filter(Boolean);
  const definition = `Contacts (one row per person at an account, blocked people left out, the Contacts list)${parts.length ? `: ${parts.join(", ")}` : ""}.`;
  const qs = new URLSearchParams(Object.entries({ country: input.country ?? "", status: input.status ?? "", account: input.accountId ?? "" }).filter(([, v]) => v));
  return {
    summary: `${total} contact${total === 1 ? "" : "s"} at ${new Set(rows.map((r) => r.accountId)).size} accounts. Definition: ${definition}`,
    data: {
      count: total,
      definition,
      contacts: rows.slice(0, EXAMPLES).map((r) => ({
        name: r.name,
        title: r.title,
        status: r.status ?? "Not checked yet",
        account: r.accountName,
        country: r.countryCode,
        email: r.emailState,
        roleLastConfirmed: r.roleLastConfirmed?.slice(0, 10),
        former: r.former || undefined,
        href: `/contacts/${r.personId}`,
        accountHref: `/accounts/${r.accountId}`,
      })),
    },
    links: [{ label: "Open Contacts", href: `/contacts${qs.size ? `?${qs}` : ""}` }],
  };
}

/* ---------------- get_outreach ---------------- */

/**
 * The outreach tracker report (owner decision 32): every account in outreach with its board column, status, next step
 * and due date, plus Next step coverage and On-time rate. Nothing is ever sent automatically from the app.
 */
export async function outreachSummary(): Promise<AppRead> {
  const r = await outreachReport();
  const cols = Object.entries(r.byBoardColumn).map(([k, n]) => `${n} ${k}`).join(", ");
  return {
    summary: r.total
      ? `${r.total} accounts in outreach (${cols}). Next step coverage ${r.nextStepCoveragePct}%, on-time rate ${r.onTimeRatePct === null ? "not measured yet" : `${r.onTimeRatePct}%`} over ${r.onTimePeriodDays} days.`
      : "No accounts in outreach yet.",
    data: { ...r, count: r.total, note: "Nothing is sent automatically from the app; people log activity and send hand-typed email." },
    links: [{ label: "Open the Outreach board", href: "/outreach" }],
  };
}

/* ---------------- get_jobs ---------------- */

export async function jobsSummary(): Promise<AppRead> {
  const [board, pending] = await Promise.all([getJobsBoard(), listAccountsWithPendingBatches()]);
  const cards = board.cards.map((c) => ({
    job: V8_JOBS_WORDS.cards[c.key]?.name ?? c.key,
    schedule: V8_JOBS_WORDS.cards[c.key]?.schedule,
    status: c.status,
    lastRunAt: c.lastRunAt,
    lastError: c.lastError ?? undefined,
    last7Days: c.week ? { runs: c.week.runs, in: c.week.in, out: c.week.out } : { runs: c.weekRuns },
    switches: c.switches.map((s) => `${s.label}: ${s.on ? "on" : "off"}`).join(", ") || undefined,
  }));
  const running = cards.filter((c) => c.status === "running").map((c) => c.job);
  const failed = cards.filter((c) => c.status === "failed").map((c) => c.job);
  const off = cards.filter((c) => c.status === "off").map((c) => c.job);
  const items = pending.reduce((n, p) => n + p.items, 0);
  return {
    summary: `Jobs: ${running.length} running${running.length ? ` (${running.join(", ")})` : ""}, ${failed.length} failed${failed.length ? ` (${failed.join(", ")})` : ""}, ${off.length} switched off${off.length ? ` (${off.join(", ")})` : ""}. All AI ${board.aiAllOn ? "on" : "off"}. Added automatically, waiting for Keep or Undo: ${items} items on ${pending.length} accounts.`,
    data: {
      count: cards.length,
      aiAllOn: board.aiAllOn,
      today: board.today,
      jobs: cards,
      recentRuns: board.recent.map((r) => ({ job: V8_JOBS_WORDS.cards[r.card]?.name ?? r.card, startedAt: r.startedAt, finishedAt: r.finishedAt, status: r.status, in: r.in, out: r.out })),
      addedAutomatically: { accounts: pending.length, items, oldest: pending.slice(0, 10).map((p) => ({ account: p.accountName, items: p.items, since: p.oldestAt.slice(0, 10), href: `/accounts/${p.accountId}` })) },
    },
    links: [{ label: "Open Settings › Jobs", href: "/settings/jobs" }],
  };
}

/* ---------------- get_history ---------------- */

export async function accountHistory(accountId: string): Promise<AppRead> {
  const [rawHistory, changes] = await Promise.all([getAccountHistory(accountId), listAccountChanges(accountId, 50)]);
  // Recorded changes to CRM-derived data (way in, warm paths, suppression, CRM links) never reach the model (owner
  // decisions 8, 12). Computed changes are tier, stage, dock evidence and priority only.
  const history = { ...rawHistory, rows: rawHistory.rows.filter((h) => !isCrmName(h.table) && !(h.field && (isCrmKey(h.field) || isCrmName(h.field)))) };
  const links = [{ label: "Open the account's History", href: `/accounts/${accountId}/history` }];
  if (!history.canRead) {
    return { summary: "Only approvers and admins can read an account's change history; computed changes are below.", data: { count: changes.length, computedChanges: changes.map((c) => ({ field: c.field, from: c.fromValue, to: c.toValue, source: c.source, at: c.at })) }, links };
  }
  return {
    summary: `${history.rows.length} changes recorded (newest first, up to 200), ${changes.length} computed changes.`,
    data: {
      count: history.rows.length,
      changes: history.rows.map((h) => ({ at: h.at, record: h.table, field: h.field, from: h.from, to: h.to, by: h.by ?? (h.source === "job" ? "a job" : h.source === "ai_agent" ? "the AI" : h.source), reason: h.reason, page: h.sourceItemId ? `/pages/${h.sourceItemId}` : undefined })),
      computedChanges: changes.map((c) => ({ field: c.field, from: c.fromValue, to: c.toValue, source: c.source, at: c.at })),
    },
    links,
  };
}
