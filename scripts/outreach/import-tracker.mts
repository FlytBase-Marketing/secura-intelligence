/**
 * Import the stand-alone outreach tracker into Secura (owner decision 32, O1 step 7). Dry run by default.
 *
 *   node ~/.openclaw/workspace/outreach-tracker/tracker-v1.mjs export > tracker-export.json   (read-only export)
 *   npx tsx --env-file=.env.local scripts/outreach/import-tracker.mts --file tracker-export.json [--decisions d.json]
 *   ... --write --as <email>     write as that person (same RPCs and audit as the screens)
 *
 * Accounts: matched by the tracker's secura_id (following merges), else the exact name in the same country; the rest
 * go to the decisions file ("match": an account id, or "skip"). Partners never contacted and with no link are left
 * out (they are already Secura partners) unless --include-idle-partners. Contacts: matched by work email, else by name
 * at the matched account; the rest are listed for Add person. Activities, next steps and partner links follow their
 * accounts. Gmail tokens are not imported (each person connects Gmail again); thread and message ids are kept on the
 * activities so a later Gmail sync does not add them twice. Safe to run twice: accounts already in outreach and
 * activities already present (same account, date, channel, direction and notes) are skipped.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type Acc = { id: string; name: string; type: string; country: string | null; secura_id: string | null; qualified_at: string | null; closed_reason: string | null; notes: string | null };
type Contact = { id: string; account_id: string; name: string; email: string | null; linkedin: string | null; phone: string | null; notes: string | null; role: string | null };
type Touch = {
  id: string;
  account_id: string;
  contact_id: string | null;
  target_account_ids: string[] | null;
  target_account_id: string | null;
  touched_on: string;
  channel: string;
  direction: string;
  outcome: string;
  event_name: string | null;
  next_followup: string | null;
  notes: string | null;
  actioned: boolean | null;
  delegated_to: string | null;
  delegated_flyter: string | null;
  gmail_thread_id: string | null;
  gmail_message_id: string | null;
  from_email: string | null;
  from_name: string | null;
};
type Link = { from_account_id: string; to_account_id: string; link_type: string; source: string | null };
type Step = { account_id: string; action: string; due_on: string; owner: string | null; done_at: string | null; cleared_at: string | null };
type Export = { accounts: Acc[]; contacts: Contact[]; touches: Touch[]; account_links: Link[]; next_steps?: Step[] };

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(n);
const val = (n: string) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};
const file = val("--file");
if (!file) throw new Error("Give --file <tracker export JSON>.");
const decisionsPath = val("--decisions") ?? file.replace(/\.json$/, "") + "-decisions.json";
const WRITE = flag("--write");
/** An activity already in Secura on the same account, day, channel and direction (e.g. one logged by hand before):
 *  skip = keep Secura's, replace = void Secura's (reason given) and import the tracker's, both = import anyway. */
const SAME_DAY = (val("--same-day") ?? "skip") as "skip" | "replace" | "both";
if (!["skip", "replace", "both"].includes(SAME_DAY)) throw new Error("--same-day must be skip, replace or both.");
const AS = val("--as");
if (WRITE && !AS) throw new Error("--write needs --as <email>: the person the import is written as.");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !service || !publishable) throw new Error("Run with --env-file=.env.local.");
const svc = createClient(url, service, { auth: { persistSession: false } });

