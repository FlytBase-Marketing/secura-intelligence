import { createHash, randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/shared/db/types";

/**
 * Shared helpers for the P3 database tests (dev Supabase project only).
 * Every row a test creates is tagged with this run's id (source_item URLs on
 * `test-run-<id>.secura.invalid`) or collected in `created`, so cleanupRun()
 * can remove exactly this run's rows with the service-role key.
 */

export const runDbTests = process.env.RUN_DB_TESTS === "1";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.SUPABASE_ANON_KEY ?? "";
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? anonKey;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export type Db = SupabaseClient<Database>;
/** Untyped client, for calls the generated types do not allow (privilege probes). */
export type LooseDb = SupabaseClient;
export type Role = "member" | "approver" | "admin";

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

let service: Db | null = null;
export function serviceClient(): Db {
  service ??= createClient<Database>(url, serviceKey, noSession);
  return service;
}

export function anonClient(): Db {
  return createClient<Database>(url, anonKey, noSession);
}

export function loose(db: Db): LooseDb {
  return db as unknown as LooseDb;
}

// ---------------------------------------------------------------------------
// Test users
// ---------------------------------------------------------------------------

const PASSWORD_SEED = "secura-p3-db-tests";

export const testEmail = (role: Role) => `p3-test-${role}@flytbase.com`;
const testPassword = (role: Role) =>
  `${createHash("sha256").update(`${PASSWORD_SEED}:${role}`).digest("hex").slice(0, 24)}Aa1!`;

async function findUserId(email: string): Promise<string | null> {
  const { data, error } = await serviceClient().from("app_user").select("id").ilike("email", email).maybeSingle();
  if (error) throw new Error(`app_user lookup failed: ${error.message}`);
  return data?.id ?? null;
}

/** Ensures the auth user + app_user row exist with the given role; returns the user id. */
export async function ensureTestUser(role: Role): Promise<string> {
  const svc = serviceClient();
  const email = testEmail(role);
  let id = await findUserId(email);
  if (!id) {
    const { data, error } = await svc.auth.admin.createUser({
      email,
      password: testPassword(role),
      email_confirm: true,
    });
    // Another test file may have created it at the same moment.
    id = data.user?.id ?? (await findUserId(email));
    if (!id) throw new Error(`could not create test user ${email}: ${error?.message ?? "unknown"}`);
  }
  const { error } = await svc.from("app_user").update({ role, active: true }).eq("id", id);
  if (error) throw new Error(`could not set role for ${email}: ${error.message}`);
  return id;
}

const sessions = new Map<Role, Promise<{ db: Db; userId: string }>>();

async function signIn(role: Role): Promise<{ db: Db; userId: string }> {
  const userId = await ensureTestUser(role);
  const db = createClient<Database>(url, publishableKey, noSession);
  let { error } = await db.auth.signInWithPassword({ email: testEmail(role), password: testPassword(role) });
  if (error) {
    // Reset the password once (e.g. the user was created by hand), then retry.
    await serviceClient().auth.admin.updateUserById(userId, { password: testPassword(role) });
    ({ error } = await db.auth.signInWithPassword({ email: testEmail(role), password: testPassword(role) }));
  }
  if (error) throw new Error(`sign-in as ${role} failed: ${error.message}`);
  return { db, userId };
}

/** An authenticated client whose JWT carries `user_role` = role (access token hook). */
export async function signInAs(role: Role): Promise<Db> {
  if (!sessions.has(role)) sessions.set(role, signIn(role));
  const session = sessions.get(role);
  if (!session) throw new Error("unreachable");
  return (await session).db;
}

export async function userIdOf(role: Role): Promise<string> {
  await signInAs(role);
  const session = sessions.get(role);
  if (!session) throw new Error("unreachable");
  return (await session).userId;
}

// ---------------------------------------------------------------------------
// Run isolation
// ---------------------------------------------------------------------------

/** One id per test file (vitest isolates modules per file). */
export const RUN_ID = randomBytes(5).toString("hex");

const urlPrefix = (runId: string) => `https://test-run-${runId}.secura.invalid/`;
export const testUrl = (path: string) => `${urlPrefix(RUN_ID)}${path.replace(/^\/+/, "")}`;

export const fakeHash = (seed: string) => createHash("sha256").update(`${RUN_ID}:${seed}`).digest("hex");

/** A distinct random word, so names never fuzzy-match each other across runs. */
export const token = () =>
  Array.from(randomBytes(10), (b) => "bcdfghjklmnpqrstvwxz"[b % 20]).join("");

/** Ids created in this run that the URL prefix alone cannot find. */
export const created = {
  accounts: new Set<string>(),
  persons: new Set<string>(),
  claims: new Set<string>(),
  mentions: new Set<string>(),
  items: new Set<string>(),
  eventSeries: new Set<string>(),
  editions: new Set<string>(),
};

export function expectData<R extends { data: unknown; error: { message: string } | null }>(
  res: R,
  what: string,
): NonNullable<R["data"]> {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  if (res.data === null || res.data === undefined) throw new Error(`${what}: no data`);
  return res.data as NonNullable<R["data"]>;
}

// ---------------------------------------------------------------------------
// Builders (writes go through the RPCs, as the app does)
// ---------------------------------------------------------------------------

export type Tier = "primary" | "strong" | "weak";

/** Owner decision 25 (S-local-56): saves a Fit + Intent score through the app's RPC (80 / 80 = Tier 1). */
export async function setScore(db: Db, accountId: string, fit = 80, intent = 80): Promise<{ score: number; tier: number }> {
  const rule = expectData(await serviceClient().from("rule_version").select("id").eq("rule", "scoring").is("valid_to", null).limit(1).single(), "scoring rule");
  const data = expectData(
    await db.rpc("save_account_score", { p_account_id: accountId, p_fit: fit, p_intent: intent, p_breakdown: { items: [] }, p_rule_version_id: rule.id }),
    "save_account_score",
  );
  return data as unknown as { score: number; tier: number };
}

export async function addItem(
  db: Db,
  path: string,
  tier: Tier,
  hashSeed: string = path,
  /** The page's publish date (`YYYY-MM-DD`); S-local-64 needs a dated proof for a lead's dock. */
  publishDate?: string,
): Promise<{ item_id: string; created: boolean }> {
  if (tier === "weak") {
    // S-local-81: add_source_item never stores Weak any more (only a host the owner lists in weakHosts). Tests that
    // need a Weak origin (rules 9.1 / 9.2 parity, rows saved before v4) insert one the way such a row looks.
    const row = expectData(
      await serviceClient()
        .from("source_item")
        .insert({ url: testUrl(path), normalized_url: testUrl(path), content_hash: fakeHash(hashSeed), tier: "weak", publish_date: publishDate })
        .select("id")
        .single(),
      `insert weak item ${path}`,
    );
    created.items.add(row.id);
    return { item_id: row.id, created: true };
  }
  const rows = expectData(
    await db.rpc("add_source_item", {
      p_url: testUrl(path),
      p_normalized_url: testUrl(path),
      p_content_hash: fakeHash(hashSeed),
      p_tier: tier,
      p_publish_date: publishDate,
    }),
    `add_source_item ${path}`,
  );
  const row = rows[0];
  if (!row) throw new Error(`add_source_item ${path}: no row`);
  created.items.add(row.item_id);
  return row;
}

/** Inserts an organisation mention with the service key (no mention RPC exists in P3). */
export async function addMention(sourceItemId: string, rawText: string, kind: "account" | "person" = "account") {
  const row = expectData(
    await serviceClient()
      .from("mention")
      .insert({ source_item_id: sourceItemId, entity_kind: kind, raw_text: rawText })
      .select("id")
      .single(),
    "insert mention",
  );
  created.mentions.add(row.id);
  return row.id;
}

/** Item → mention → create_account(); returns the account id. */
export async function newAccount(
  db: Db,
  opts: { name?: string; kind?: string; country?: string; reason?: string } = {},
): Promise<string> {
  const name = opts.name ?? `Agency ${token()}`;
  const item = await addItem(db, `acct/${token()}`, "strong");
  const mention = await addMention(item.item_id, name);
  const id = expectData(
    await db.rpc("create_account", {
      p_kind: opts.kind ?? "agency",
      p_canonical_name: name,
      p_country_code: opts.country ?? "ZZ",
      p_mention_id: mention,
      p_reason: opts.reason,
    }),
    `create_account ${name}`,
  );
  created.accounts.add(id);
  return id;
}

export async function newClaim(
  db: Db,
  args: Database["public"]["Functions"]["create_claim"]["Args"],
): Promise<string> {
  const id = expectData(await db.rpc("create_claim", args), "create_claim");
  created.claims.add(id);
  return id;
}

export async function addEvidence(
  db: Db,
  claimId: string,
  itemId: string,
  stance: "supports" | "contradicts" = "supports",
  quote = "The unit is operating docked drones.",
): Promise<string> {
  return expectData(
    await db.rpc("add_evidence", { p_claim_id: claimId, p_source_item_id: itemId, p_quote: quote, p_stance: stance }),
    "add_evidence",
  );
}

export async function readClaim(db: Db, claimId: string) {
  return expectData(
    await db
      .from("claim")
      .select("id, confidence, disputed, confidence_override, claim_key, subject_account_id")
      .eq("id", claimId)
      .single(),
    "read claim",
  );
}

// ---------------------------------------------------------------------------
// Cleanup
// ---------------------------------------------------------------------------

const CHUNK = 100;

async function selectIds(
  table: keyof Database["public"]["Tables"],
  column: string,
  values: string[],
  pick = "id",
): Promise<string[]> {
  const out: string[] = [];
  const svc = loose(serviceClient());
  for (let i = 0; i < values.length; i += CHUNK) {
    const { data, error } = await svc.from(table).select(pick).in(column, values.slice(i, i + CHUNK));
    if (error) throw new Error(`cleanup select ${table}.${column}: ${error.message}`);
    for (const row of (data ?? []) as unknown as Record<string, string | null>[]) {
      const v = row[pick];
      if (v) out.push(v);
    }
  }
  return out;
}

async function deleteIn(table: keyof Database["public"]["Tables"], column: string, values: string[]) {
  const svc = loose(serviceClient());
  for (let i = 0; i < values.length; i += CHUNK) {
    const { error } = await svc.from(table).delete().in(column, values.slice(i, i + CHUNK));
    if (error) throw new Error(`cleanup delete ${table}.${column}: ${error.message}`);
  }
}

const uniq = (...lists: Iterable<string>[]) => [...new Set(lists.flatMap((l) => [...l]))];

/** Deletes everything this run created, in FK-safe order (service key). */
export async function cleanupRun(runId: string = RUN_ID): Promise<void> {
  if (!runDbTests) return;
  const svc = serviceClient();

  const { data: itemRows, error } = await svc
    .from("source_item")
    .select("id")
    .like("normalized_url", `${urlPrefix(runId)}%`);
  if (error) throw new Error(`cleanup items: ${error.message}`);
  const items = uniq(
    (itemRows ?? []).map((r) => r.id),
    runId === RUN_ID ? created.items : [],
  );
  const own = runId === RUN_ID;

  const mentions = uniq(await selectIds("mention", "source_item_id", items), own ? created.mentions : []);
  const accounts = uniq(
    own ? created.accounts : [],
    await selectIds("account", "created_from_item_id", items),
    await selectIds("mention", "id", mentions, "resolved_account_id"),
    await selectIds("account_alias", "source_item_id", items, "account_id"),
  );
  const persons = uniq(own ? created.persons : [], await selectIds("mention", "id", mentions, "resolved_person_id"));
  const claims = uniq(
    own ? created.claims : [],
    await selectIds("claim_evidence", "source_item_id", items, "claim_id"),
    await selectIds("claim", "subject_account_id", accounts),
    await selectIds("claim", "subject_person_id", persons),
  );
  const evidence = uniq(
    await selectIds("claim_evidence", "claim_id", claims),
    await selectIds("claim_evidence", "source_item_id", items),
  );
  const series = own ? [...created.eventSeries] : [];
  const editions = uniq(
    own ? created.editions : [],
    await selectIds("mention", "id", mentions, "resolved_edition_id"),
    await selectIds("event_edition", "series_id", series),
  );
  const employments = uniq(
    await selectIds("employment", "person_id", persons),
    await selectIds("employment", "account_id", accounts),
  );

  // Rows of later phases that point at this run's accounts, persons or claims (P6a/P6c/P7).
  const leads = uniq(await selectIds("lead", "account_id", accounts), await selectIds("lead", "first_signal_claim_id", claims));
  if (leads.length) await loose(svc).from("lead").update({ brief_id: null }).in("id", leads);
  await deleteIn("brief", "lead_id", leads);
  await deleteIn("lead", "id", leads);
  await deleteIn("champion", "agency_account_id", accounts);
  await deleteIn("champion", "person_id", persons);
  await deleteIn("champion", "evidence_claim_id", claims);
  await deleteIn("warm_path", "target_account_id", accounts);
  await deleteIn("warm_path", "connector_account_id", accounts);
  await deleteIn("warm_path", "target_person_id", persons);
  await deleteIn("warm_path", "connector_person_id", persons);
  await deleteIn("crm_link", "account_id", accounts);
  await deleteIn("crm_link", "person_id", persons);
  await deleteIn("suppression", "account_id", accounts);
  // S-local-35/36 rows that point at this run's accounts.
  await deleteIn("account_change", "account_id", accounts);
  await deleteIn("account_derived_snapshot", "account_id", accounts);
  await deleteIn("account_watch", "account_id", accounts);

  // S-local-44 program links (and any other links) that touch this run's accounts or claims.
  const rels = uniq(
    await selectIds("account_relationship", "from_account_id", accounts),
    await selectIds("account_relationship", "to_account_id", accounts),
    await selectIds("account_relationship", "evidence_claim_id", claims),
  );
  await deleteIn("account_relationship", "id", rels);

  await deleteIn("research_answer", "mention_id", mentions);
  await deleteIn("research_answer", "source_item_id", items);
  await deleteIn("research_answer", "account_id", accounts);
  await deleteIn("page_triage", "source_item_id", items);
  await deleteIn("feed_hit", "source_item_id", items);
  await deleteIn("claim_evidence", "id", evidence);
  // The Researcher's index (S-local-50) may have indexed this run's accounts or pages while the test ran.
  await deleteIn("search_chunk", "account_id", accounts);
  await deleteIn("search_chunk", "source_item_id", items);
  await deleteIn("audit_log", "source_item_id", items);
  await deleteIn(
    "audit_log",
    "entity_id",
    uniq(items, mentions, accounts, persons, claims, evidence, employments, series, editions),
  );
  // S-local-61: a job check links its job to the fact; unlink before the facts go.
  for (let i = 0; i < claims.length; i += CHUNK) {
    const { error } = await svc.from("employment").update({ verified_by_claim_id: null }).in("verified_by_claim_id", claims.slice(i, i + CHUNK));
    if (error) throw new Error(`cleanup unlink employment.verified_by_claim_id: ${error.message}`);
  }
  await deleteIn("claim", "id", claims);
  await deleteIn("mention", "id", mentions);
  await deleteIn("event_edition", "id", editions);
  await deleteIn("event_series", "id", series);
  // S-local-121 outreach tracker rows of this run's accounts and people (children before the rows they point at).
  for (const col of ["account_id", "via_account_id"]) await deleteIn("gmail_thread", col, accounts);
  await deleteIn("gmail_thread", "person_id", persons);
  const touches = uniq(
    await selectIds("outreach_touch", "account_id", accounts),
    await selectIds("outreach_touch", "via_account_id", accounts),
    await selectIds("outreach_touch", "person_id", persons),
  );
  await deleteIn("outreach_next_step", "account_id", accounts);
  await deleteIn("outreach_next_step", "done_touch_id", touches);
  await deleteIn("outreach_touch", "id", touches);
  await deleteIn("outreach_route", "from_account_id", accounts);
  await deleteIn("outreach_route", "to_account_id", accounts);
  await deleteIn("outreach_account", "account_id", accounts);
  await deleteIn("outreach_contact", "person_id", persons);
  await deleteIn("account_alias", "account_id", accounts);
  await deleteIn("account_research", "account_id", accounts); // S-local-112
  await deleteIn("account_review_status", "account_id", accounts); // S-local-112
  await deleteIn("account_dfr_profile", "account_id", accounts);
  await deleteIn("employment", "id", employments);
  await deleteIn("person_email", "person_id", persons);
  await deleteIn("person", "id", persons);
  // S-local-51 Auto-accept batches of this run's accounts (after every row that points at them).
  const batches = await selectIds("auto_accept_batch", "account_id", accounts);
  await deleteIn("audit_log", "accept_batch_id", batches);
  await deleteIn("audit_log", "entity_id", batches);
  await deleteIn("auto_accept_item_review", "batch_id", batches);
  await deleteIn("auto_accept_batch", "id", batches);
  await deleteIn("account", "id", accounts);
  await deleteIn("source_item", "id", items);
}

/** create_person with a reason (no mention); returns the person id. */
export async function newPerson(db: Db, fullName: string = `Chief ${token()}`): Promise<string> {
  const id = expectData(
    await db.rpc("create_person", { p_full_name: fullName, p_country_code: "ZZ", p_reason: "named on agency site" }),
    `create_person ${fullName}`,
  );
  created.persons.add(id);
  return id;
}

/** Moves a claim's created_at back by `days` (service key), for queue age and order. */
export async function backdateClaim(claimId: string, days: number): Promise<void> {
  const at = new Date(Date.now() - days * 86_400_000).toISOString();
  const { error } = await serviceClient().from("claim").update({ created_at: at }).eq("id", claimId);
  if (error) throw new Error(`backdate claim: ${error.message}`);
}

/**
 * S-local-12: a fact gets a date only with the words that state it, on a page
 * that is already proof for it (the app's own order: fact → proof → date).
 */
export async function dateFact(
  db: Db,
  claimId: string,
  itemId: string,
  date: string,
  words: string,
  precision: "day" | "month" | "year" = "day",
): Promise<void> {
  const { error } = await db.rpc("set_claim_date", {
    p_claim_id: claimId,
    p_event_date: date,
    p_date_precision: precision,
    p_date_quote: words,
    p_source_item_id: itemId,
  });
  if (error) throw new Error(`set_claim_date: ${error.message}`);
}
