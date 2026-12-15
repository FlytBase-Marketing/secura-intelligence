/**
 * Dev only: remove the rows that DB tests and e2e scripts left behind (interrupted runs never ran cleanupRun()).
 *
 *   npx tsx --env-file=.env.local scripts/dev/remove-test-data.ts --dry
 *   REMOVE_CONFIRM=yes npx tsx --env-file=.env.local scripts/dev/remove-test-data.ts
 *
 * Test rows are found by their markers only:
 * - pages: source_item on `https://test-run-<id>.secura.invalid/…` (tests/db/helpers.ts)
 * - accounts: country ZZ, or named "E2E …" (scripts/e2e/ai-off.ts), or created from a test page
 * - people: country ZZ, or resolved from a mention on a test page
 * - saved searches: feeds on a test account or with country ZZ
 * Everything hanging off those rows is removed with them. Users, config and real data stay.
 * Stops without deleting if a real row (outside the test set) points at a test row.
 */
import { createClient } from "@supabase/supabase-js";
import { TEST_DATA_MARKERS as M } from "@/modules/checks";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const DRY = process.argv.includes("--dry");

if (!URL || !KEY) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
if (process.env.REMOVE_CONFIRM !== "yes" && !DRY) throw new Error("Refusing: set REMOVE_CONFIRM=yes (or pass --dry)");
if (process.env.SECURA_ENV === "production" || process.env.NODE_ENV === "production") throw new Error("Refusing to run against production");

const svc = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const t = (name: string) => (svc as any).from(name);

const CHUNK = 100;
const uniq = (...lists: Iterable<string>[]) => [...new Set(lists.flatMap((l) => [...l]))];

/** The database returns at most 1,000 rows per request, so every read is paged (19 Nov 2026: 1,432 test pages were
 *  cut to 1,000 and the safety check then saw the rest as real pages). */
const PAGE = 1000;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function paged<T>(build: () => any, label: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().order("id").range(from, from + PAGE - 1);
    if (error) throw new Error(`select ${label}: ${error.message}`);
    out.push(...((data ?? []) as T[]));
    if ((data ?? []).length < PAGE) return out;
  }
}

async function rows<T = Record<string, string | null>>(table: string, column: string, values: string[], pick: string): Promise<T[]> {
  const out: T[] = [];
  const sel = pick.split(",").map((s) => s.trim()).includes("id") ? pick : `id, ${pick}`;
  for (let i = 0; i < values.length; i += CHUNK) {
    const chunk = values.slice(i, i + CHUNK);
    out.push(...(await paged<T>(() => t(table).select(sel).in(column, chunk), `${table}.${column}`)));
  }
  return out;
}

async function ids(table: string, column: string, values: string[], pick = "id"): Promise<string[]> {
  if (!values.length) return [];
  const r = await rows<Record<string, string | null>>(table, column, values, pick);
  return uniq(r.map((x) => x[pick]).filter((v): v is string => !!v));
}

const removed: Record<string, number> = {};

async function del(table: string, column: string, values: string[]) {
  if (!values.length) return;
  for (let i = 0; i < values.length; i += CHUNK) {
    const { error, count } = await t(table).delete({ count: "exact" }).in(column, values.slice(i, i + CHUNK));
    if (error) throw new Error(`delete ${table}.${column}: ${error.message}`);
    removed[table] = (removed[table] ?? 0) + (count ?? 0);
  }
}

async function unset(table: string, column: string, values: string[]) {
  if (!values.length) return;
  for (let i = 0; i < values.length; i += CHUNK) {
    const { error } = await t(table).update({ [column]: null }).in(column, values.slice(i, i + CHUNK));
    if (error) throw new Error(`unset ${table}.${column}: ${error.message}`);
  }
}

