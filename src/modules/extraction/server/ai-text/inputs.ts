import "server-only";
import { z } from "zod";
import { accountGaps, inputHash, inputLines, withRefs, type AiTextStep, type TextFact } from "../../rules/ai-text";
import type { Db } from "../db";
import { getEnglish } from "../text-translations";
import { accountFacts, factsById, personFacts, type AcceptedFact } from "./facts";

/**
 * One builder per AI text step: what the model may cite (refs → stored ids),
 * the plain context it may read but never cite, and the input hash that
 * decides when the cached text is rebuilt. Read-only; works with the user's
 * client (Write now) or the service role (the job).
 */
export type TextInput = {
  step: AiTextStep;
  key: string;
  accountId: string | null;
  inputs: TextFact[];
  /** The user message: context, then the numbered inputs. */
  user: string;
  hash: string;
  /** Extra values stored with the text (e.g. the playbook the What to say cites). */
  extra: Record<string, unknown>;
};

const REGION = new Intl.DisplayNames(["en-GB"], { type: "region" });
const country = (cc: string | null | undefined) => {
  if (!cc) return "unknown country";
  try {
    return REGION.of(cc.toUpperCase()) ?? cc;
  } catch {
    return cc;
  }
};
const words = (s: string | null | undefined) => (s ? s.replace(/_/g, " ") : null);
const today = () => new Date().toISOString().slice(0, 10);

function factItems(facts: AcceptedFact[]): Array<Omit<TextFact, "ref">> {
  return facts.map((f) => ({ id: f.id, text: f.line, knownDate: f.knownDate, kind: "fact" as const }));
}

function message(context: string[], inputs: TextFact[]): string {
  return [`Today: ${today()}`, ...context, "", "Inputs (cite these refs only):", inputLines(inputs)].join("\n");
}

/* ---------------- account_brief ---------------- */

const profileRow = z.object({
  canonical_name: z.string().nullable(),
  country_code: z.string().nullable(),
  agency_type: z.string().nullable(),
  stage: z.string().nullable(),
  dock_stage: z.string().nullable(),
  tier: z.number().nullable(),
});

export async function accountBriefInput(db: Db, accountId: string): Promise<TextInput | null> {
  const [profile, facts, contacts] = await Promise.all([
    db.from("v_dfr_account_profile").select("canonical_name, country_code, agency_type, stage, dock_stage, tier").eq("account_id", accountId).maybeSingle(),
    accountFacts(db, accountId),
    db.from("champion").select("person_id, contact_status").eq("agency_account_id", accountId).not("contact_status", "is", null).limit(50),
  ]);
  if (profile.error) throw new Error(`account: ${profile.error.message}`);
  if (contacts.error) throw new Error(`contacts: ${contacts.error.message}`);
  const p = profileRow.nullable().parse(profile.data);
  if (!p) return null;

  const docks = facts.filter((f) => f.claimType === "dock_deployment");
  const { data: dockRows, error: dockErr } = docks.length
    ? await db.from("claim").select("value").in("id", docks.map((d) => d.id))
    : { data: [] as Array<{ value: unknown }>, error: null };
  if (dockErr) throw new Error(`docks: ${dockErr.message}`);
  const dockValues = (dockRows ?? []).map((r) => z.object({ vendor: z.string().nullish(), model: z.string().nullish() }).catch({}).parse(r.value ?? {}));
  const deciders = (contacts.data ?? []).filter((c) => c.contact_status === "champion" || c.contact_status === "decision_maker");
  const gaps = accountGaps({
    dockVendors: dockValues.map((v) => v.vendor ?? null),
    dockModels: dockValues.map((v) => v.model ?? null),
    hasStage: !!p.dock_stage,
    hasMoneyFact: facts.some((f) => f.claimType === "tender" || f.claimType === "grant"),
    hasDecider: deciders.length > 0,
    topContactWithoutEmail: null,
  });

  const inputs = withRefs([
    ...factItems(facts),
    ...gaps.map((g, i) => ({ id: `gap:${i}:${g}`, text: g, knownDate: null, kind: "gap" as const })),
  ]);
  const context = [
    `Account: ${p.canonical_name ?? "Unnamed"} (${country(p.country_code)})`,
    `Agency type: ${words(p.agency_type) ?? "not set"}`,
    `Dock stage (computed from accepted facts about the dock / DFR programme): ${p.dock_stage ?? "none yet"}`,
    `Drone stage (computed from all accepted stage facts): ${p.stage ?? "none yet"}`,
    `Tier (computed): ${p.tier ?? "not scored"}`,
  ];
  return {
    step: "account_brief",
    key: accountId,
    accountId,
    inputs,
    user: message(context, inputs),
    // `playbook: null` keeps the hashes of briefs written before the messaging matrix was removed (decision 32).
    hash: inputHash({ v: 1, facts: facts.map((f) => f.stamp), gaps, playbook: null, stage: p.stage, dockStage: p.dock_stage, name: p.canonical_name }),
    extra: {},
  };
}

