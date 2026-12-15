import "server-only";
import { tool, type ToolSet } from "ai";
import { z } from "zod";
import { getAccount, getAgencyReview, listAccounts, listReviewQueue, parseAccountListParams } from "@/modules/accounts/server";
import { planCountries, regionCountries } from "@/modules/collectors";
import { listResearchRuns, researcherWebTools, runFeed, type ResearcherWebTools } from "@/modules/collectors/server";
import { getPageAi, getPageTranslation, getSavedPage, getSnapshotText } from "@/modules/evidence/server";
import { aiProviderConfig, readPage, translatePage, verifyPage, type Db } from "@/modules/extraction/server";
import { getLeadsPage } from "@/modules/leads/server";
import { summarizeEvents } from "@/modules/events/server";
import { summarizeWaivers } from "@/modules/waivers/server";
import { getAccountTimeline, getPriorityAccounts } from "@/modules/recommendations/server";
import { summarizeTenders } from "@/modules/tenders/server";
import { listPendingNames, listProcessingErrors } from "@/modules/todo/server";
import { getChunk, SEARCH_TOO_SLOW, searchDatabase } from "@/modules/search/server";
import { normalizeSearchKinds, SEARCH_KINDS, toSearchKind } from "@/modules/search";
import { compact } from "../rules/compact";
import { looseInt, searchKindsInput } from "../rules/tool-inputs";
import { isCrmAddress, withoutCrm } from "../rules/no-crm";
import { accountHistory, contactsInput, contactsList, countAccounts, countAccountsInput, jobsSummary, marketsTable, outreachSummary, signalsInput, signalsList, type AppRead } from "./app-reads";
import { parseSkillFile, rawSkillUrl, skillInputSchema } from "../rules/skill-file";
import { WRITE_TOOL_DESCRIPTIONS, WRITE_TOOL_INPUTS, WRITE_TOOLS } from "../rules/write-tools";

/** CRM records (carriers, FlytForce calls and notes, S-local-82) never reach the Researcher (owner decisions 8, 12). */
const CRM_PAGE_REFUSAL = "This saved item is a CRM record; the Researcher does not read CRM records.";

/**
 * The Researcher's tools (P10d; owner decision 22, 12 Nov 2026).
 * - Database: search the index (RAG, `search_database`), read accounts, pages, reviews, leads, tenders… with the
 *   person's own client (RLS). They run at once.
 * - Radar: the radars' own sources (Google News, Firecrawl, TED, our saved sources) and nothing else. Each call waits
 *   for Approve unless the person auto-approves radar searches for this conversation (../rules/approval-policy.ts).
 * - Skills: list and load run at once; saving one always waits for Approve, with the full text on the card.
 * - Record changes have no `execute`: the model only proposes them and the person approves on a card
 *   (../rules/write-tools.ts). CRM data never reaches the model.
 */
export type ToolOutput = { ok: boolean; summary: string; data?: unknown; links?: { label: string; href: string }[]; costUsd?: number };

export type ToolTrace = { tool: string; input: string; resultCount: number | null; savedItemIds: string[]; costUsd: number; ok: boolean };

export type ResearcherToolsOptions = {
  db: Db;
  /** Called after every tool call that ran (for the ai_run trace and the cost). */
  onTrace: (t: ToolTrace) => Promise<void> | void;
  /** Cost already spent in this turn; paid tools refuse above the cap. */
  spent: () => number;
  perTurnUsd: number;
};

const ok = (summary: string, extra: Omit<ToolOutput, "ok" | "summary"> = {}): ToolOutput => ({ ok: true, summary, ...extra });
const fail = (summary: string): ToolOutput => ({ ok: false, summary });
const errText = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 300);

