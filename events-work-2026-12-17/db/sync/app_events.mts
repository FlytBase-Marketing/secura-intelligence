/**
 * Sync from Secura Marketing Intelligence (the main app) into the events database, 17 Dec 2026.
 *
 * One direction only. It brings the app's accounts at events (exhibitors, speakers, delegations, sponsors…) into
 * Attendance for the events that are linked to an app event series, in the events database's own shape.
 *
 * It never changes a value that is already in the events database. It only:
 *   - fills the empty link fields Event › Event series and Organisation › Account (exact name matches),
 *   - creates an Organisation when the app's account has no match here (name, country, type, Account link),
 *   - adds Attendance rows that are not here yet (same organisation, event and edition year = already here).
 * Kanchi's deleted organisations (org-facts.json "delete") are never brought back; her other spellings ("same_as")
 * are used for matching. Customer and deal data are not read.
 *
 * Usage (from the repo root):  npx tsx --env-file=.env.local events-work-2026-12-17/db/sync/app_events.mts         (dry run)
 *                              npx tsx --env-file=.env.local events-work-2026-12-17/db/sync/app_events.mts --apply
 * Safe to re-run: a second run only adds what is new in the app. Each run is one batch (source SYNC), undo_batch undoes it.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const APP = "https://secura-intelligence.vercel.app";
const ACTOR = "Sync from Secura Marketing Intelligence";
const apply = process.argv.includes("--apply");

const app = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const q = <T,>(sql: string): T => JSON.parse(execFileSync(join(ROOT, "db", "psql.sh"), ["-Atc", sql], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }) || "null") as T;

/** Name key: accents, case, "&" and punctuation folded. `loose` also drops anything in brackets. */
const fold = (s: string, loose = false) => {
  let t = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, "and");
  if (loose) t = t.replace(/\s*\(.*?\)/g, "");
  return t.replace(/[^a-z0-9]/g, "");
};
const idFrom = (url: string | null) => /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/.exec(url ?? "")?.[1] ?? null;

async function all<T>(table: string, cols: string, filter?: (b: any) => any): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    let b = app.from(table).select(cols).order(cols.split(",")[0]!.trim()).range(from, from + 999);
    if (filter) b = filter(b);
    const { data, error } = await b;
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...(data as T[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}
/** Rows where `key` is one of `ids`, paged: the app answers at most 1,000 rows per request. */
async function inChunks<T>(table: string, cols: string, key: string, ids: string[], order = key): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await app.from(table).select(cols).in(key, ids.slice(i, i + 100)).order(order).order(cols.split(",")[0]!.trim()).range(from, from + 999);
      if (error) throw new Error(`${table}: ${error.message}`);
      out.push(...((data ?? []) as T[]));
      if (!data || data.length < 1000) break;
    }
  }
  return out;
}

// ── Kanchi's org facts: deletions and other spellings ──
const facts = JSON.parse(readFileSync(join(ROOT, "event-views", "org-facts.json"), "utf8")).orgs as Array<{ org: string; delete?: boolean; same_as?: string[] }>;
const deleted = new Set(facts.filter((f) => f.delete).flatMap((f) => [fold(f.org), ...(f.same_as ?? []).map((x) => fold(x))]));
const spellingOf = new Map<string, string>(); // folded other spelling -> canonical name here
for (const f of facts) for (const s of f.same_as ?? []) spellingOf.set(fold(s), f.org);

// ── the events database today ──
type Ev = { id: string; name: string; series: string | null };
type Org = { id: string; name: string; country: string | null; account: string | null };
const events = q<Ev[]>("select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'series', event_series)), '[]') from data.event where deleted_at is null");
const orgs = q<Org[]>("select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'country', country, 'account', account)), '[]') from data.org where deleted_at is null");
const haveRows = new Set(q<string[]>("select coalesce(jsonb_agg(org::text || '|' || event::text || '|' || coalesce(edition_year, '')), '[]') from data.attendance where deleted_at is null"));
const lastHere = new Map(q<Array<[string, string]>>("select coalesce(jsonb_agg(jsonb_build_array(event, y)), '[]') from (select event::text, max(edition_year) y from data.attendance where status = 'Last edition' and edition_year ~ '^[0-9]{4}$' group by event) x"));