const D = JSON.parse(readFileSync(file, "utf8")) as Export;
const norm = (s: string | null | undefined) => (s ?? "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** The tracker stored some notes with HTML codes (&#39; &amp;): plain text again. */
const plain = (v: string | null) =>
  v === null ? null : v.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const FIXCC: Record<string, string> = { UK: "GB", EL: "GR", DD: "DE" };
const cc = (c: string | null) => {
  const x = (c ?? "").trim().toUpperCase();
  return x ? (FIXCC[x] ?? x) : null;
};

// --- Previous decisions (match / skip by tracker account id) -------------------------------------------------
type SameDayChoice = "skip" | "replace" | "both";
type Decisions = {
  accounts: Record<string, { name: string; country: string | null; type: string; match: string | "skip" | "" }>;
  contacts: Array<{ tracker: string; name: string; account: string; email: string | null; note: string }>;
  /** Per activity already in Secura on the same day: key `date|account id|channel|direction`. */
  sameDay?: Record<string, { account: string; secura: string | null; tracker: string | null; action: SameDayChoice | "" }>;
};
let prior: Decisions = { accounts: {}, contacts: [] };
try {
  prior = JSON.parse(readFileSync(decisionsPath, "utf8")) as Decisions;
} catch {
  /* first run */
}

// --- Which tracker accounts come in -----------------------------------------------------------------------------
const active = new Set<string>();
for (const t of D.touches) {
  active.add(t.account_id);
  for (const x of t.target_account_ids ?? (t.target_account_id ? [t.target_account_id] : [])) active.add(x);
  if (t.delegated_to) active.add(t.delegated_to);
}
for (const l of D.account_links) {
  active.add(l.from_account_id);
  active.add(l.to_account_id);
}
for (const s of D.next_steps ?? []) active.add(s.account_id);
const wanted = D.accounts.filter((a) => a.type !== "partner" || active.has(a.id) || flag("--include-idle-partners"));
const idlePartners = D.accounts.length - wanted.length;

// --- Match accounts -------------------------------------------------------------------------------------------
async function live(id: string): Promise<string | null> {
  let cur = id;
  for (let i = 0; i < 10; i++) {
    const { data, error } = await svc.from("account").select("id, merged_into_id").eq("id", cur).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    if (!data.merged_into_id) return data.id as string;
    cur = data.merged_into_id as string;
  }
  return null;
}
const map = new Map<string, string>(); // tracker account id → Secura account id
const unmatched: Acc[] = [];
let bySecuraId = 0;
let byName = 0;
let byDecision = 0;
let skipped = 0;
for (const a of wanted) {
  const d = prior.accounts[a.id];
  if (d?.match === "skip") {
    skipped++;
    continue;
  }
  if (d?.match) {
    const id = await live(d.match);
    if (id) {
      map.set(a.id, id);
      byDecision++;
      continue;
    }
  }
  if (a.secura_id && /^[0-9a-f-]{36}$/i.test(a.secura_id)) {
    const id = await live(a.secura_id);
    if (id) {
      map.set(a.id, id);
      bySecuraId++;
      continue;
    }
  }
  const country = cc(a.country);
  let q = svc.from("account").select("id, canonical_name").is("merged_into_id", null).ilike("canonical_name", a.name.trim());
  if (country) q = q.eq("country_code", country);
  const { data, error } = await q.limit(2);
  if (error) throw error;
  const hits = (data ?? []).filter((r) => norm(r.canonical_name as string) === norm(a.name));
  if (hits.length === 1 && hits[0]) {
    map.set(a.id, hits[0].id as string);
    byName++;
  } else unmatched.push(a);
}

// --- Match contacts -------------------------------------------------------------------------------------------
const personOf = new Map<string, string>(); // tracker contact id → person id
const contactTodo: Decisions["contacts"] = [];
for (const c of D.contacts) {
  const acc = map.get(c.account_id);
  if (!acc) continue;
  if (c.email) {
    const { data, error } = await svc.from("person_email").select("person_id").eq("email", c.email.trim().toLowerCase()).limit(1);
    if (error) throw error;
    if (data?.[0]) {
      personOf.set(c.id, data[0].person_id as string);
      continue;
    }
  }
  const { data: jobs, error } = await svc.from("employment").select("person_id, person:person!employment_person_id_fkey(full_name, merged_into_id)").eq("account_id", acc).limit(500);
  if (error) throw error;
  const hit = (jobs ?? []).find((j) => {
    const p = j.person as unknown as { full_name: string; merged_into_id: string | null } | null;
    return p && !p.merged_into_id && norm(p.full_name) === norm(c.name);
  });
  if (hit) personOf.set(c.id, hit.person_id as string);
  else contactTodo.push({ tracker: c.id, name: c.name, account: D.accounts.find((a) => a.id === c.account_id)?.name ?? "", email: c.email, note: `Add with Add person on the account (title ${c.role ?? "-"}, phone ${c.phone ?? "-"}, LinkedIn ${c.linkedin ?? "-"})` });
}

// --- Plan the rest --------------------------------------------------------------------------------------------
const CHANNEL: Record<string, string> = { via_vendor: "other" };
const touches = D.touches
  .filter((t) => map.has(t.account_id))
  .map((t) => ({
    t,
    fields: {
      account_id: map.get(t.account_id),
      person_id: t.contact_id ? (personOf.get(t.contact_id) ?? null) : null,
      about_account_ids: (t.target_account_ids ?? (t.target_account_id ? [t.target_account_id] : [])).map((x) => map.get(x)).filter((x): x is string => !!x),
      touched_on: t.touched_on,
      channel: CHANNEL[t.channel] ?? t.channel,
      direction: t.direction,
      outcome: t.outcome,
      event_name: t.event_name,
      next_followup: t.direction === "out" ? t.next_followup : null,
      notes: t.notes ? (plain(t.notes) ?? "").slice(0, 2000) : null,
      actioned: t.actioned ?? true,
      via_account_id: t.delegated_to ? (map.get(t.delegated_to) ?? null) : null,
      done_by_name: t.delegated_flyter,
      gmail_thread_id: t.gmail_thread_id,
      gmail_message_id: t.gmail_message_id,
      from_email: t.from_email,
      from_name: plain(t.from_name),
    },
  }));
const routes = D.account_links.filter((l) => map.has(l.from_account_id) && map.has(l.to_account_id) && map.get(l.from_account_id) !== map.get(l.to_account_id));
const steps = (D.next_steps ?? []).filter((s) => map.has(s.account_id) && !s.done_at && !s.cleared_at);
const lostTouches = D.touches.length - touches.length;

// --- Activities already in Secura ------------------------------------------------------------------------------
type Existing = { id: string; notes: string | null; gmail_message_id: string | null };
async function existingFor(f: (typeof touches)[number]["fields"]): Promise<Existing[]> {
  const { data, error } = await svc
    .from("outreach_touch")
    .select("id, notes, gmail_message_id")
    .eq("account_id", f.account_id as string)
    .eq("touched_on", f.touched_on)
    .eq("channel", f.channel)
    .eq("direction", f.direction)
    .eq("status", "logged")
    .limit(20);
  if (error) throw error;
  return (data ?? []) as Existing[];
}
const sameKey = (f: (typeof touches)[number]["fields"]) => `${f.touched_on}|${f.account_id}|${f.channel}|${f.direction}`;
const sameDay: Array<{ key: string; date: string; account: string; secura: string | null; tracker: string | null }> = [];
for (const { fields } of touches) {
  const ex = await existingFor(fields);
  const identical = ex.some((r) => (r.notes ?? null) === (fields.notes ?? null) || (!!fields.gmail_message_id && r.gmail_message_id === fields.gmail_message_id));
  if (!identical && ex[0]) sameDay.push({ key: sameKey(fields), date: fields.touched_on, account: D.accounts.find((a) => map.get(a.id) === fields.account_id)?.name ?? "", secura: ex[0].notes, tracker: fields.notes });
}

// --- Decisions file ---------------------------------------------------------------------------------------------
const decisions: Decisions = { accounts: { ...prior.accounts }, contacts: contactTodo, sameDay: { ...(prior.sameDay ?? {}) } };
for (const x of sameDay) (decisions.sameDay as NonNullable<Decisions["sameDay"]>)[x.key] ??= { account: x.account, secura: x.secura, tracker: (x.tracker ?? "").slice(0, 200), action: "" };
const choiceFor = (f: (typeof touches)[number]["fields"]): SameDayChoice => (decisions.sameDay?.[sameKey(f)]?.action || SAME_DAY) as SameDayChoice;
for (const a of unmatched) decisions.accounts[a.id] ??= { name: a.name, country: cc(a.country), type: a.type, match: "" };
writeFileSync(decisionsPath, JSON.stringify(decisions, null, 2) + "\n");

console.log(`Tracker: ${D.accounts.length} accounts, ${D.contacts.length} contacts, ${D.touches.length} activities, ${D.account_links.length} links, ${(D.next_steps ?? []).length} next steps.`);
console.log(`Accounts to bring in: ${wanted.length} (left out: ${idlePartners} partners never contacted and not linked; use --include-idle-partners to bring them in).`);
console.log(`  matched: ${map.size} (by Secura id ${bySecuraId}, by exact name in the country ${byName}, by your decision ${byDecision}); skipped by decision: ${skipped}; to decide: ${unmatched.length}`);
for (const a of unmatched) console.log(`    ? ${a.name} [${a.type}, ${a.country ?? "no country"}]`);
console.log(`Contacts: matched ${personOf.size}; to add by hand: ${contactTodo.length}`);
for (const c of contactTodo) console.log(`    + ${c.name} at ${c.account}${c.email ? ` <${c.email}>` : ""}`);
console.log(`Activities: ${touches.length} (${touches.filter((x) => !x.fields.person_id && x.t.contact_id).length} without their contact until it is added); left out with their account: ${lostTouches}.`);
console.log(`Partner links: ${routes.length}. Open next steps: ${steps.length}.`);
console.log(`Same account, day, channel and direction already in Secura with other notes: ${sameDay.length} (--same-day ${SAME_DAY}).`);
for (const x of sameDay) console.log(`    = ${x.date} ${x.account}: ${decisions.sameDay?.[x.key]?.action || `--same-day ${SAME_DAY}`}\n        Secura:  ${(x.secura ?? "").replace(/\s+/g, " ").slice(0, 90)}\n        tracker: ${(x.tracker ?? "").replace(/\s+/g, " ").slice(0, 90)}`);
console.log(`Decisions file: ${decisionsPath} (set "match" to a Secura account id, or "skip", then run again).`);

if (!WRITE) {
  console.log("\nDry run: nothing written. Add --write --as <email> to import.");
  process.exit(0);
}

// --- Write, as a person -----------------------------------------------------------------------------------------
async function sessionFor(email: string): Promise<SupabaseClient> {
  const { data, error } = await svc.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.hashed_token) throw new Error(`could not sign in as ${email}: ${error?.message ?? "no token"}`);
  const db = createClient(url as string, publishable as string, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: e2 } = await db.auth.verifyOtp({ type: "magiclink", token_hash: data.properties.hashed_token });
  if (e2) throw new Error(`could not sign in as ${email}: ${e2.message}`);
  return db;
}
const db = await sessionFor(AS as string);
const n = { accounts: 0, touches: 0, touchesSkipped: 0, routes: 0, steps: 0, errors: 0 };
const fail = (what: string, err: { message: string }) => {
  n.errors++;
  console.error(`  ! ${what}: ${err.message}`);
};