export function researcherTools(opts: ResearcherToolsOptions): ToolSet {
  const web = new Map<string, Promise<ResearcherWebTools>>();
  const webFor = (accountId: string | null | undefined, country: string | null | undefined) => {
    const key = `${accountId ?? ""}|${(country ?? "").toUpperCase()}`;
    let t = web.get(key);
    if (!t) {
      t = researcherWebTools({ accountId: accountId ?? null, country: country ?? null });
      web.set(key, t);
    }
    return t;
  };

  /** Runs a tool, records it in the trace, and turns a throw into a plain failure the model can relay. */
  const run = <I,>(name: string, paid: boolean, fn: (input: I) => Promise<ToolOutput>) => async (input: I): Promise<ToolOutput> => {
    if (paid && opts.spent() >= opts.perTurnUsd) return fail(`This turn's budget (${opts.perTurnUsd} USD) is used up. Answer with what you have.`);
    let out: ToolOutput;
    try {
      out = await fn(input);
    } catch (err) {
      out = fail(`${name} failed: ${errText(err)}`);
    }
    const data = out.data as { savedItemIds?: string[]; count?: number } | undefined;
    await opts.onTrace({
      tool: name,
      input: JSON.stringify(input).slice(0, 500),
      resultCount: typeof data?.count === "number" ? data.count : null,
      savedItemIds: data?.savedItemIds ?? [],
      costUsd: out.costUsd ?? 0,
      ok: out.ok,
    });
    // CRM data never reaches the model (owner decisions 8 and 12): every output loses its CRM-derived keys and records
    // (way in, warm paths, suppression, CRM systems and status, customers, deals) before it is compacted.
    return { ...out, data: out.data === undefined ? undefined : compact(withoutCrm(out.data)) };
  };

  const country = z.string().regex(/^[A-Za-z]{2}$/).transform((c) => c.toUpperCase());
  const uuid = z.uuid();

  const reads: ToolSet = {
    search_accounts: tool({
      description: "Find accounts we hold by name (any spelling or alias), optionally in one country. Returns ids, names, country, type, tier, stage.",
      inputSchema: z.object({ query: z.string().trim().max(100).default(""), country: country.optional() }),
      execute: run("search_accounts", false, async ({ query, country: cc }) => {
        // view "all": without it the list opens on "With a dock" and a name search missed every account without one.
        const res = await listAccounts(parseAccountListParams({ q: query, view: "all", ...(cc ? { country: cc } : {}), pageSize: "20" }));
        return ok(`${res.total} account${res.total === 1 ? "" : "s"} match.`, { data: { count: res.total, rows: res.rows } });
      }),
    }),
    get_account: tool({
      description: "One account in full: names, country, type, score and tier, accepted facts with their proof and confidence, people and champions, relations, dock standing.",
      inputSchema: z.object({ accountId: uuid }),
      execute: run("get_account", false, async ({ accountId }) => {
        const a = await getAccount(accountId);
        if (a.status !== "found") return fail("No such account (or it was merged).");
        return ok("The account.", { data: a, links: [{ label: "Open the account", href: `/accounts/${accountId}` }] });
      }),
    }),
    get_review: tool({
      description: "An account's pending AI suggestions, grouped into the facts they would make, with the page's words, both readers' verdicts, conflicts, gaps and the effect on the score. Use the answer ids to propose approve_suggestions / reject_suggestions.",
      inputSchema: z.object({ accountId: uuid }),
      execute: run("get_review", false, async ({ accountId }) => {
        const r = await getAgencyReview(accountId);
        return ok("The account's review.", { data: r, links: [{ label: "Open the review", href: `/accounts/${accountId}/review` }] });
      }),
    }),
    get_inbox: tool({
      description: "The Inbox: accounts with AI suggestions pending review, names waiting in Match review (with their English name, country, suggested type, website, parked suggestions, mention ids), processing errors.",
      inputSchema: z.object({}),
      execute: run("get_inbox", false, async () => {
        const [queue, names, errors] = await Promise.all([listReviewQueue({ page: 1 }), listPendingNames(40), listProcessingErrors(10)]);
        return ok(`${queue.total ?? queue.rows.length} accounts pending review, ${names.total} names in Match review, ${errors.total} processing errors.`, {
          // Every row carries the link the answer should use for it.
          data: {
            pendingReview: queue.rows.map((r) => ({ ...r, href: `/accounts/${r.accountId}/review` })),
            matchReview: names.rows.map((n) => ({ ...n, href: n.pages[0] ? `/pages/${n.pages[0].id}` : "/inbox" })),
            processingErrors: errors.rows.map((e) => ({ ...e, href: `/pages/${e.itemId}` })),
          },
          links: [{ label: "Open the Inbox", href: "/inbox" }],
        });
      }),
    }),
    get_page: tool({
      description: "A saved page: title, address, publisher, dates, language, trust level, what the AI suggested from it (with ids and status), and its English translation if one exists.",
      inputSchema: z.object({ itemId: uuid }),
      execute: run("get_page", false, async ({ itemId }) => {
        const page = await getSavedPage(itemId);
        if (page.status !== "ok") return fail("No such saved page.");
        if (isCrmAddress(page.page.url)) return fail(CRM_PAGE_REFUSAL);
        const [ai, translation] = await Promise.all([getPageAi(itemId, null), getPageTranslation(itemId)]);
        return ok(page.page.title, {
          data: { page: page.page, ai, translation: translation ? { ...translation, text: translation.text.slice(0, 3000) } : null },
          links: [{ label: page.page.title, href: `/pages/${itemId}` }],
        });
      }),
    }),
    get_leads: tool({
      description: "The leads page: qualified leads, accounts that meet the lead rule and wait for a decision, and what blocks the others.",
      inputSchema: z.object({}),
      execute: run("get_leads", false, async () => ok("The leads.", { data: await getLeadsPage(), links: [{ label: "Open Leads", href: "/leads" }] })),
    }),
    get_priority_accounts: tool({
      description:
        "Priority accounts (owner decision 14): accounts ranked High / Medium by tier (Fit + Intent), how many lead criteria they miss, and how recent their buying signals are; each with its latest buying signals (only 'Fact' counts as proof) and one next best action. Use it to answer 'what should I work on' or 'which accounts matter now'. You recommend; a person acts.",
      inputSchema: z.object({ account: z.string().optional().describe("an account id: its full buying-signal timeline instead of the list") }),
      execute: run("get_priority_accounts", false, async ({ account }) => {
        if (account && z.uuid().safeParse(account).success) {
          const view = await getPriorityAccounts(100);
          const row = view.rows.find((r) => r.accountId === account);
          const signals = await getAccountTimeline(account, row?.name ?? "This account", 30);
          return ok(`${signals.length} buying signal${signals.length === 1 ? "" : "s"}.`, { data: { priority: row ?? null, signals }, links: [{ label: "Open account", href: `/accounts/${account}` }] });
        }
        const view = await getPriorityAccounts(25);
        return ok(`${view.rows.length} priority account${view.rows.length === 1 ? "" : "s"} (${view.lowHidden} low not shown).`, { data: view, links: [{ label: "Open Inbox", href: "/inbox" }] });
      }),
    }),
    get_events: tool({
      description:
        "Events and communities (owner decision 15): each event with how many of our champions (Tier 1 apart), leads and target accounts appear there across its editions, and its next edition (Expected / Confirmed). Use it to answer 'which events should we attend' or 'where does this champion speak'. Counts come only from saved pages.",
      inputSchema: z.object({}),
      execute: run("get_events", false, async () => {
        const r = await summarizeEvents(25);
        // Our own lines, not the screen's: the customer count comes from the CRM and never reaches the model.
        const line = (e: (typeof r.rows)[number]) =>
          `${e.name}: ${e.champions} champions (${e.tier1Champions} Tier 1), ${e.leads} leads, ${e.targetAccounts} target accounts; next ${e.next ? `${e.next.label} (${e.next.status}${e.next.start ? `, ${e.next.start}` : ""})` : "not known"} [event ${e.seriesId}]`;
        return ok(r.rows.length ? r.rows.map(line).join("\n") : "No events recorded yet.", { data: { count: r.rows.length }, links: [{ label: "Open Events", href: "/events" }] });
      }),
    }),
    get_waivers: tool({
      description:
        "Waivers (P9d): FAA Part 107 Certificates of Waiver of public-safety operators (police, sheriff, fire…): operator, account if matched, waiver number, regulations waived in plain words (beyond sight, night, over people), issued and expiration dates, docks the certificate names. Police COAs are not public, so absence proves nothing.",
      inputSchema: z.object({ filter: z.enum(["all", "issued30", "expiring", "dock", "unmatched", "matched"]).optional() }),
      execute: run("get_waivers", false, async ({ filter }) => {
        const r = await summarizeWaivers(filter ?? "all");
        return ok(r.summary, { data: { count: r.count }, links: [{ label: "Open Waivers", href: "/waivers" }] });
      }),
    }),
    get_tenders: tool({
      description:
        "The Tenders page: register notices about drones and docks, in your accounts or not, by lane (early = spec not written yet, closing_soon, open, closed, awarded, cancelled), with buyer, deadline, winning supplier, docks the notice names (with its words) and the bid stage. Use a tender id for decide_bid.",
      inputSchema: z.object({
        lane: z.enum(["early", "closing_soon", "open", "closed", "awarded", "cancelled", "all"]).optional(),
        country: country.optional(),
        accounts: z.enum(["all", "in", "out"]).optional().describe("in = buyer matched to an account; out = not yet"),
      }),
      execute: run("get_tenders", false, async ({ lane, country: c, accounts }) => {
        const r = await summarizeTenders({ lane, country: c ?? null, accounts });
        return ok(r.summary, { data: { count: r.count }, links: [{ label: "Open Tenders", href: "/tenders" }] });
      }),
    }),
    get_run: tool({
      description: "Progress of a background research or discovery run (its steps, pages saved, status). Without an id: the latest runs.",
      inputSchema: z.object({ runId: uuid.optional() }),
      execute: run("get_run", false, async ({ runId }) => {
        const runs = await listResearchRuns({ limit: 20 });
        if (!runId) return ok(`${runs.length} recent runs.`, { data: runs.map((r) => ({ ...r, steps: r.steps.length })) });
        const r = runs.find((x) => x.id === runId);
        return r ? ok(`Run ${r.status}.`, { data: r, links: [{ label: "Research runs", href: "/research?show=runs" }] }) : fail("No recent run with that id.");
      }),
    }),
    plan_region: tool({
      description: "Turn a region word (Nordics, DACH, Benelux, Europe, EU …) or a list of country codes into countries with their language, whether native keywords exist and whether the EU tender register covers them. No cost.",
      inputSchema: z.object({ region: z.string().trim().max(60).optional(), countries: z.array(country).max(60).optional() }),
      execute: run("plan_region", false, async ({ region, countries }) => {
        const codes = region ? (regionCountries(region) ?? []) : (countries ?? []);
        const plan = planCountries(codes.map((c) => c.toUpperCase()));
        if (plan.length === 0) return fail(region ? `"${region}" is not a region I know; give country codes.` : "No countries given.");
        return ok(`${plan.length} countr${plan.length === 1 ? "y" : "ies"}.`, { data: { count: plan.length, countries: plan } });
      }),
    }),
  };

  const database: ToolSet = {
    search_database: tool({
      description:
        "Search everything we hold (saved pages in every language, facts with their quotes, accounts, contacts, events, tenders and waivers, country facts, Kundlis, open AI suggestions) by meaning and by words. Use it first for any question. Filter by country (two letters), account id, kinds and statuses. Each hit has the entity id, a snippet, its status (verified / likely / single_weak / disputed / pending_review…) and the screen link to cite. Pending review is never proof.",
      inputSchema: z.object({
        query: z.string().trim().min(2).max(300).describe("what to find, in any language; names, places, makers, words like dock or drone"),
        country: country.optional(),
        accountId: uuid.optional(),
        kinds: searchKindsInput.optional(),
        k: looseInt(1, 25).default(10),
      }),
      execute: run("search_database", false, async ({ query, country: cc, accountId, kinds: kindWords, k }) => {
        // Unknown kind words are dropped (and named back), never a failed call: 19 Nov 2026 the model sent k as "10".
        const { kinds, dropped } = normalizeSearchKinds(kindWords);
        const r = await searchDatabase(opts.db, query, { country: cc ?? null, accountId: accountId ?? null, kinds }, k);
        const ignored = dropped.length ? ` Ignored kinds ${dropped.map((d) => `"${d}"`).join(", ")} (the kinds are ${SEARCH_KINDS.join(", ")}).` : "";
        const note = `${r.note ? ` ${r.note}` : ""}${ignored}`;
        if (r.slow) return fail(`${r.note ?? SEARCH_TOO_SLOW}${ignored} To read one account, use search_accounts then get_account.`);
        if (r.hits.length === 0) return ok(`Nothing in the database matches.${note} Offer a radar search if the person wants new pages.`, { data: { count: 0 } });
        return ok(`${r.hits.length} matches (${r.mode === "hybrid" ? "meaning + words" : "words only"}).${note}`, {
          data: { count: r.hits.length, hits: r.hits.map((h) => ({ kind: h.kind, id: h.id, chunk: h.chunk, title: h.title, status: h.status, country: h.country, accountId: h.accountId, publishedOn: h.publishedOn, href: h.path, snippet: h.snippet })) },
        });
      }),
    }),
    read_search_result: tool({
      description: "The full text of one search hit (kind, id and chunk from search_database). A saved page has several chunks; read the next one with chunk + 1.",
      inputSchema: z.object({ kind: z.string().trim().min(1).max(40).describe(`the hit's kind: ${SEARCH_KINDS.join(", ")}`), id: uuid, chunk: looseInt(0, 10_000).default(0) }),
      execute: run("read_search_result", false, async ({ kind: kindWord, id, chunk }) => {
        const kind = toSearchKind(kindWord);
        if (!kind) return fail(`"${kindWord}" is not a kind in the index; use the hit's kind (${SEARCH_KINDS.join(", ")}).`);
        const c = await getChunk(opts.db, kind, id, chunk);
        if (!c) return fail("That hit is not in the index.");
        return ok(`${c.title ?? kind} · part ${chunk + 1} of ${c.chunks}\n${c.text}`);
      }),
    }),
    read_saved: tool({
      description: "Read the saved text of a page, from a character offset (default 0), up to 6000 characters.",
      inputSchema: z.object({ itemId: uuid, from: looseInt(0, 100_000_000).default(0), chars: looseInt(200, 6000).default(6000) }),
      execute: run("read_saved", false, async ({ itemId, from, chars }) => {
        const page = await getSavedPage(itemId);
        if (page.status !== "ok") return fail("No such saved page.");
        if (isCrmAddress(page.page.url)) return fail(CRM_PAGE_REFUSAL);
        const snap = await getSnapshotText(page.page);
        if (snap.status === "missing") return fail(snap.message);
        const text = snap.text.slice(from, from + chars);
        return ok(`${page.page.title} · characters ${from}–${from + text.length} of ${snap.text.length}\n${text}`, { links: [{ label: page.page.title, href: `/pages/${itemId}` }] });
      }),
    }),
    list_radar_sources: tool({
      description: "The radar's saved sources (feeds) for an account or a country: id, name, kind, when it last ran, whether it is on. Use an id with run_radar_feed.",
      inputSchema: z.object({ accountId: uuid.optional(), country: country.optional() }),
      execute: run("list_radar_sources", false, async ({ accountId, country: cc }) => {
        if (!accountId && !cc) return fail("Give an account id or a country.");
        let q = opts.db.from("feed").select("id, name, kind, country, enabled, schedule, last_run_at").neq("schedule", "manual").order("last_run_at", { ascending: false, nullsFirst: false }).limit(25);
        q = accountId ? q.eq("account_id", accountId) : q.eq("country", cc ?? "");
        const { data, error } = await q;
        if (error) return fail(error.message);
        return ok(`${data?.length ?? 0} sources.`, { data: { count: data?.length ?? 0, sources: data ?? [] } });
      }),
    }),
  };

  /** The app's own screens, read with the person's client (owner, 18 Nov 2026): counts and lists the screens show. */
  const fromRead = (r: AppRead) => ok(r.summary, { data: r.data, links: r.links });
  const screens: ToolSet = {
    count_accounts: tool({
      description:
        "Count accounts exactly as the screens count them (Markets, Accounts, Leads, Contacts) and list up to 20 examples with links. Use it for every 'how many accounts…' or 'which accounts have…' question instead of search_database. Filters combine (AND): country, agencyType, hasDock (any / dji = known DJI Docks / verified_dji = Verified DJI dock / competitor), dockStage, tier, isLead (MQL), hasChampion, pendingAutoAccept (Added automatically, waiting for Keep or Undo). Returns the count and the definition used, in plain words: state that definition in your answer.",
      inputSchema: countAccountsInput,
      execute: run("count_accounts", false, async (input) => fromRead(await countAccounts(input))),
    }),
    get_markets: tool({
      description:
        "The Markets table: per country its Priority (and why), accounts, accounts with a dock, Accounts with known DJI Docks, Verified DJI docks (and how many set by hand), competitor docks, dock maker not named, open dock tenders and the rules on Chinese drones. Without country: every country with a dock plus totals. Use it to compare countries ('which country has most DJI docks').",
      inputSchema: z.object({ country: country.optional() }),
      execute: run("get_markets", false, async ({ country: cc }) => fromRead(await marketsTable(cc))),
    }),
    get_signals: tool({
      description:
        "The Signals list (buying signals of the last 15 months, newest first) with its quick views (all, priority, money, bids, new_dock, competitor, waiver, check_needed) and filters (type, country, accountId, review = reviewed / pending_review, sinceDays: 7 = this week). Returns the count, each quick view's count and up to 20 signals with links. Pending review signals are not proof.",
      inputSchema: signalsInput,
      execute: run("get_signals", false, async (input) => fromRead(await signalsList(input))),
    }),
    get_contacts: tool({
      description:
        "The Contacts list across accounts: filters country, status (champion / decision_maker / drone_advocate / not_relevant / none = Not checked yet), accountId, hasEmail. Returns the count, the definition and up to 20 contacts (name, title, status, account, email state, role last confirmed) with links. Use it for 'list the champions in…' or 'how many decision makers…'. Public work information only.",
      inputSchema: contactsInput,
      execute: run("get_contacts", false, async (input) => fromRead(await contactsList(input))),
    }),
    get_outreach: tool({
      description:
        "Outreach tracker: every account in outreach with its board column (Target list, Outreach sent, Replied, Meeting set, Converted, Dead), status (Reply waiting, Follow-up due…), next step and due date, last activity, owner, plus Next step coverage and On-time rate. Read-only; nothing is ever sent automatically from the app.",
      inputSchema: z.object({ what: z.string().max(40).optional() }),
      execute: run("get_outreach", false, async () => fromRead(await outreachSummary())),
    }),
    get_jobs: tool({
      description:
        "Settings › Jobs: each background job of the radar and the AI (news, web search, country sources, registers, the AI reader, indexing, auto-accept…) with its status (running / idle / failed / off), last run, last error, 7-day runs and switches; today's pages saved and read; and how many items Added automatically wait for Keep or Undo. Use it for 'is the radar running?' or 'did the jobs fail?'.",
      inputSchema: z.object({}),
      execute: run("get_jobs", false, async () => fromRead(await jobsSummary())),
    }),
    get_history: tool({
      description: "One account's History tab: recorded changes to the account, its facts and its contacts (who, when, from, to, reason; approvers and admins only) and computed changes (tier, stage, dock evidence, priority).",
      inputSchema: z.object({ accountId: uuid }),
      execute: run("get_history", false, async ({ accountId }) => fromRead(await accountHistory(accountId))),
    }),
  };

  const radar: ToolSet = {
    radar_news_search: tool({
      description: "Radar: search the news (Google News) in one country and its language. Returns titles and addresses only; save one with radar_open_and_save. Needs approval unless the person auto-approves radar searches.",
      inputSchema: z.object({ query: z.string().trim().min(2).max(200), country: country.optional() }),
      execute: run("radar_news_search", false, async ({ query, country: cc }) => {
        const t = await webFor(null, cc);
        if (!t.newsOn) return fail("The news lane is switched off (Settings › Research sources).");
        const r = await t.newsSearch(query);
        return ok(r.summary, { data: { count: r.count } });
      }),
    }),
    radar_web_search: tool({
      description: "Radar: search the web (Firecrawl) in one country; write the query in that country's language. For an agency's own site add site:domain to the query. recent = the past year only. Costs search credits; needs approval unless auto-approved.",
      inputSchema: z.object({ query: z.string().trim().min(2).max(200), country: country.optional(), accountId: uuid.optional(), recent: z.boolean().optional() }),
      execute: run("radar_web_search", true, async ({ query, country: cc, accountId, recent }) => {
        const t = await webFor(accountId, cc);
        if (!t.firecrawlOn) return fail("Web search (Firecrawl) is switched off or has no key. Use radar_news_search.");
        const r = await t.webSearch(query, { recent });
        return ok(r.summary, { data: { count: r.count }, costUsd: r.costUsd ?? 0 });
      }),
    }),
    radar_tender_search: tool({
      description: "Radar: the EU tender register (TED) for one country, last 12 months, with optional words. Returns notices you can save with radar_open_and_save.",
      inputSchema: z.object({ country, words: z.string().trim().max(80).default("") }),
      execute: run("radar_tender_search", false, async ({ country: cc, words }) => {
        const t = await webFor(null, cc);
        const r = await t.tenderSearch(words);
        return ok(r.summary, { data: { count: r.count } });
      }),
    }),
    radar_open_and_save: tool({
      description: "Radar: open an address a radar search returned and save it as a source page (the page reader then proposes facts; unknown names wait in Match review; the page joins the index). With accountId it is filed under that account.",
      inputSchema: z.object({ url: z.url().max(2048), accountId: uuid.optional(), country: country.optional() }),
      execute: run("radar_open_and_save", true, async ({ url, accountId, country: cc }) => {
        const t = await webFor(accountId, cc);
        const r = await t.openAndSave(url);
        const id = r.savedItemIds?.[0];
        return r.count > 0 && id
          ? ok(r.summary, { data: { count: 1, savedItemIds: r.savedItemIds }, links: [{ label: "The saved page", href: `/pages/${id}` }], costUsd: r.costUsd ?? 0 })
          : fail(r.summary);
      }),
    }),
    run_radar_feed: tool({
      description: "Radar: run one saved source now (an id from list_radar_sources), with its own searches, switches and budget. New pages are saved and read.",
      inputSchema: z.object({ feedId: uuid }),
      execute: run("run_radar_feed", true, async ({ feedId }) => {
        const r = await runFeed(feedId, "ui", undefined, { autoRead: true });
        return r.status === "failed" ? fail(r.message) : ok(r.message, { data: { count: r.saved }, costUsd: r.costUsd });
      }),
    }),
  };

  const skills: ToolSet = {
    list_skills: tool({
      description: "The skills you can load (name, description, live or draft).",
      inputSchema: z.object({}),
      execute: run("list_skills", false, async () => {
        const { data, error } = await opts.db.from("agent_skill").select("name, description, status, version, origin").neq("status", "retired").order("name");
        if (error) return fail(error.message);
        return ok(`${data?.length ?? 0} skills.`, { data: { count: data?.length ?? 0, skills: data ?? [] } });
      }),
    }),
    load_skill: tool({
      description: "Load a skill's instructions by name (the live version). Do this when a skill in the index matches the task, then follow it.",
      inputSchema: z.object({ name: z.string().trim().max(64) }),
      execute: run("load_skill", false, async ({ name }) => {
        const { data } = await opts.db.from("agent_skill").select("name, version, body_md").eq("name", name).eq("status", "live").maybeSingle();
        return data ? ok(`Skill ${data.name} (version ${data.version}):\n\n${data.body_md}`) : fail(`No live skill named ${name}.`);
      }),
    }),
    preview_skill_file: tool({
      description: "Fetch a SKILL.md from an https address (GitHub links work) and check it. Returns its name, description and full text so you can propose save_skill with origin installed. Nothing is saved.",
      inputSchema: z.object({ url: z.url().max(2048) }),
      execute: run("preview_skill_file", false, async ({ url }) => {
        const raw = rawSkillUrl(url);
        if (!raw.ok) return fail(raw.reason);
        const res = await fetch(raw.url, { headers: { accept: "text/plain, text/markdown, */*" }, signal: AbortSignal.timeout(15_000), redirect: "follow" });
        if (!res.ok) return fail(`The address answered HTTP ${res.status}.`);
        const text = (await res.text()).slice(0, 60_000);
        const parsed = parseSkillFile(text);
        if (!parsed.ok) return fail(parsed.reason);
        return ok(`A valid skill: ${parsed.skill.name}.`, { data: { ...parsed.skill, sourceUrl: raw.url } });
      }),
    }),
    save_skill: tool({
      description:
        "Save a skill: a new one you wrote with the person (origin created) or one fetched with preview_skill_file (origin installed, with its sourceUrl). The card shows the full text and the person approves. A skill is instructions only; it cannot add tools or skip approvals.",
      inputSchema: skillInputSchema,
      execute: run("save_skill", false, async (input) => {
        const { error } = await opts.db.rpc("save_agent_skill", { p_name: input.name, p_description: input.description, p_body_md: input.body, p_origin: input.origin, p_source_url: input.sourceUrl, p_live: input.live, p_reason: "Saved from the Researcher after approval" });
        return error ? fail(error.message) : ok(`Saved ${input.name}${input.live ? " (live)" : " (draft)"}.`, { links: [{ label: "Skills", href: "/settings/ai/skills" }] });
      }),
    }),
  };

  const aiJobs: ToolSet = {
    read_page: tool({
      description: "Run the page reader and the second reader on a saved page again (they propose AI suggestions; names we do not hold wait in Match review).",
      inputSchema: z.object({ itemId: uuid }),
      execute: run("read_page", true, async ({ itemId }) => {
        const provider = aiProviderConfig();
        if (!provider.config) return fail(provider.reason);
        const read = await readPage(opts.db, itemId, { config: provider.config, trigger: "ui" });
        if (read.status !== "succeeded") return fail(read.message);
        let extra = "";
        let cost = read.costUsd;
        if (read.proposals > 0) {
          const v = await verifyPage(opts.db, itemId, { config: provider.config, trigger: "ui" });
          extra = ` ${v.message}`;
          cost += v.costUsd;
        }
        return ok(`${read.message}${extra}`, { data: { count: read.proposals, agencies: read.agencies }, links: [{ label: "The page", href: `/pages/${itemId}` }], costUsd: cost });
      }),
    }),
    translate_page: tool({
      description: "The English of a saved page, when there is one (pages are translated in Chrome the first time someone opens them in the app). Returns the start of the translation.",
      inputSchema: z.object({ itemId: uuid }),
      execute: run("translate_page", true, async ({ itemId }) => {
        const r = await translatePage(opts.db, itemId, "ui");
        if (!r.ok) return fail(r.message);
        const t = await getPageTranslation(itemId);
        return ok(`In English (${r.chars} characters).\n${(t?.text ?? "").slice(0, 3000)}`, { links: [{ label: "The page", href: `/pages/${itemId}` }], costUsd: r.costUsd });
      }),
    }),
  };

  const writes: ToolSet = Object.fromEntries(WRITE_TOOLS.map((name) => [name, tool({
        description: WRITE_TOOL_DESCRIPTIONS[name],
        // The union of the eleven schemas does not narrow per name; each is a plain z.object.
        inputSchema: WRITE_TOOL_INPUTS[name] as unknown as z.ZodType<Record<string, unknown>>,
      })]));

  return { ...database, ...screens, ...reads, ...radar, ...skills, ...aiJobs, ...writes };
}