// ── 1. link events to app event series (exact name or alias) ──
const series = await all<{ id: string; name: string; aliases: string[] | null; removed_at: string | null }>("event_series", "id, name, aliases, removed_at");
const seriesByKey = new Map<string, string[]>();
for (const s of series.filter((x) => !x.removed_at)) for (const n of [s.name, ...(s.aliases ?? [])]) {
  const k = fold(n); seriesByKey.set(k, [...new Set([...(seriesByKey.get(k) ?? []), s.id])]);
}
// Events whose app series has another name: a list reviewed by hand (event-series-map.json). No fuzzy links.
const reviewedMap = JSON.parse(readFileSync(join(HERE, "event-series-map.json"), "utf8")) as Record<string, string>;
const eventSeries = new Map<string, string>(); // event id here -> app series id
const newEventLinks: Array<{ id: string; event_series: string }> = [];
const eventsUnmatched: string[] = [];
const eventsAmbiguous: string[] = [];
for (const e of events) {
  const linked = idFrom(e.series);
  if (linked) { eventSeries.set(e.id, linked); continue; }
  const mapped = reviewedMap[e.name];
  const hits = mapped ? (seriesByKey.get(fold(mapped)) ?? []) : (seriesByKey.get(fold(e.name)) ?? []);
  if (hits.length === 1) { eventSeries.set(e.id, hits[0]!); newEventLinks.push({ id: e.id, event_series: `${APP}/events/series/${hits[0]}` }); }
  else if (hits.length > 1) eventsAmbiguous.push(e.name);
  else eventsUnmatched.push(e.name);
}
const seriesToEvent = new Map([...eventSeries].map(([ev, s]) => [s, ev]));

// ── 2. the app's accounts at the editions of those series ──
type Row = { account_id: string; account_name: string; edition_id: string; series_id: string; year: number | null; role: string | null; person_name: string | null; via: string | null };
const seriesIds = [...seriesToEvent.keys()];
const rows = (await inChunks<Row>("v_event_accounts", "edition_id, account_id, account_name, series_id, year, role, person_name, person_id, via, pending", "series_id", seriesIds, "series_id")).filter((r) => !(r as unknown as { pending: boolean }).pending);
const accountIds = [...new Set(rows.map((r) => r.account_id))];
const accounts = new Map((await inChunks<{ id: string; canonical_name: string; kind: string; segment: string | null; country_code: string | null }>("account", "id, canonical_name, kind, segment, country_code", "id", accountIds)).map((a) => [a.id, a]));
const profile = new Map((await inChunks<{ account_id: string; agency_type: string | null; dji_dock_proven: boolean | null }>("v_dfr_account_profile", "account_id, agency_type, dji_dock_proven", "account_id", accountIds)).map((p) => [p.account_id, p]));
const aliases = await inChunks<{ account_id: string; alias: string }>("account_alias", "account_id, alias", "account_id", accountIds);

// Kanchi's types, from the app's account kind and agency type
const PUBLIC_SAFETY = new Set(["police_local", "police_national", "ministry_of_interior", "fire", "emergency_management", "search_and_rescue", "corrections", "campus_public_safety", "ems", "border_guard", "coast_guard", "customs", "military_police"]);
const GOVERNMENT = new Set(["municipality", "regional_government", "ministry_of_defence", "environment_agency", "forestry"]);
const ENTERPRISE = new Set(["port_authority", "airport_operator"]);
function typeOf(id: string): string {
  const a = accounts.get(id); const t = profile.get(id)?.agency_type ?? null;
  if (t && PUBLIC_SAFETY.has(t)) return "Police & public safety";
  if (t && GOVERNMENT.has(t)) return "Government";
  if (t && ENTERPRISE.has(t)) return "Enterprise security";
  if (a?.segment === "ssp" || a?.kind === "parent_body" || (t ?? "").startsWith("security_") || ["drone_security_operator", "aviation_security", "close_protection", "fire_and_security"].includes(t ?? "")) return "Security company";
  if (a?.kind === "vendor") return /drone|uav|uas/i.test(a.canonical_name) ? "Drone industry tech" : "Security tech";
  if (a?.kind === "enterprise") return "Enterprise security";
  return "Government";
}