/* ---------------- signal_summary ---------------- */

const signalRow = z.object({
  signal_key: z.string(),
  signal_type: z.string(),
  occurred_at: z.string().nullable(),
  account_id: z.uuid().nullable(),
  account_name: z.string().nullable(),
  country_code: z.string().nullable(),
  reviewed: z.boolean().nullable(),
  claim_id: z.uuid().nullable(),
  title: z.string().nullable(),
  priority: z.boolean().nullable(),
});
export const SIGNAL_COLUMNS = "signal_key, signal_type, occurred_at, account_id, account_name, country_code, reviewed, claim_id, title, priority";
export type SignalRow = z.infer<typeof signalRow>;
export const parseSignalRows = (data: unknown) => z.array(signalRow).parse(data);

export async function signalInputFromRow(db: Db, s: SignalRow): Promise<TextInput | null> {
  // Pending review and unmatched rows are never a basis for words.
  if (!s.reviewed || !s.account_id) return null;
  const own = s.claim_id ? await factsById(db, [s.claim_id]) : [];
  const around = (await accountFacts(db, s.account_id, 10)).filter((f) => f.id !== s.claim_id);
  const facts = [...own, ...around].slice(0, 10);
  const inputs = withRefs(factItems(facts));
  const context = [
    `Signal: ${words(s.signal_type)}${s.priority ? " (Priority)" : ""}`,
    `What happened: ${s.title ?? "—"}`,
    `When: ${s.occurred_at?.slice(0, 10) ?? "not dated"}`,
    `Account: ${s.account_name ?? "—"} (${country(s.country_code)})`,
    own.length ? `The signal's own fact is ${inputs[0]?.ref ?? "F1"}.` : "The signal has no accepted fact of its own; use only the account's facts.",
  ];
  return {
    step: "signal_summary",
    key: s.signal_key,
    accountId: s.account_id,
    inputs,
    user: message(context, inputs),
    hash: inputHash({ v: 1, facts: facts.map((f) => f.stamp), title: s.title, type: s.signal_type }),
    extra: {},
  };
}

export async function signalInput(db: Db, signalKey: string): Promise<TextInput | null> {
  // A fact signal ("claim:<id>") is built from the claim itself: v_signal is a wide union and slow to filter by key.
  const claimId = /^claim:([0-9a-f-]{36})$/i.exec(signalKey)?.[1];
  if (claimId) {
    const [fact] = await factsById(db, [claimId]);
    if (!fact?.accountId) return null;
    const { data: acct } = await db.from("account").select("canonical_name, country_code").eq("id", fact.accountId).maybeSingle();
    return signalInputFromRow(db, {
      signal_key: signalKey,
      signal_type: `new ${fact.claimType.replace(/_/g, " ")} fact`,
      occurred_at: fact.knownDate,
      account_id: fact.accountId,
      account_name: acct?.canonical_name ?? null,
      country_code: acct?.country_code ?? null,
      reviewed: true,
      claim_id: claimId,
      title: fact.line.split(" Date")[0] ?? null,
      priority: null,
    });
  }
  const { data, error } = await db.from("v_signal").select(SIGNAL_COLUMNS).eq("signal_key", signalKey).limit(1);
  if (error) throw new Error(`signal: ${error.message}`);
  const row = parseSignalRows(data)[0];
  return row ? signalInputFromRow(db, row) : null;
}

/* ---------------- contact_summary ---------------- */