async function main() {
  console.log(`${DRY ? "DRY RUN" : "REMOVE"} on ${new globalThis.URL(URL).hostname}`);

  // 1. Seeds.
  const seedItems = await paged<{ id: string }>(() => t("source_item").select("id").like("normalized_url", M.urlLike), "test pages");
  let items: string[] = seedItems.map((r) => r.id);
  // Later versions of a test page are test pages too.
  for (let n = -1; n !== items.length; ) {
    n = items.length;
    items = uniq(items, await ids("source_item", "origin_item_id", items), await ids("source_item", "supersedes_item_id", items));
  }

  const seedAcc = { data: await paged<{ id: string }>(() => t("account").select("id").or(`country_code.eq.${M.countryCode},canonical_name.like.${M.accountNameLike.replaceAll("%", "*")}`), "test accounts") };
  const mentions = await ids("mention", "source_item_id", items);
  const accounts = uniq(
    (seedAcc.data ?? []).map((r: { id: string }) => r.id),
    await ids("account", "created_from_item_id", items),
    await ids("mention", "id", mentions, "resolved_account_id"),
  );
  const seedPer = { data: await paged<{ id: string }>(() => t("person").select("id").eq("country_code", M.countryCode), "test people") };
  const persons = uniq((seedPer.data ?? []).map((r: { id: string }) => r.id), await ids("mention", "id", mentions, "resolved_person_id"));
  const zzFeeds = { data: await paged<{ id: string }>(() => t("feed").select("id").eq("country", M.countryCode), "test feeds") };
  const namedFeeds = (await Promise.all(M.feedNameLikes.map((p) => paged<{ id: string }>(() => t("feed").select("id").like("name", p), "test feed names")))).flat();
  const feeds = uniq((zzFeeds.data ?? []).map((r: { id: string }) => r.id), namedFeeds.map((r) => r.id), await ids("feed", "account_id", accounts));

  // 1b. Internal sources (team notes, pasted text, files: `secura://…`, no test-run address) that DB tests save as
  // evidence on test accounts or people. One counts as a test item only when every fact it supports is about a test
  // account or person (19 Nov 2026: a test team note on "Agency …" stopped the run).
  {
    const testClaims = new Set(uniq(await ids("claim", "subject_account_id", accounts), await ids("claim", "subject_person_id", persons)));
    const ev = await rows<{ id: string; claim_id: string; source_item_id: string | null }>("claim_evidence", "claim_id", [...testClaims], "id, claim_id, source_item_id");
    const known = new Set(items);
    const candidates = uniq(ev.map((e) => e.source_item_id).filter((s): s is string => !!s && !known.has(s)));
    const internal = (await rows<{ id: string; normalized_url: string }>("source_item", "id", candidates, "id, normalized_url")).filter((s) => s.normalized_url.startsWith("secura://"));
    const all = await rows<{ id: string; claim_id: string; source_item_id: string }>("claim_evidence", "source_item_id", internal.map((s) => s.id), "id, claim_id, source_item_id");
    const onlyTest = internal.filter((s) => all.filter((e) => e.source_item_id === s.id).every((e) => testClaims.has(e.claim_id)));
    items = uniq(items, onlyTest.map((s) => s.id));
  }

  // 2. Dependents.
  const allMentions = uniq(mentions, await ids("mention", "resolved_account_id", accounts), await ids("mention", "resolved_person_id", persons));
  const claims = uniq(
    await ids("claim", "subject_account_id", accounts),
    await ids("claim", "subject_person_id", persons),
    await ids("claim_evidence", "source_item_id", items, "claim_id"),
  );
  const evidence = uniq(await ids("claim_evidence", "claim_id", claims), await ids("claim_evidence", "source_item_id", items));
  const employments = uniq(await ids("employment", "person_id", persons), await ids("employment", "account_id", accounts));
  const champions = uniq(
    await ids("champion", "agency_account_id", accounts),
    await ids("champion", "person_id", persons),
    await ids("champion", "evidence_claim_id", claims),
  );
  const leads = uniq(await ids("lead", "account_id", accounts), await ids("lead", "champion_id", champions), await ids("lead", "first_signal_claim_id", claims));
  const briefs = uniq(await ids("brief", "lead_id", leads), await ids("brief", "champion_id", champions), await ids("brief", "trigger_claim_id", claims));
  const aiRuns = uniq(await ids("ai_run", "source_item_id", items), await ids("ai_run", "account_id", accounts));
  const registerRecords = uniq(await ids("register_record", "source_item_id", items), await ids("register_record", "feed_id", feeds));
  const bids = await ids("bid", "register_record_id", registerRecords);
  const jobRuns = await ids("job_run", "feed_id", feeds);
  const blocks = uniq(await ids("block_list", "account_id", accounts), await ids("block_list", "person_id", persons));
  const series = await ids("event_series", "organiser_account_id", accounts);
  const editions = await ids("event_edition", "series_id", series);

  // 3. Safety: a real mention or a real page's evidence pointing at a test account/person/claim means the set is wrong.
  const itemSet = new Set(items);
  const realMentions = (await rows<{ id: string; source_item_id: string | null }>("mention", "id", allMentions, "id, source_item_id")).filter(
    (m) => m.source_item_id && !itemSet.has(m.source_item_id),
  );
  const realEvidence = (await rows<{ id: string; source_item_id: string | null }>("claim_evidence", "id", evidence, "id, source_item_id")).filter(
    (e) => e.source_item_id && !itemSet.has(e.source_item_id),
  );
  const accSet = new Set(accounts);
  const childAccounts = (await rows<{ id: string }>("account", "parent_account_id", accounts, "id")).filter((a) => !accSet.has(a.id));
  const mergedAccounts = (await rows<{ id: string }>("account", "merged_into_id", accounts, "id")).filter((a) => !accSet.has(a.id));
  // Import rows decided onto a test account cannot lose the account (CHECK import_row_decided_outcome), so a test
  // import batch (every row on a test account or on none; tests/db/p6d-universe-import.test.ts) is removed whole
  // (23 Nov 2026: test-mtmsndrbfc.csv stopped the run). A decided row on a test account in any other batch is a problem.
  const decidedOnTest = await rows<{ id: string; batch_id: string }>("import_row", "account_id", accounts, "id, batch_id");
  const batchRows = await rows<{ id: string; batch_id: string; account_id: string | null }>(
    "import_row", "batch_id", uniq(decidedOnTest.map((r) => r.batch_id)), "id, batch_id, account_id",
  );
  const mixedBatches = uniq(batchRows.filter((r) => r.account_id && !accSet.has(r.account_id)).map((r) => r.batch_id));
  const importBatches = uniq(decidedOnTest.map((r) => r.batch_id)).filter((b) => !mixedBatches.includes(b));
  const importRows = batchRows.filter((r) => importBatches.includes(r.batch_id)).map((r) => r.id);
  const decidedInRealBatches = decidedOnTest.filter((r) => mixedBatches.includes(r.batch_id));
  const problems = { realMentions, realEvidence, childAccounts, mergedAccounts, decidedInRealBatches };
  const bad = Object.entries(problems).filter(([, v]) => v.length);
  if (bad.length) {
    for (const [k, v] of bad) console.error(`${k}:`, v);
    throw new Error("Real rows point at test rows; nothing deleted. Check the list above.");
  }

  console.table({
    source_item: items.length, account: accounts.length, person: persons.length, feed: feeds.length,
    mention: allMentions.length, claim: claims.length, claim_evidence: evidence.length, employment: employments.length,
    champion: champions.length, lead: leads.length, brief: briefs.length, ai_run: aiRuns.length,
    register_record: registerRecords.length, bid: bids.length, job_run: jobRuns.length, block_list: blocks.length,
    event_series: series.length, event_edition: editions.length, import_batch: importBatches.length, import_row: importRows.length,
  });
  if (DRY) return;

  // 4. Delete, children first.
  await unset("lead", "brief_id", briefs);
  await del("brief", "id", briefs);
  await del("lead", "id", leads);
  await del("champion", "id", champions);
  for (const c of ["target_account_id", "connector_account_id"]) await del("warm_path", c, accounts);
  for (const c of ["target_person_id", "connector_person_id"]) await del("warm_path", c, persons);
  // CRM rows are Argus's; unlink only.
  for (const c of ["account_id", "candidate_account_id"]) await unset("crm_link", c, accounts);
  await unset("crm_link", "person_id", persons);
  await unset("crm_link", "mention_id", allMentions);
  await unset("import_row", "match_account_id", accounts);
  await unset("account", "created_from_import_row_id", importRows);
  await unset("mention", "import_row_id", importRows);
  await del("import_row", "id", importRows);
  await del("import_batch", "id", importBatches);
  await del("suppression", "account_id", accounts);
  await del("account_relationship", "from_account_id", accounts);
  await del("account_relationship", "to_account_id", accounts);
  await del("account_relationship", "evidence_claim_id", claims);

  await del("bid_document", "bid_id", bids);
  await del("bid", "id", bids);
  await del("register_record", "id", registerRecords);

  for (const c of ["account_id", "person_id", "source_item_id", "claim_id", "mention_id", "ai_run_id"]) {
    await del("research_answer", c, c === "account_id" ? accounts : c === "person_id" ? persons : c === "source_item_id" ? items : c === "claim_id" ? claims : c === "mention_id" ? allMentions : aiRuns);
  }
  await del("kundli_doc", "account_id", accounts);
  await del("kundli_doc", "ai_run_id", aiRuns);
  await del("source_item_translation", "source_item_id", items);
  await del("source_item_translation", "ai_run_id", aiRuns);
  // V7 tables (10–11 Nov 2026) that point at test rows.
  for (const t of ["account_brief", "contact_summary", "country_summary", "event_why_go", "signal_summary"]) await del(t, "ai_run_id", aiRuns);
  await unset("country_fact", "ai_run_id", aiRuns);
  await del("account_brief", "account_id", accounts);
  await del("contact_summary", "person_id", persons);
  for (const t of ["account_change", "account_derived_snapshot", "account_watch", "event_meeting", "account_research", "account_review_status"]) await del(t, "account_id", accounts);
  await del("event_meeting", "person_id", persons);
  await unset("framework", "framework_holder_account_id", accounts);
  await del("country_fact", "source_item_id", items);
  await del("framework", "source_item_id", items);
  await del("ai_run_step", "ai_run_id", aiRuns);
  await del("ai_run", "id", aiRuns);

  await del("block_hit", "mention_id", allMentions);
  await del("block_hit", "source_item_id", items);
  await del("block_hit", "block_id", blocks);
  await unset("mention", "blocked_by_id", blocks);
  await unset("import_row", "blocked_by_id", blocks);
  await del("block_list", "id", blocks);

  await del("page_triage", "source_item_id", items);
  await del("feed_hit", "source_item_id", items);
  await del("feed_hit", "feed_id", feeds);
  await unset("feed_hit", "account_hint_id", accounts);
  await del("ai_alert", "job_run_id", jobRuns);
  await unset("feed_hit", "job_run_id", jobRuns);
  await del("job_run", "id", jobRuns);
  await del("feed_query", "feed_id", feeds);
  await del("feed", "id", feeds);

  await del("event_presence", "account_id", accounts);
  await del("event_presence", "source_item_id", items);
  await del("event_appearance", "person_id", persons);
  await del("event_appearance", "evidence_claim_id", claims);
  await del("event_appearance", "edition_id", editions);
  await del("community_membership", "person_id", persons);
  await del("community_membership", "evidence_claim_id", claims);

  // The Researcher's search index (derived data, S-local-50) points at accounts and pages.
  await del("search_chunk", "account_id", accounts);
  await del("search_chunk", "source_item_id", items);
  await del("search_chunk", "entity_id", uniq(accounts, persons, claims, items));
  await del("claim_evidence", "id", evidence);
  await del("audit_log", "source_item_id", items);
  await del("audit_log", "entity_id", uniq(items, allMentions, accounts, persons, claims, evidence, employments, champions, leads, briefs, feeds, bids, registerRecords));
  await unset("employment", "verified_by_claim_id", claims);
  await del("claim", "id", claims);
  await del("mention", "id", allMentions);
  for (const t of ["event_meeting", "event_participation", "event_why_go"]) await del(t, "edition_id", editions);
  await del("event_edition", "id", editions);
  await del("event_series", "id", series);
  await del("employment", "id", employments);
  await del("person_email", "person_id", persons);
  await unset("person", "merged_into_id", persons);
  await del("person", "id", persons);
  await del("account_alias", "account_id", accounts);
  await del("account_alias", "source_item_id", items);
  await del("account_dfr_profile", "account_id", accounts);
  // S-local-51 Auto-accept batches of these accounts (after every row that points at them).
  const batches = await ids("auto_accept_batch", "account_id", accounts);
  await del("audit_log", "accept_batch_id", batches);
  await del("audit_log", "entity_id", batches);
  await del("auto_accept_item_review", "batch_id", batches);
  await del("auto_accept_batch", "id", batches);
  await unset("account", "merged_into_id", accounts);
  await unset("account", "parent_account_id", accounts);
  await del("account", "id", accounts);
  // Copies point at their original (origin_item_id / supersedes_item_id): delete leaves first.
  let left = items;
  while (left.length) {
    const refs = new Set(
      (await rows<{ origin_item_id: string | null; supersedes_item_id: string | null }>("source_item", "id", left, "origin_item_id, supersedes_item_id")).flatMap((r) => [r.origin_item_id, r.supersedes_item_id]).filter((x): x is string => Boolean(x)),
    );
    const leaves = left.filter((id) => !refs.has(id));
    if (!leaves.length) throw new Error("source_item: copy cycle, cannot order the delete");
    await del("source_item", "id", leaves);
    left = left.filter((id) => refs.has(id));
  }

  console.log("Removed:");
  console.table(removed);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