// ── 3. match each app account to an organisation here ──
const orgByKey = new Map<string, Org[]>();
const orgByLoose = new Map<string, Org[]>();
for (const o of orgs) {
  for (const n of [o.name]) {
    orgByKey.set(fold(n), [...(orgByKey.get(fold(n)) ?? []), o]);
    orgByLoose.set(fold(n, true), [...(orgByLoose.get(fold(n, true)) ?? []), o]);
  }
}
const orgByAccount = new Map(orgs.filter((o) => idFrom(o.account)).map((o) => [idFrom(o.account)!, o]));
const aliasOf = new Map<string, string[]>();
for (const a of aliases) aliasOf.set(a.account_id, [...(aliasOf.get(a.account_id) ?? []), a.alias]);
const usedOrg = new Map<string, string>(); // org id here -> account id it was linked to in this run

type Plan = { kind: "linked" | "matched" | "new" | "deleted" | "ambiguous"; org?: Org; newOrg?: Record<string, unknown> };
const plan = new Map<string, Plan>();
for (const id of accountIds) {
  const a = accounts.get(id);
  if (!a) continue;
  const already = orgByAccount.get(id);
  if (already) { plan.set(id, { kind: "linked", org: already }); continue; }
  const names = [a.canonical_name, ...(aliasOf.get(id) ?? [])];
  if (names.some((n) => deleted.has(fold(n)))) { plan.set(id, { kind: "deleted" }); continue; }
  const hit = new Map<string, Org>();
  for (const n of names) {
    const canonical = spellingOf.get(fold(n));
    for (const o of [...(orgByKey.get(fold(n)) ?? []), ...(canonical ? (orgByKey.get(fold(canonical)) ?? []) : [])]) hit.set(o.id, o);
  }
  if (hit.size === 0) {
    // loose (brackets dropped): only a single candidate in the same country (or a country unknown on one side)
    const loose = (orgByLoose.get(fold(a.canonical_name, true)) ?? []).filter((o) => !o.country || !a.country_code || o.country.toUpperCase() === a.country_code.toUpperCase());
    if (loose.length === 1) hit.set(loose[0]!.id, loose[0]!);
  }
  const cands = [...hit.values()].filter((o) => !idFrom(o.account) || idFrom(o.account) === id);
  if (cands.length === 1 && !usedOrg.has(cands[0]!.id)) { usedOrg.set(cands[0]!.id, id); plan.set(id, { kind: "matched", org: cands[0]! }); continue; }
  if (cands.length > 1 || (cands.length === 1 && usedOrg.has(cands[0]!.id))) { plan.set(id, { kind: "ambiguous" }); continue; }
  const p = profile.get(id);
  plan.set(id, {
    kind: "new",
    newOrg: {
      id: crypto.randomUUID(),
      name: a.canonical_name,
      type: typeOf(id),
      country: a.country_code ?? null,
      account: `${APP}/accounts/${id}`,
      ...(p?.dji_dock_proven ? { dji_dock: "Yes", dock_brand: "DJI", dock_source: "Secura Intelligence" } : {}),
      notes: `Added from Secura Marketing Intelligence on ${new Date().toISOString().slice(0, 10)}, with the events it attends there.`,
    },
  });
}
// One name per organisation (a unique rule here): a new name that is taken gets its country; still taken = skipped.
const taken = new Set(orgs.map((o) => o.name.toLowerCase()));
let renamed = 0;
for (const [id, p] of plan) {
  if (p.kind !== "new") continue;
  let name = p.newOrg!.name as string;
  if (taken.has(name.toLowerCase()) && p.newOrg!.country) { name = `${name} (${p.newOrg!.country})`; renamed++; }
  if (taken.has(name.toLowerCase())) { plan.set(id, { kind: "ambiguous" }); continue; }
  p.newOrg!.name = name;
  taken.add(name.toLowerCase());
}
const orgIdFor = (accountId: string): string | null => {
  const p = plan.get(accountId);
  if (!p) return null;
  if (p.kind === "linked" || p.kind === "matched") return p.org!.id;
  if (p.kind === "new") return p.newOrg!.id as string;
  return null;
};