export async function contactInput(db: Db, personId: string): Promise<TextInput | null> {
  const [person, jobs, statuses, facts] = await Promise.all([
    db.from("person").select("full_name, country_code").eq("id", personId).maybeSingle(),
    db.from("employment").select("title, account_id, end_date").eq("person_id", personId).limit(20),
    db.from("champion").select("agency_account_id, contact_status").eq("person_id", personId).limit(20),
    personFacts(db, personId),
  ]);
  if (person.error) throw new Error(`person: ${person.error.message}`);
  if (!person.data) return null;
  const accountIds = [...new Set((jobs.data ?? []).map((j) => j.account_id))];
  const { data: accts } = accountIds.length ? await db.from("account").select("id, canonical_name").in("id", accountIds) : { data: [] };
  const name = new Map((accts ?? []).map((a) => [a.id, a.canonical_name]));
  const jobLines = (jobs.data ?? []).map((j) => `${j.title ?? "role not given"} at ${name.get(j.account_id) ?? "an account"}${j.end_date ? " (former)" : ""}`);
  const statusLines = (statuses.data ?? []).filter((s) => s.contact_status).map((s) => `${words(s.contact_status)} at ${name.get(s.agency_account_id) ?? "an account"} (set by a person)`);
  const inputs = withRefs(factItems(facts));
  const context = [
    `Contact: ${person.data.full_name}`,
    `Roles on record: ${jobLines.join("; ") || "none"}`,
    `Contact status: ${statusLines.join("; ") || "not set"}`,
  ];
  return {
    step: "contact_summary",
    key: personId,
    accountId: null,
    inputs,
    user: message(context, inputs),
    hash: inputHash({ v: 1, facts: facts.map((f) => f.stamp), jobs: jobLines, statuses: statusLines }),
    extra: {},
  };
}

/* ---------------- country_summary ---------------- */

/** `includeProposed` is for building the eval gold set only (dev has no accepted country facts yet); the app never uses it. */
export async function countryInput(db: Db, cc: string, opts: { includeProposed?: boolean } = {}): Promise<TextInput | null> {
  const code = cc.toUpperCase();
  const { data, error } = await db
    .from("country_fact")
    .select("id, section, label, fact, means_for_us, quote, updated_at, decided_at")
    .eq("country", code)
    .in("status", opts.includeProposed ? ["accepted", "proposed"] : ["accepted"])
    .order("section")
    .limit(80);
  if (error) throw new Error(`country facts: ${error.message}`);
  const rows = data ?? [];
  const inputs = withRefs(
    rows.map((r) => ({
      id: r.id,
      text: `[${words(r.section)}] ${r.label}: ${r.fact}${r.means_for_us ? ` What it means for us: ${r.means_for_us}` : ""} Quote: "${r.quote.replace(/\s+/g, " ").slice(0, 200)}"`,
      knownDate: r.decided_at?.slice(0, 10) ?? r.updated_at.slice(0, 10),
      kind: "fact" as const,
    })),
  );
  return {
    step: "country_summary",
    key: code,
    accountId: null,
    inputs,
    user: message([`Country: ${country(code)}`, "Sections: basics, procurement, approvers, thresholds, money band, flight, Chinese drones, buying window."], inputs),
    hash: inputHash({ v: 1, facts: rows.map((r) => `${r.id}:${r.updated_at}`) }),
    extra: {},
  };
}

/* ---------------- event_why_go ---------------- */

/** "Event: <English name> <edition> (original name: …)" (owner, 19 Nov 2026: English event names always; S-local-70 cache). */
async function eventLine(db: Db, seriesName: string | null, label: string | null): Promise<string> {
  const name = seriesName ?? "Event";
  const en = seriesName ? ((await getEnglish([seriesName], db)).get(seriesName) ?? seriesName) : name;
  const rawLabel = (label ?? "").trim();
  const shownLabel = en !== name && rawLabel.toLowerCase().includes(name.toLowerCase()) ? rawLabel.replace(name, "").trim() : rawLabel;
  const shown = shownLabel && !shownLabel.toLowerCase().includes(en.toLowerCase()) ? `${en} ${shownLabel}` : shownLabel || en;
  return `Event: ${shown}${en !== name ? ` (original name: ${[name, rawLabel.replace(name, "").trim()].filter(Boolean).join(" ")})` : ""}`;
}