for (const a of wanted) {
  const id = map.get(a.id);
  if (!id) continue;
  const { data, error } = await db.rpc("outreach_add_accounts", { p_account_ids: [id], p_qualified_on: a.qualified_at?.slice(0, 10) ?? null, p_source: "ui" });
  if (error) fail(`add ${a.name}`, error);
  else n.accounts += Number(data ?? 0);
  if (a.notes) {
    const { error: e } = await db.rpc("outreach_update_account", { p_account_id: id, p_fields: { notes: `Imported from the old tracker: ${a.notes}`.slice(0, 2000) }, p_source: "ui" });
    if (e) fail(`notes ${a.name}`, e);
  }
}
for (const { t, fields } of touches.sort((p, q) => (p.t.touched_on < q.t.touched_on ? -1 : 1))) {
  const ex = await existingFor(fields);
  if (ex.some((r) => (r.notes ?? null) === (fields.notes ?? null) || (!!fields.gmail_message_id && r.gmail_message_id === fields.gmail_message_id))) {
    n.touchesSkipped++;
    continue;
  }
  const choice = choiceFor(fields);
  if (ex.length && choice === "skip") {
    n.touchesSkipped++;
    continue;
  }
  if (ex.length && choice === "replace")
    for (const r of ex) {
      const { error } = await db.rpc("outreach_void_touch", { p_id: r.id, p_reason: "Replaced by the same activity imported from the old tracker", p_source: "ui" });
      if (error) fail(`void ${r.id}`, error);
    }
  const { error } = await db.rpc("outreach_save_touch", { p_id: null, p_fields: fields, p_source: "ui" });
  if (error) fail(`activity ${t.touched_on} on ${fields.account_id}`, error);
  else n.touches++;
}
for (const l of routes) {
  const type = ["reseller", "works_with", "integrator", "partner"].includes(l.link_type) ? l.link_type : "works_with";
  const { error } = await db.rpc("outreach_save_route", { p_from_account_id: map.get(l.from_account_id), p_to_account_id: map.get(l.to_account_id), p_route_type: type, p_note: l.source ?? "Imported from the old tracker", p_source: "ui" });
  if (error) fail("route", error);
  else n.routes++;
}
for (const s of steps) {
  const { error } = await db.rpc("outreach_save_next_step", { p_account_id: map.get(s.account_id), p_action: s.action, p_due_on: s.due_on, p_owner_name: s.owner, p_source: "ui" });
  if (error) fail("next step", error);
  else n.steps++;
}
for (const a of wanted) {
  const id = map.get(a.id);
  if (!id || !a.closed_reason) continue;
  const reason = ["not_interested", "no_response", "not_a_fit"].includes(a.closed_reason) ? a.closed_reason : "other";
  const { error } = await db.rpc("outreach_close_account", { p_account_id: id, p_reason: reason, p_note: reason === "other" ? `Closed in the old tracker: ${a.closed_reason}` : null, p_source: "ui" });
  if (error) fail(`close ${a.name}`, error);
}
console.log(`\nWritten as ${AS}: ${n.accounts} accounts added, ${n.touches} activities (${n.touchesSkipped} already there), ${n.routes} partner links, ${n.steps} next steps; ${n.errors} errors.`);