// ── 4. attendance rows: one per organisation, event and year; roles and people merged ──
const ROLE: Record<string, string> = { speaker: "Speaker", presenter: "Presenter", panellist: "Panellist", exhibitor: "Exhibitor", attendee: "Attendee", organiser: "Organiser", delegation: "Delegation", sponsor: "Sponsor" };
const lastApp = new Map<string, number>();
for (const r of rows) if (r.year && r.year < 2027) { const ev = seriesToEvent.get(r.series_id)!; lastApp.set(ev, Math.max(lastApp.get(ev) ?? 0, r.year)); }
type Acc = { org: string; event: string; year: string; roles: Set<string>; people: Set<string>; edition: string; accountName: string };
const grouped = new Map<string, Acc>();
let skippedOther = 0;
for (const r of rows) {
  const org = orgIdFor(r.account_id);
  const ev = seriesToEvent.get(r.series_id);
  if (!org || !ev || !r.year || r.year > 2027) { skippedOther++; continue; }
  const key = `${org}|${ev}|${r.year}`;
  const g = grouped.get(key) ?? { org, event: ev, year: String(r.year), roles: new Set<string>(), people: new Set<string>(), edition: r.edition_id, accountName: r.account_name };
  if (r.role) g.roles.add(ROLE[r.role] ?? r.role);
  if (r.person_name) g.people.add(r.person_name);
  grouped.set(key, g);
}
const evName = new Map(events.map((e) => [e.id, e.name]));
const orgName = (id: string) => orgs.find((o) => o.id === id)?.name ?? ([...plan.values()].find((p) => p.newOrg?.id === id)?.newOrg?.name as string);
const newRows: Array<Record<string, unknown>> = [];
let alreadyHere = 0;
for (const [key, g] of grouped) {
  if (haveRows.has(key)) { alreadyHere++; continue; }
  const last = Math.max(Number(lastHere.get(g.event) ?? 0), lastApp.get(g.event) ?? 0);
  const y = Number(g.year);
  newRows.push({
    id: crypto.randomUUID(),
    name: `${orgName(g.org)} at ${evName.get(g.event)} (${g.year})`,
    org: g.org,
    event: g.event,
    edition_year: g.year,
    status: y === 2027 ? "Confirmed 2027" : y === last ? "Last edition" : "Older edition",
    role: [...g.roles].join(", ") || null,
    person_or_stand: [...g.people].slice(0, 6).join("; ") || null,
    found_in: "Secura Marketing Intelligence",
    source_link: `${APP}/events/${g.edition}`,
  });
}