export async function editionInput(db: Db, editionId: string): Promise<TextInput | null> {
  const { data: ed, error } = await db
    .from("event_edition")
    .select("id, edition_label, year, start_date, city, country_code, status, event_series:series_id(name)")
    .eq("id", editionId)
    .maybeSingle();
  if (error) throw new Error(`edition: ${error.message}`);
  if (!ed) return null;
  const series = z.object({ event_series: z.object({ name: z.string() }).nullable() }).catch({ event_series: null }).parse(ed);
  const [presence, appearance] = await Promise.all([
    db.from("event_presence").select("id, account_id, role, words, created_at").eq("edition_id", editionId).neq("review_status", "undone").limit(60),
    db.from("event_appearance").select("id, person_id, role, topic, evidence_claim_id, updated_at").eq("edition_id", editionId).neq("review_status", "undone").limit(60),
  ]);
  if (presence.error) throw new Error(`presence: ${presence.error.message}`);
  if (appearance.error) throw new Error(`appearance: ${appearance.error.message}`);
  const acctIds = [...new Set((presence.data ?? []).map((p) => p.account_id))];
  const personIds = [...new Set((appearance.data ?? []).map((a) => a.person_id))];
  const [accts, people] = await Promise.all([
    acctIds.length ? db.from("v_dfr_account_profile").select("account_id, canonical_name, country_code, agency_type, dock_stage").in("account_id", acctIds) : Promise.resolve({ data: [] }),
    personIds.length ? db.from("person").select("id, full_name").in("id", personIds) : Promise.resolve({ data: [] }),
  ]);
  const acct = new Map((accts.data ?? []).map((a) => [a.account_id ?? "", a]));
  const person = new Map((people.data ?? []).map((p) => [p.id, p.full_name]));
  const items: Array<Omit<TextFact, "ref">> = [
    ...(presence.data ?? []).map((p) => {
      const a = acct.get(p.account_id);
      const about = a ? `${a.canonical_name} (${country(a.country_code)}, ${words(a.agency_type) ?? "agency"}${a.dock_stage ? `, dock stage ${a.dock_stage}` : ""})` : "An account";
      return { id: p.id, text: `${about} was a ${p.role} at this edition. Words: "${p.words.replace(/\s+/g, " ").slice(0, 200)}"`, knownDate: ed.start_date, kind: "fact" as const };
    }),
    ...(appearance.data ?? []).map((a) => ({
      id: a.id,
      text: `${person.get(a.person_id) ?? "A person"} was a ${a.role}${a.topic ? ` on "${a.topic}"` : ""}.`,
      knownDate: ed.start_date,
      kind: "fact" as const,
    })),
  ];
  const inputs = withRefs(items);
  const context = [
    await eventLine(db, series.event_series?.name ?? null, ed.edition_label ?? (ed.year ? String(ed.year) : null)),
    `Date: ${ed.start_date ?? "not known"} (${ed.status})`,
    `Place: ${[ed.city, country(ed.country_code)].filter(Boolean).join(", ")}`,
  ];
  return {
    step: "event_why_go",
    key: editionId,
    accountId: null,
    inputs,
    user: message(context, inputs),
    hash: inputHash({ v: 1, presence: (presence.data ?? []).map((p) => `${p.id}:${p.created_at}`), appearance: (appearance.data ?? []).map((a) => `${a.id}:${a.updated_at}`), date: ed.start_date }),
    extra: {},
  };
}

/* ---------------- event_synopsis (S-local-91) ---------------- */

const SEGMENT_WORDS: Record<string, string> = { dfr: "DFR (drone first responder, public safety)", ssp: "SSP (security service providers)" };
const dayRange = (start: string | null, end: string | null) => (start ? (end && end !== start ? `${start} to ${end}` : start) : null);

/**
 * The event page Synopsis: what the event is, how many editions the app holds, the partners and our accounts
 * attending, and any drone talk. Citable: the edition itself (its dates, place and the editions known), each
 * partner at it, each presence and each appearance (not undone). Our priority level is shown by the page itself
 * (events `rules/priority.ts`); the model only gets the counts behind it as context.
 */