// ── 5. report, and write when --apply ──
const kinds = (k: Plan["kind"]) => [...plan.values()].filter((p) => p.kind === k).length;
const newOrgs = [...plan.values()].filter((p) => p.kind === "new").map((p) => p.newOrg!);
const byType = newOrgs.reduce((m: Record<string, number>, o) => ((m[o.type as string] = (m[o.type as string] ?? 0) + 1), m), {});
const linkOrgs = [...plan.entries()].filter(([, p]) => p.kind === "matched").map(([id, p]) => ({ id: p.org!.id, account: `${APP}/accounts/${id}` }));
const perEvent = newRows.reduce((m: Record<string, number>, r) => ((m[evName.get(r.event as string)!] = (m[evName.get(r.event as string)!] ?? 0) + 1), m), {});
const report = [
  `${apply ? "APPLY" : "DRY RUN (nothing written)"}: sync from Secura Marketing Intelligence`,
  `Events here: ${events.length} | linked to an app event series: ${eventSeries.size} (new links ${newEventLinks.length}) | no match: ${eventsUnmatched.length} | more than one match: ${eventsAmbiguous.length}`,
  `App rows (accounts at editions of those series, kept): ${rows.length} -> ${grouped.size} organisation-event-year rows`,
  `App accounts: ${accountIds.length} | already linked ${kinds("linked")} | matched to an organisation here ${kinds("matched")} | new organisations ${kinds("new")} | skipped, Kanchi deleted ${kinds("deleted")} | skipped, more than one possible match ${kinds("ambiguous")}`,
  `New organisations by type: ${JSON.stringify(byType)} | of them with a Verified DJI dock in the app: ${newOrgs.filter((o) => o.dji_dock).length}`,
  `Attendance: new rows ${newRows.length} | already here (same organisation, event, year): ${alreadyHere} | rows without a usable year or match: ${skippedOther}`,
  `New rows by status: ${JSON.stringify(newRows.reduce((m: Record<string, number>, r) => ((m[r.status as string] = (m[r.status as string] ?? 0) + 1), m), {}))}`,
  `Top events by new rows: ${Object.entries(perEvent).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([n, c]) => `${n} ${c}`).join("; ")}`,
  `Events with no app series (${eventsUnmatched.length}): ${eventsUnmatched.join("; ")}`,
  eventsAmbiguous.length ? `Events with more than one app series: ${eventsAmbiguous.join("; ")}` : "",
  `Sample new organisations: ${newOrgs.slice(0, 15).map((o) => `${o.name} (${o.type}${o.country ? ", " + o.country : ""})`).join("; ")}`,
  `New names given their country to stay unique: ${renamed}`,
  `Matches where the names differ (check these): ${[...plan.entries()].filter(([id, p]) => p.kind === "matched" && fold(p.org!.name) !== fold(accounts.get(id)!.canonical_name)).map(([id, p]) => `${p.org!.name} = ${accounts.get(id)!.canonical_name}`).join("; ") || "none"}`,
  `Skipped, more than one possible match or name taken: ${[...plan.entries()].filter(([, p]) => p.kind === "ambiguous").map(([id]) => accounts.get(id)?.canonical_name).join("; ") || "none"}`,
  `Sample matches: ${linkOrgs.slice(0, 10).map((l) => orgs.find((o) => o.id === l.id)?.name).join("; ")}`,
].filter(Boolean).join("\n");
console.log(report);
writeFileSync(join(ROOT, ".work", `app-sync-${apply ? "apply" : "dry-run"}.txt`), report + "\n");

if (apply) {
  const J = (o: unknown) => { const s = JSON.stringify(o); if (s.includes("$J$")) throw new Error("bad text"); return `$J$${s}$J$::jsonb`; };
  const sql: string[] = ["\\set ON_ERROR_STOP on", `select start_batch('Sync from Secura Marketing Intelligence, ${new Date().toISOString().slice(0, 16)}Z', 'SYNC', '${ACTOR}') as b \\gset s_`];
  const chunk = <T,>(xs: T[], n = 250) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
  for (const c of chunk(newEventLinks)) sql.push(`select upsert_records('event', ${J(c)}, 'SYNC', '${ACTOR}', :'s_b') \\g /dev/null`);
  for (const c of chunk(linkOrgs)) sql.push(`select upsert_records('org', ${J(c)}, 'SYNC', '${ACTOR}', :'s_b') \\g /dev/null`);
  for (const c of chunk(newOrgs)) sql.push(`select upsert_records('org', ${J(c)}, 'SYNC', '${ACTOR}', :'s_b') \\g /dev/null`);
  for (const c of chunk(newRows)) sql.push(`select upsert_records('attendance', ${J(c)}, 'SYNC', '${ACTOR}', :'s_b') \\g /dev/null`);
  const file = join(ROOT, ".work", "app-sync.sql");
  writeFileSync(file, sql.join("\n") + "\n");
  execFileSync(join(ROOT, "db", "psql.sh"), ["-q", "-1", "-f", file], { stdio: "inherit" });
  console.log("Written. Undo with: select undo_batch('<batch id>', '<your name>');  (activity.batch, newest)");
}