export async function eventSynopsisInput(db: Db, editionId: string): Promise<TextInput | null> {
  const { data: ed, error } = await db
    .from("event_edition")
    .select("id, series_id, edition_label, year, start_date, end_date, city, country_code, venue, status, updated_at, event_series:series_id(name, segments, cadence, event_type)")
    .eq("id", editionId)
    .maybeSingle();
  if (error) throw new Error(`edition: ${error.message}`);
  if (!ed) return null;
  const series = z
    .object({ event_series: z.object({ name: z.string(), segments: z.array(z.string()).nullable(), cadence: z.string().nullable(), event_type: z.string().nullable() }).nullable() })
    .catch({ event_series: null })
    .parse(ed).event_series;

  const [siblings, presence, appearance, partners, accounts] = await Promise.all([
    db.from("event_edition").select("id, year, start_date").eq("series_id", ed.series_id).limit(200),
    db.from("event_presence").select("id, account_id, role, words, created_at").eq("edition_id", editionId).neq("review_status", "undone").limit(60),
    db.from("event_appearance").select("id, person_id, role, topic, updated_at").eq("edition_id", editionId).neq("review_status", "undone").limit(60),
    db.from("v_event_partners").select("partner_id, partner_name, is_priority, via, role, person_name, review_status").eq("edition_id", editionId).limit(200),
    db.from("v_event_accounts").select("account_id, account_name").eq("edition_id", editionId).limit(500),
  ]);
  for (const [name, r] of [["editions", siblings], ["presence", presence], ["appearance", appearance], ["partners", partners], ["accounts", accounts]] as const) {
    if (r.error) throw new Error(`${name}: ${r.error.message}`);
  }

  const personIds = [...new Set((appearance.data ?? []).map((a) => a.person_id))];
  const acctIds = [...new Set((presence.data ?? []).map((p) => p.account_id))];
  // At most 150 ids per request (lint: in-list-chunked); one edition's programme rarely needs a second chunk.
  type Res<T> = { data: T[] | null; error: { message: string } | null };
  const people: Res<{ id: string; full_name: string }> = { data: [], error: null };
  const jobs: Res<{ person_id: string; title: string | null; account_id: string; end_date: string | null; account: unknown }> = { data: [], error: null };
  const accts: Res<{ account_id: string | null; canonical_name: string | null; country_code: string | null; agency_type: string | null; dock_stage: string | null }> = { data: [], error: null };
  for (let i = 0; i < personIds.length; i += 150) {
    const [pp, jj] = await Promise.all([
      db.from("person").select("id, full_name").in("id", personIds.slice(i, i + 150)),
      db.from("employment").select("person_id, title, account_id, end_date, account:account_id(canonical_name)").in("person_id", personIds.slice(i, i + 150)).is("end_date", null),
    ]);
    if (pp.error) people.error = pp.error;
    if (jj.error) jobs.error = jj.error;
    people.data?.push(...(pp.data ?? []));
    jobs.data?.push(...(jj.data ?? []));
  }
  for (let i = 0; i < acctIds.length; i += 150) {
    const aa = await db.from("v_dfr_account_profile").select("account_id, canonical_name, country_code, agency_type, dock_stage").in("account_id", acctIds.slice(i, i + 150));
    if (aa.error) accts.error = aa.error;
    accts.data?.push(...(aa.data ?? []));
  }
  const person = new Map((people.data ?? []).map((p) => [p.id, p.full_name]));
  const job = new Map<string, { title: string | null; account: string | null }>();
  for (const j of jobs.data ?? []) {
    if (job.has(j.person_id)) continue;
    const name = z.object({ canonical_name: z.string() }).nullable().catch(null).parse(j.account)?.canonical_name ?? null;
    job.set(j.person_id, { title: j.title, account: name });
  }
  const acct = new Map((accts.data ?? []).map((a) => [a.account_id ?? "", a]));

  // Partners: one line each (a partner may attend through several rows).
  const partnerRows = (partners.data ?? []).filter((p) => p.review_status !== "undone" && p.partner_id);
  const byPartner = new Map<string, { name: string; priority: boolean; how: string[] }>();
  for (const p of partnerRows) {
    const id = p.partner_id ?? "";
    const cur = byPartner.get(id) ?? { name: p.partner_name ?? "A partner", priority: p.is_priority === true, how: [] };
    const how = p.via === "person" && p.person_name ? `through ${p.person_name} (${p.role})` : `as ${p.role}`;
    if (!cur.how.includes(how)) cur.how.push(how);
    byPartner.set(id, cur);
  }

  const editions = (siblings.data ?? []).map((s) => s.year ?? (s.start_date ? Number(s.start_date.slice(0, 4)) : null)).filter((y): y is number => typeof y === "number");
  const years = [...new Set(editions)].sort((a, b) => a - b);
  const title = (await eventLine(db, series?.name ?? null, ed.edition_label ?? (ed.year ? String(ed.year) : null))).replace(/^Event: /, "");
  const place = [ed.venue, ed.city, country(ed.country_code)].filter(Boolean).join(", ");
  // S-local-106: the tags shown (set by hand, else from the accounts present), not only a hand setting.
  const { data: segRow, error: segErr } = await db.from("v_event_series_segments").select("segments").eq("series_id", ed.series_id).maybeSingle();
  if (segErr) throw new Error(`event segments: ${segErr.message}`);
  const shownSegments = z.array(z.string()).parse(segRow?.segments ?? []);
  const segs = shownSegments.map((s) => SEGMENT_WORDS[s] ?? s);

  const items: Array<Omit<TextFact, "ref">> = [
    {
      id: ed.id,
      text: `${title}${series?.event_type ? ` (${words(series.event_type)})` : ""} runs ${dayRange(ed.start_date, ed.end_date) ?? "on dates not known yet"}${place ? ` at ${place}` : ""}. The app holds ${(siblings.data ?? []).length} edition${(siblings.data ?? []).length === 1 ? "" : "s"} of this series${years.length ? ` (${years.join(", ")})` : ""}${series?.cadence ? `; cadence ${words(series.cadence)}` : ""}.`,
      knownDate: ed.start_date,
      kind: "fact",
    },
    ...[...byPartner.entries()].map(([id, p]) => ({
      id,
      text: `${p.name}, ${p.priority ? "one of our priority partners" : "a partner of ours"}, attends this edition ${p.how.slice(0, 3).join(", ")}.`,
      knownDate: ed.start_date,
      kind: "fact" as const,
    })),
    ...(presence.data ?? []).map((p) => {
      const a = acct.get(p.account_id);
      const about = a ? `${a.canonical_name} (${country(a.country_code)}, ${words(a.agency_type) ?? "agency"}${a.dock_stage ? `, dock stage ${a.dock_stage}` : ""})` : "An account";
      return { id: p.id, text: `${about} was a ${p.role} at this edition. Words: "${p.words.replace(/\s+/g, " ").slice(0, 200)}"`, knownDate: ed.start_date, kind: "fact" as const };
    }),
    ...(appearance.data ?? []).map((a) => {
      const j = job.get(a.person_id);
      const who = `${person.get(a.person_id) ?? "A person"}${j?.title ? `, ${j.title}` : ""}${j?.account ? ` at ${j.account}` : ""}`;
      return { id: a.id, text: `${who} was a ${a.role}${a.topic ? ` on "${a.topic}"` : ""}.`, knownDate: ed.start_date, kind: "fact" as const };
    }),
  ];
  const inputs = withRefs(items);
  const ourAccounts = [...new Set((accounts.data ?? []).map((a) => a.account_name).filter(Boolean))];
  const priorityPartners = [...byPartner.values()].filter((p) => p.priority).map((p) => p.name);
  const otherPartners = [...byPartner.values()].filter((p) => !p.priority).map((p) => p.name);
  const context = [
    `Event: ${title}`,
    `Date: ${dayRange(ed.start_date, ed.end_date) ?? "not known"} (${ed.status})`,
    `Place: ${place || "not known"}`,
    `Segment: ${segs.length ? segs.join(" and ") : "not set"}`,
    `Priority partners attending: ${priorityPartners.length ? priorityPartners.join(", ") : "none found"}`,
    `Other partners attending: ${otherPartners.length ? otherPartners.join(", ") : "none found"}`,
    `Our accounts attending: ${ourAccounts.length}${ourAccounts.length ? ` (${ourAccounts.slice(0, 12).join(", ")}${ourAccounts.length > 12 ? ", …" : ""})` : ""}`,
  ];
  return {
    step: "event_synopsis",
    key: editionId,
    accountId: null,
    inputs,
    user: message(context, inputs),
    hash: inputHash({
      v: 1,
      edition: `${ed.updated_at}:${ed.start_date}:${ed.end_date}:${ed.venue}`,
      series: [series?.name, ...shownSegments],
      editions: (siblings.data ?? []).map((s) => s.id).sort(),
      partners: [...byPartner.entries()].map(([id, p]) => `${id}:${p.priority}:${p.how.join("|")}`).sort(),
      presence: (presence.data ?? []).map((p) => `${p.id}:${p.created_at}`),
      appearance: (appearance.data ?? []).map((a) => `${a.id}:${a.updated_at}`),
      accounts: ourAccounts.length,
    }),
    extra: {},
  };
}
