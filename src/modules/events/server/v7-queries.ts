import "server-only";
import { inChunks, selectAll } from "@/shared/paging";
import { cache } from "react";
import { z } from "zod";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { getEnglish } from "@/modules/extraction/server";
import { APPEARANCE_ROLES, EDITION_STATUSES, EVENT_SEGMENTS, EVENT_TYPES, MEETING_STATUSES, PARTICIPATION_DECISIONS, PARTICIPATION_KINDS, PRESENCE_ROLES, REVIEW_STATUSES, SERIES_CADENCES } from "../rules/vocab";
import { editionDate, editionTitle } from "../rules/format";
import { effectiveSegments } from "../rules/segments";
import { isUpcomingEdition, latestPast, nextUpcoming, previousEdition, returningContacts, bySoonest, byNewest, type EditionLike } from "../rules/v7";

/**
 * V7 Events reads (V7-6, S-local-38): the Events list, the Series record and
 * the Edition record with its six tabs. RLS applies (user's client). Event
 * volumes are small (hundreds of editions), so lists are read whole (paged
 * 1,000 rows a request) and shown 50 at a time by the page.
 */
export type Supabase = Awaited<ReturnType<typeof createClient>>;

const today = () => new Date().toISOString().slice(0, 10);

/* ----------------------------------------------------------------------------
 * Shared row shapes
 * ------------------------------------------------------------------------- */

export const editionSchema = z.object({
  id: z.uuid(),
  series_id: z.uuid(),
  edition_label: z.string(),
  status: z.enum(EDITION_STATUSES),
  start_date: z.string().nullable(),
  end_date: z.string().nullable(),
  date_precision: z.string().nullable(),
  year: z.number().nullable(),
  city: z.string().nullable(),
  country_code: z.string().nullable(),
  url: z.string().nullable(),
  venue: z.string().nullable(),
  organiser_email: z.string().nullable(),
  cfs_deadline: z.string().nullable(),
  cfs_url: z.string().nullable(),
});
export const EDITION_COLUMNS = "id, series_id, edition_label, status, start_date, end_date, date_precision, year, city, country_code, url, venue, organiser_email, cfs_deadline, cfs_url";

export type V7Edition = EditionLike & {
  seriesId: string;
  label: string;
  datePrecision: string | null;
  city: string | null;
  countryCode: string | null;
  url: string | null;
  /** "25 Apr 2028", "May 2028", "2028" or null. */
  dateText: string | null;
  /** S-local-60 */
  venue: string | null;
  organiserEmail: string | null;
  cfsDeadline: string | null;
  cfsUrl: string | null;
};
export const toEdition = (r: z.infer<typeof editionSchema>): V7Edition => ({
  id: r.id,
  seriesId: r.series_id,
  label: r.edition_label,
  status: r.status,
  startDate: r.start_date,
  endDate: r.end_date,
  datePrecision: r.date_precision,
  year: r.year,
  city: r.city,
  countryCode: r.country_code,
  url: r.url,
  dateText: editionDate(r.start_date, r.date_precision, r.start_date ? null : r.year),
  venue: r.venue,
  organiserEmail: r.organiser_email,
  cfsDeadline: r.cfs_deadline,
  cfsUrl: r.cfs_url,
});

export const seriesSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  cadence: z.enum(SERIES_CADENCES),
  event_type: z.enum(EVENT_TYPES).nullable().catch(null),
  usual_city: z.string().nullable(),
  usual_country_code: z.string().nullable(),
  website: z.string().nullable(),
  organiser_account_id: z.uuid().nullable(),
  /** S-local-106: set by hand, or null = follow the accounts present. */
  segments: z.array(z.enum(EVENT_SEGMENTS)).nullable(),
  closed_to_companies: z.boolean(),
  closed_source_item_id: z.uuid().nullable(),
  closed_words: z.string().nullable(),
  /** S-local-116: deleted from the Events screens by a person; null = shown. */
  removed_at: z.string().nullable(),
});
export const SERIES_COLUMNS =
  "id, name, cadence, event_type, usual_city, usual_country_code, website, organiser_account_id, segments, closed_to_companies, closed_source_item_id, closed_words, removed_at";
export type V7Series = {
  id: string;
  name: string;
  cadence: z.infer<typeof seriesSchema>["cadence"];
  eventType: z.infer<typeof seriesSchema>["event_type"];
  usualCity: string | null;
  usualCountry: string | null;
  website: string | null;
  organiserAccountId: string | null;
  /** S-local-60 / S-local-106: DFR and/or SSP shown: set by hand, else from the accounts present at any edition. */
  segments: Array<(typeof EVENT_SEGMENTS)[number]>;
  /** S-local-106: the value a person set (an empty array = no tag), or null = follow the accounts. */
  segmentsHand: Array<(typeof EVENT_SEGMENTS)[number]> | null;
  /** S-local-106: the segments the accounts present give (agency → DFR, private security company → SSP). */
  segmentsFromAccounts: Array<(typeof EVENT_SEGMENTS)[number]>;
  /** The name as saved when `name` shows its English (S-local-70 cache; owner 19 Nov 2026); null when the name is English. */
  nameOriginal: string | null;
  /** S-local-94: no private company can attend (set by a person with the page and words); hidden from the Events lists. */
  closedToCompanies: boolean;
  closedProof: { sourceItemId: string; words: string } | null;
  /** S-local-116: deleted from the Events screens (kept, audited, can be undone). The lists leave it out. */
  removed: boolean;
};
export const toSeries = (r: z.infer<typeof seriesSchema>): V7Series => ({ id: r.id, name: r.name, cadence: r.cadence, eventType: r.event_type, usualCity: r.usual_city, usualCountry: r.usual_country_code, website: r.website, organiserAccountId: r.organiser_account_id, segments: r.segments ?? [], segmentsHand: r.segments, segmentsFromAccounts: [], nameOriginal: null, closedToCompanies: r.closed_to_companies, closedProof: r.closed_to_companies && r.closed_source_item_id ? { sourceItemId: r.closed_source_item_id, words: r.closed_words ?? "" } : null, removed: r.removed_at !== null });

/** S-local-116: the series the Events lists show (deleted ones left out) and their editions. */
export function withoutRemoved<S extends { id: string; removed_at: string | null }, E extends { series_id: string }>(series: S[], editions: E[]): { series: S[]; editions: E[] } {
  const gone = new Set(series.filter((r) => r.removed_at !== null).map((r) => r.id));
  if (gone.size === 0) return { series, editions };
  return { series: series.filter((r) => !gone.has(r.id)), editions: editions.filter((e) => !gone.has(e.series_id)) };
}

/**
 * Event names in English first (owner, 18 and 19 Nov 2026: "english names i prefer"): `name` becomes the English from
 * the S-local-70 cache and the saved name moves to `nameOriginal`. Names already English, or with no English yet, stay.
 * The series row itself is never renamed.
 */
export async function englishSeries<T extends { name: string; nameOriginal: string | null }>(rows: T[], db?: Supabase): Promise<T[]> {
  const english = await getEnglish(rows.map((r) => r.name), db as never);
  return rows.map((r) => {
    const en = english.get(r.name);
    return en && en !== r.name ? { ...r, name: en, nameOriginal: r.name } : r;
  });
}

/** English for event names read through a join (review lists, partner pages): name → English, or the name itself. */
export async function englishNames(names: ReadonlyArray<string>): Promise<Map<string, string>> {
  const english = await getEnglish(names);
  return new Map(names.map((n) => [n, english.get(n) ?? n]));
}

export const participationSchema = z.object({
  edition_id: z.uuid(),
  decision: z.enum(PARTICIPATION_DECISIONS),
  kind: z.enum(PARTICIPATION_KINDS).nullable(),
  owner_user_id: z.uuid().nullable(),
  budget: z.coerce.number().nullable(),
  currency: z.string().nullable(),
  note: z.string().nullable(),
  decided_by: z.uuid().nullable(),
  decided_at: z.string().nullable(),
});
export type V7Participation = {
  decision: (typeof PARTICIPATION_DECISIONS)[number];
  kind: (typeof PARTICIPATION_KINDS)[number] | null;
  ownerUserId: string | null;
  ownerName: string | null;
  budget: number | null;
  currency: string | null;
  note: string | null;
  decidedByName: string | null;
  decidedAt: string | null;
};
const PARTICIPATION_COLUMNS = "edition_id, decision, kind, owner_user_id, budget, currency, note, decided_by, decided_at";

const accountAtSchema = z.object({
  edition_id: z.uuid(),
  account_id: z.uuid(),
  account_name: z.string(),
  via: z.enum(["person", "presence"]),
  role: z.string(),
  person_id: z.uuid().nullable(),
  person_name: z.string().nullable(),
  tier: z.number().nullable(),
  is_champion: z.boolean(),
  has_open_lead: z.boolean(),
  is_customer: z.boolean(),
  /** S-local-62: linked to an Argus / FlytForce company with an open deal. */
  has_open_deal: z.boolean(),
  /** S-local-63: from an appearance or presence pending review (undone rows are not in the view). */
  pending: z.boolean(),
  /** S-local-115: linked to a FlytForce company tagged Secura (customer, partner or prospect). */
  is_secura_crm: z.boolean(),
});
export type AccountAt = z.infer<typeof accountAtSchema>;
const ACCOUNT_AT_COLUMNS = "edition_id, account_id, account_name, via, role, person_id, person_name, tier, is_champion, has_open_lead, is_customer, has_open_deal, pending, is_secura_crm";

export type OwnerOption = { id: string; name: string };

export function check<T extends { error: { message: string } | null }>(r: T, what: string): T {
  if (r.error) throw new Error(`Could not load ${what}: ${r.error.message}`);
  return r;
}

/**
 * Every row of a query, 1,000 a request, through the one paging helper (`selectAll`: ordered query, fails loudly past
 * 10,000 rows instead of stopping there as it did before remediation plan Phase 6).
 */
export async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>, schema: z.ZodType<T>, what: string): Promise<T[]> {
  return z.array(schema).parse(await selectAll(page, { cap: 10_000, what }));
}

const seriesSegmentsSchema = z.object({ series_id: z.uuid(), from_accounts: z.array(z.enum(EVENT_SEGMENTS)), segments: z.array(z.enum(EVENT_SEGMENTS)) });

/**
 * S-local-106 (owner, 20 Nov 2026): the shown DFR / SSP tags. From `v_event_series_segments` (the accounts present at
 * any edition; set by hand wins; TS twin `rules/segments.ts`). `ids` limits the read; without it every series is read.
 */
export type SeriesSegmentsMap = Map<string, Array<(typeof EVENT_SEGMENTS)[number]>>;

/** S-local-106: the segments the accounts present give, per series (`ids` limits the read; without it every series). */
export async function readSeriesSegments(db: Supabase, ids?: string[]): Promise<SeriesSegmentsMap> {
  const found = ids
    ? await inChunks(ids, (chunk) => readAll((f, t) => db.from("v_event_series_segments").select("series_id, from_accounts, segments").in("series_id", chunk).order("series_id").range(f, t), seriesSegmentsSchema, "event segments"), { size: 200 })
    : await readAll((f, t) => db.from("v_event_series_segments").select("series_id, from_accounts, segments").order("series_id").range(f, t), seriesSegmentsSchema, "event segments");
  return new Map(found.map((r) => [r.series_id, r.from_accounts]));
}

type SegmentFields = Pick<V7Series, "id" | "segments" | "segmentsHand" | "segmentsFromAccounts">;
/** Sets the shown segments: set by hand wins, else the accounts' (rules/segments.ts). */
export function applySegments<T extends SegmentFields>(rows: T[], fromAccounts: SeriesSegmentsMap): T[] {
  return rows.map((r) => {
    const auto = fromAccounts.get(r.id) ?? [];
    return { ...r, segmentsFromAccounts: auto, segments: effectiveSegments(r.segmentsHand, auto) };
  });
}

/**
 * S-local-106 (owner, 20 Nov 2026): the shown DFR / SSP tags, from `v_event_series_segments` (the accounts present at
 * any edition; set by hand wins; TS twin `rules/segments.ts`).
 */
export async function withSegments<T extends SegmentFields>(rows: T[], db: Supabase, ids?: string[]): Promise<T[]> {
  if (rows.length === 0) return rows;
  return applySegments(rows, await readSeriesSegments(db, ids));
}

/**
 * S-local-106: who last set the series' DFR / SSP tags by hand, and when ("Set by hand by X on date", precedence
 * ladder 6). Older rows (S-local-60) have no field name, so the latest audit row carrying `segments` is read.
 */
export async function segmentsSetBy(seriesId: string): Promise<{ by: string | null; at: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_log")
    .select("at, actor_user_id, new_value")
    .eq("entity_table", "event_series")
    .eq("entity_id", seriesId)
    .not("new_value->segments", "is", null)
    .order("at", { ascending: false })
    .limit(1);
  if (error) throw new Error(`Could not load who set the segment: ${error.message}`);
  const row = data?.[0];
  if (!row) return { by: null, at: null };
  const names = await userNames(supabase, [row.actor_user_id]);
  return { by: row.actor_user_id ? (names.get(row.actor_user_id) ?? null) : null, at: row.at };
}

export async function accountsAt(supabase: Supabase, editionIds: string[]): Promise<AccountAt[]> {
  // S-local-95: 100 editions a request, four chunks at a time (was one after another).
  return inChunks(editionIds, (chunk) => readAll((from, to) => supabase.from("v_event_accounts").select(ACCOUNT_AT_COLUMNS).in("edition_id", chunk).order("account_id").range(from, to), accountAtSchema, "event accounts"), { size: 100 });
}

async function userNames(supabase: Supabase, ids: Array<string | null>): Promise<Map<string, string>> {
  const want = [...new Set(ids.filter((x): x is string => Boolean(x)))];
  if (want.length === 0) return new Map();
  const { data } = await supabase.from("app_user").select("id, display_name, email").in("id", want);
  return new Map((data ?? []).map((u) => [u.id, u.display_name || u.email]));
}

/** Active users for the Owner selects. */
export const listOwnerOptions = cache(async (): Promise<OwnerOption[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_user").select("id, display_name, email").eq("active", true).order("display_name").limit(200);
  // An empty owner list would look like "no teammates": show the page's error state instead.
  if (error) throw new Error(`Could not load the owners: ${error.message}`);
  return data.map((u) => ({ id: u.id, name: u.display_name || u.email }));
});

/** Live dock facts' vendors per account ("Unknown" when the page names no maker). */
async function dockVendors(supabase: Supabase, accountIds: string[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  for (let i = 0; i < accountIds.length; i += 200) {
    const chunk = accountIds.slice(i, i + 200);
    const r = check(await supabase.from("claim").select("subject_account_id, value").eq("claim_type", "dock_deployment").neq("status", "archived").in("subject_account_id", chunk).limit(1000), "docks");
    for (const c of r.data ?? []) {
      if (!c.subject_account_id) continue;
      const v = c.value && typeof c.value === "object" && !Array.isArray(c.value) ? (c.value as { vendor?: unknown }).vendor : null;
      const vendor = typeof v === "string" && v.trim() ? v.trim() : "Unknown";
      const list = out.get(c.subject_account_id) ?? [];
      if (!list.includes(vendor)) list.push(vendor);
      out.set(c.subject_account_id, list);
    }
  }
  return out;
}

/* ----------------------------------------------------------------------------
 * /events
 * ------------------------------------------------------------------------- */

export type UpcomingRow = V7Edition & { seriesName: string; title: string; decision: V7Participation["decision"] | null; kind: V7Participation["kind"] };
export type SeriesListRow = V7Series & {
  editions: number;
  /** Latest past edition, else the next one: the edition the counts are about. */
  reference: { id: string; label: string } | null;
  accountsLastTime: number;
  champions: number;
  leads: number;
  customers: number;
};

/** Series, editions and Go/No-Go rows as saved (names not yet in English), read once per request. */
const eventsRaw = cache(async () => {
  const supabase = await createClient();
  const [seriesRows, editionRows, participation] = await Promise.all([
    readAll((f, t) => supabase.from("event_series").select(SERIES_COLUMNS).order("name").range(f, t), seriesSchema, "events"),
    readAll((f, t) => supabase.from("event_edition").select(EDITION_COLUMNS).order("id").range(f, t), editionSchema, "editions"),
    readAll((f, t) => supabase.from("event_participation").select("edition_id, decision, kind").order("edition_id").range(f, t), participationSchema.pick({ edition_id: true, decision: true, kind: true }), "Go/No-Go"),
  ]);
  const kept = withoutRemoved(seriesRows, editionRows);
  return { series: await withSegments(kept.series.map(toSeries), supabase), editions: kept.editions.map(toEdition), participation };
});

/** Series (English names), editions and Go/No-Go rows, read once per request (the Events list and the Dashboard widget share them). */
const eventsBase = cache(async () => {
  const raw = await eventsRaw();
  const series = await englishSeries(raw.series);
  const editions = raw.editions;
  const participation = raw.participation;
  const part = new Map(participation.map((p) => [p.edition_id, p]));
  const seriesById = new Map(series.map((s) => [s.id, s]));
  const bySeries = new Map<string, V7Edition[]>();
  for (const e of editions) bySeries.set(e.seriesId, [...(bySeries.get(e.seriesId) ?? []), e]);
  return { series, editions, part, seriesById, bySeries };
});

/** Upcoming editions in scope, soonest first (no attendance reads). */
function upcomingOf(base: Pick<Awaited<ReturnType<typeof eventsBase>>, "editions" | "part" | "seriesById">, scope: string | null, now: string): UpcomingRow[] {
  const { editions, part, seriesById } = base;
  const inScope = (e: V7Edition) => !scope || (e.countryCode ?? seriesById.get(e.seriesId)?.usualCountry ?? null) === scope;
  return editions
    .filter((e) => isUpcomingEdition(e, now) && inScope(e))
    .sort(bySoonest)
    .map((e) => {
      const s = seriesById.get(e.seriesId);
      const p = part.get(e.id);
      return { ...e, seriesName: s?.name ?? "", title: editionTitle(s?.name ?? "", e.label, s?.nameOriginal), decision: p?.decision ?? null, kind: p?.kind ?? null };
    });
}

export async function getEventsList(scope: string | null): Promise<{ upcoming: UpcomingRow[]; series: SeriesListRow[] }> {
  await requireUser();
  const supabase = await createClient();
  const base = await eventsBase();
  const { series, bySeries } = base;
  const now = today();
  const upcoming = upcomingOf(base, scope, now);

  const scopedSeries = series.filter((s) => !scope || s.usualCountry === scope || (bySeries.get(s.id) ?? []).some((e) => e.countryCode === scope));
  const refs = new Map(scopedSeries.map((s) => {
    const eds = bySeries.get(s.id) ?? [];
    const ref = latestPast(eds, now) ?? nextUpcoming(eds, now) ?? [...eds].sort(byNewest)[0] ?? null;
    return [s.id, ref] as const;
  }));
  const refIds = [...refs.values()].filter((e): e is V7Edition => Boolean(e)).map((e) => e.id);
  const at = await accountsAt(supabase, refIds);
  const atByEdition = new Map<string, AccountAt[]>();
  for (const a of at) atByEdition.set(a.edition_id, [...(atByEdition.get(a.edition_id) ?? []), a]);

  const seriesList = scopedSeries.map((s): SeriesListRow => {
    const ref = refs.get(s.id) ?? null;
    const rows = ref ? (atByEdition.get(ref.id) ?? []) : [];
    const distinct = (pred: (a: AccountAt) => boolean, key: (a: AccountAt) => string | null) => new Set(rows.filter(pred).map(key).filter(Boolean)).size;
    return {
      ...s,
      editions: (bySeries.get(s.id) ?? []).length,
      reference: ref ? { id: ref.id, label: ref.label } : null,
      accountsLastTime: distinct(() => true, (a) => a.account_id),
      champions: distinct((a) => a.is_champion, (a) => a.person_id),
      leads: distinct((a) => a.has_open_lead, (a) => a.account_id),
      customers: distinct((a) => a.is_customer, (a) => a.account_id),
    };
  });
  seriesList.sort((a, b) => b.champions - a.champions || b.leads - a.leads || b.accountsLastTime - a.accountsLastTime || a.name.localeCompare(b.name));
  return { upcoming, series: seriesList };
}

/** Dashboard (V7-9): the next `limit` upcoming editions in scope, with champions and open-lead accounts attending. */
export async function getUpcomingEditionsWithReach(
  scope: string | null,
  limit = 5,
  segment: (typeof EVENT_SEGMENTS)[number] | null = null,
): Promise<{ rows: Array<UpcomingRow & { champions: number; leads: number }>; total: number }> {
  await requireUser();
  // Dashboard (remediation plan Phase 5): only the upcoming editions, not the series list's attendance reads.
  // S-local-95: which editions show depends on dates and country only, so pick them from the saved rows, then read
  // their attendance and put only their series names into English, at the same time (before: every series name was
  // looked up in English first, ~0.5 s on the Dashboard's slowest widget, for 5 editions shown).
  const now = today();
  const raw = await eventsRaw();
  const rawSeries = new Map(raw.series.map((x) => [x.id, x]));
  const part = new Map(raw.participation.map((p) => [p.edition_id, p]));
  const supabase = await createClient();
  let all = upcomingOf({ editions: raw.editions, part, seriesById: rawSeries }, scope, now);
  // S-local-107 (owner, 20 Nov 2026): the Dashboard's DFR / SSP tab keeps the series with that shown tag (S-local-106).
  if (segment) {
    const tagged = await readAll(
      (f, t) => supabase.from("v_event_series_segments").select("series_id").contains("segments", [segment]).order("series_id").range(f, t),
      z.object({ series_id: z.uuid() }),
      "event segments",
    );
    const ids = new Set(tagged.map((r) => r.series_id));
    all = all.filter((e) => ids.has(e.seriesId));
  }
  const picked = all.slice(0, Math.max(0, limit));
  if (picked.length === 0) return { rows: [], total: all.length };
  const pickedSeries = [...new Set(picked.map((e) => e.seriesId))].flatMap((id) => {
    const x = rawSeries.get(id);
    return x ? [x] : [];
  });
  const [english, at] = await Promise.all([englishSeries(pickedSeries), accountsAt(supabase, picked.map((e) => e.id))]);
  const shown = upcomingOf({ editions: picked, part, seriesById: new Map(english.map((x) => [x.id, x])) }, scope, now);
  const rows = shown.map((e) => {
    const here = at.filter((a) => a.edition_id === e.id);
    return {
      ...e,
      champions: new Set(here.filter((a) => a.is_champion && a.person_id).map((a) => a.person_id)).size,
      leads: new Set(here.filter((a) => a.has_open_lead).map((a) => a.account_id)).size,
    };
  });
  return { rows, total: all.length };
}

/* ----------------------------------------------------------------------------
 * /events/series/[id]
 * ------------------------------------------------------------------------- */

export type SeriesEditionRow = V7Edition & { agenciesThere: number; participation: Pick<V7Participation, "decision" | "kind"> | null; past: boolean };
export type SeriesRecord = {
  series: V7Series;
  organiserName: string | null;
  editions: SeriesEditionRow[];
  next: SeriesEditionRow | null;
  last: SeriesEditionRow | null;
  returning: Array<{ personId: string; name: string; editions: number }>;
};

export async function getSeriesRecord(seriesId: string): Promise<SeriesRecord | null> {
  await requireUser();
  if (!z.uuid().safeParse(seriesId).success) return null;
  const supabase = await createClient();
  const s = check(await supabase.from("event_series").select(SERIES_COLUMNS).eq("id", seriesId).maybeSingle(), "the event");
  if (!s.data) return null;
  const [series] = (await englishSeries(await withSegments([toSeries(seriesSchema.parse(s.data))], supabase, [seriesId]))) as [V7Series];
  const eds = check(await supabase.from("event_edition").select(EDITION_COLUMNS).eq("series_id", seriesId).limit(500), "editions");
  const editions = z.array(editionSchema).parse(eds.data ?? []).map(toEdition);
  const ids = editions.map((e) => e.id);
  const [part, at, apps, organiser] = await Promise.all([
    ids.length ? supabase.from("event_participation").select("edition_id, decision, kind").in("edition_id", ids) : Promise.resolve({ data: [], error: null }),
    accountsAt(supabase, ids),
    ids.length ? supabase.from("event_appearance").select("person_id, edition_id, person:person_id(full_name)").in("edition_id", ids).neq("review_status", "undone").limit(1000) : Promise.resolve({ data: [], error: null }),
    series.organiserAccountId ? supabase.from("account").select("canonical_name").eq("id", series.organiserAccountId).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  check(part, "Go/No-Go");
  check(apps, "attendees");
  const partBy = new Map(z.array(participationSchema.pick({ edition_id: true, decision: true, kind: true })).parse(part.data ?? []).map((p) => [p.edition_id, p]));
  const now = today();
  const rows: SeriesEditionRow[] = editions
    .sort(byNewest)
    .map((e) => {
      const p = partBy.get(e.id);
      return {
        ...e,
        agenciesThere: new Set(at.filter((a) => a.edition_id === e.id).map((a) => a.account_id)).size,
        participation: p ? { decision: p.decision, kind: p.kind } : null,
        past: !isUpcomingEdition(e, now) && e.status !== "cancelled",
      };
    });
  const appRows = z.array(z.object({ person_id: z.uuid(), edition_id: z.uuid(), person: z.object({ full_name: z.string() }).nullable() })).parse(apps.data ?? []);
  const names = new Map(appRows.map((a) => [a.person_id, a.person?.full_name ?? ""]));
  return {
    series,
    organiserName: (organiser.data as { canonical_name: string } | null)?.canonical_name ?? null,
    editions: rows,
    next: nextUpcoming(rows, now),
    last: latestPast(rows, now),
    returning: returningContacts(appRows.map((a) => ({ personId: a.person_id, editionId: a.edition_id }))).map((r) => ({ ...r, name: names.get(r.personId) ?? "" })),
  };
}

/* ----------------------------------------------------------------------------
 * /events/[editionId] (header shared by the six tabs)
 * ------------------------------------------------------------------------- */

export type EditionHeader = {
  edition: V7Edition;
  series: V7Series;
  title: string;
  previous: V7Edition | null;
  participation: V7Participation | null;
  /** Accounts at the previous edition ("Agencies last time"). */
  lastTime: { label: string; accounts: Array<{ id: string; name: string }> } | null;
  withDock: { count: number; vendors: string[] };
  contactsExpected: number;
  canEdit: boolean;
  /** S-local-60: the series' organiser account name, when known. */
  organiserName: string | null;
};

/** null when no edition has that id; `{ seriesId }` when the id is a series (old /events/[id] links). */
export const getEditionHeader = cache(async (editionId: string): Promise<EditionHeader | { seriesId: string } | null> => {
  const user = await requireUser();
  if (!z.uuid().safeParse(editionId).success) return null;
  const supabase = await createClient();
  const e = check(await supabase.from("event_edition").select(EDITION_COLUMNS).eq("id", editionId).maybeSingle(), "the edition");
  if (!e.data) {
    const s = await supabase.from("event_series").select("id").eq("id", editionId).maybeSingle();
    return s.data ? { seriesId: s.data.id } : null;
  }
  const edition = toEdition(editionSchema.parse(e.data));
  const [s, siblings, p, apps, org] = await Promise.all([
    supabase.from("event_series").select(SERIES_COLUMNS).eq("id", edition.seriesId).single(),
    supabase.from("event_edition").select(EDITION_COLUMNS).eq("series_id", edition.seriesId).limit(500),
    supabase.from("event_participation").select(PARTICIPATION_COLUMNS).eq("edition_id", editionId).maybeSingle(),
    supabase.from("event_appearance").select("person_id").eq("edition_id", editionId).neq("review_status", "undone").limit(1000),
    supabase.from("event_series").select("organiser:organiser_account_id(canonical_name)").eq("id", edition.seriesId).maybeSingle(),
  ]);
  for (const r of [s, siblings, p, apps]) check(r, "the edition");
  const organiserName = (org.data as { organiser: { canonical_name: string } | null } | null)?.organiser?.canonical_name ?? null;
  const [series] = (await englishSeries(await withSegments([toSeries(seriesSchema.parse(s.data))], supabase, [edition.seriesId]))) as [V7Series];
  const previous = previousEdition(z.array(editionSchema).parse(siblings.data ?? []).map(toEdition), edition);
  const pRow = p.data ? participationSchema.parse(p.data) : null;
  const names = await userNames(supabase, [pRow?.owner_user_id ?? null, pRow?.decided_by ?? null]);

  let lastTime: EditionHeader["lastTime"] = null;
  let withDock: EditionHeader["withDock"] = { count: 0, vendors: [] };
  if (previous) {
    const at = await accountsAt(supabase, [previous.id]);
    const accounts = [...new Map(at.map((a) => [a.account_id, { id: a.account_id, name: a.account_name }])).values()].sort((a, b) => a.name.localeCompare(b.name));
    lastTime = { label: previous.label, accounts };
    const docks = await dockVendors(supabase, accounts.map((a) => a.id));
    withDock = { count: docks.size, vendors: [...new Set([...docks.values()].flat())].sort() };
  }
  return {
    edition,
    series,
    title: editionTitle(series.name, edition.label, series.nameOriginal),
    previous,
    participation: pRow
      ? {
          decision: pRow.decision,
          kind: pRow.kind,
          ownerUserId: pRow.owner_user_id,
          ownerName: pRow.owner_user_id ? (names.get(pRow.owner_user_id) ?? null) : null,
          budget: pRow.budget,
          currency: pRow.currency,
          note: pRow.note,
          decidedByName: pRow.decided_by ? (names.get(pRow.decided_by) ?? null) : null,
          decidedAt: pRow.decided_at,
        }
      : null,
    lastTime,
    withDock,
    contactsExpected: new Set((apps.data ?? []).map((a) => a.person_id)).size,
    canEdit: user.tokenRole !== null,
    organiserName,
  };
});

/* ----------------------------------------------------------------------------
 * Tabs
 * ------------------------------------------------------------------------- */

export type PersonAtEdition = {
  appearanceId: string;
  personId: string;
  personName: string;
  role: (typeof APPEARANCE_ROLES)[number];
  topic: string | null;
  /** S-local-63: written by research, not yet kept or undone; with its page and words. */
  pending: boolean;
  sourceItemId: string | null;
  words: string | null;
  accountId: string | null;
  accountName: string | null;
  tier: number | null;
  isChampion: boolean;
  hasOpenLead: boolean;
  isCustomer: boolean;
};

/** Everyone recorded at an edition (event_appearance), with their current account and flags. */
export async function getEditionPeople(editionId: string): Promise<PersonAtEdition[]> {
  await requireUser();
  const supabase = await createClient();
  const [apps, at] = await Promise.all([
    supabase.from("event_appearance").select("id, person_id, role, topic, source_item_id, words, review_status, person:person_id(full_name)").eq("edition_id", editionId).neq("review_status", "undone").limit(1000),
    accountsAt(supabase, [editionId]),
  ]);
  check(apps, "attendees");
  const rows = z
    .array(
      z.object({
        id: z.uuid(),
        person_id: z.uuid(),
        role: z.enum(APPEARANCE_ROLES),
        topic: z.string().nullable(),
        source_item_id: z.uuid().nullable(),
        words: z.string().nullable(),
        review_status: z.enum(REVIEW_STATUSES),
        person: z.object({ full_name: z.string() }).nullable(),
      }),
    )
    .parse(apps.data ?? []);
  const byPerson = new Map(at.filter((a) => a.via === "person" && a.person_id).map((a) => [`${a.person_id}:${a.role}`, a]));
  return rows
    .map((r) => {
      const a = byPerson.get(`${r.person_id}:${r.role}`);
      return {
        appearanceId: r.id,
        personId: r.person_id,
        personName: r.person?.full_name ?? "",
        role: r.role,
        topic: r.topic,
        pending: r.review_status === "pending",
        sourceItemId: r.source_item_id,
        words: r.words,
        accountId: a?.account_id ?? null,
        accountName: a?.account_name ?? null,
        tier: a?.tier ?? null,
        isChampion: a?.is_champion ?? false,
        hasOpenLead: a?.has_open_lead ?? false,
        isCustomer: a?.is_customer ?? false,
      };
    })
    .sort((x, y) => Number(y.isChampion) - Number(x.isChampion) || Number(y.hasOpenLead) - Number(x.hasOpenLead) || x.personName.localeCompare(y.personName));
}

export type ExhibitorRow = { id: string; accountId: string; accountName: string; role: (typeof PRESENCE_ROLES)[number]; words: string; sourceItemId: string; docks: string[]; pending: boolean };

/** Accounts recorded at an edition (event_presence), with their dock makers. */
export async function getEditionExhibitors(editionId: string): Promise<ExhibitorRow[]> {
  await requireUser();
  const supabase = await createClient();
  const r = check(await supabase.from("event_presence").select("id, account_id, role, words, source_item_id, review_status, account:account_id(canonical_name)").eq("edition_id", editionId).neq("review_status", "undone").limit(1000), "exhibitors");
  const rows = z
    .array(z.object({ id: z.uuid(), account_id: z.uuid(), role: z.enum(PRESENCE_ROLES), words: z.string(), source_item_id: z.uuid(), review_status: z.enum(REVIEW_STATUSES), account: z.object({ canonical_name: z.string() }).nullable() }))
    .parse(r.data ?? []);
  const docks = await dockVendors(supabase, [...new Set(rows.map((x) => x.account_id))]);
  return rows
    .map((x) => ({ id: x.id, accountId: x.account_id, accountName: x.account?.canonical_name ?? "", role: x.role, words: x.words, sourceItemId: x.source_item_id, docks: docks.get(x.account_id) ?? [], pending: x.review_status === "pending" }))
    .sort((a, b) => b.docks.length - a.docks.length || a.accountName.localeCompare(b.accountName));
}

export type MeetingRow = {
  id: string;
  personId: string;
  personName: string;
  accountId: string;
  accountName: string;
  meetAt: string | null;
  ownerName: string | null;
  goal: string | null;
  status: (typeof MEETING_STATUSES)[number];
};

export async function getEditionMeetings(editionId: string): Promise<MeetingRow[]> {
  await requireUser();
  const supabase = await createClient();
  const r = check(
    await supabase
      .from("event_meeting")
      .select("id, person_id, account_id, meet_at, owner_user_id, goal, status, person:person_id(full_name), account:account_id(canonical_name)")
      .eq("edition_id", editionId)
      .order("meet_at", { ascending: true, nullsFirst: false })
      .limit(1000),
    "meetings",
  );
  const rows = z
    .array(
      z.object({
        id: z.uuid(),
        person_id: z.uuid(),
        account_id: z.uuid(),
        meet_at: z.string().nullable(),
        owner_user_id: z.uuid().nullable(),
        goal: z.string().nullable(),
        status: z.enum(MEETING_STATUSES),
        person: z.object({ full_name: z.string() }).nullable(),
        account: z.object({ canonical_name: z.string() }).nullable(),
      }),
    )
    .parse(r.data ?? []);
  const names = await userNames(supabase, rows.map((x) => x.owner_user_id));
  return rows.map((x) => ({
    id: x.id,
    personId: x.person_id,
    personName: x.person?.full_name ?? "",
    accountId: x.account_id,
    accountName: x.account?.canonical_name ?? "",
    meetAt: x.meet_at,
    ownerName: x.owner_user_id ? (names.get(x.owner_user_id) ?? null) : null,
    goal: x.goal,
    status: x.status,
  }));
}

export type OutcomeRow = {
  editionId: string;
  decision: V7Participation["decision"];
  kind: V7Participation["kind"];
  cost: number | null;
  currency: string | null;
  eventOver: boolean;
  meetingsHeld: number;
  accountsMet: number;
  activitySince: number;
  inboundRequests: number;
};

/** Event ROI rows from v_event_outcome (definitions in the view comment). */
export async function getEditionOutcomes(editionIds: string[]): Promise<Map<string, OutcomeRow>> {
  await requireUser();
  if (editionIds.length === 0) return new Map();
  const supabase = await createClient();
  const r = check(await supabase.from("v_event_outcome").select("edition_id, decision, kind, cost, currency, event_over, meetings_held, accounts_met, activity_since, inbound_requests").in("edition_id", editionIds), "Event ROI");
  const rows = z
    .array(
      z.object({
        edition_id: z.uuid(),
        decision: z.enum(PARTICIPATION_DECISIONS),
        kind: z.enum(PARTICIPATION_KINDS).nullable(),
        cost: z.coerce.number().nullable(),
        currency: z.string().nullable(),
        event_over: z.boolean().nullable(),
        meetings_held: z.number(),
        accounts_met: z.number(),
        activity_since: z.number(),
        inbound_requests: z.number(),
      }),
    )
    .parse(r.data ?? []);
  return new Map(
    rows.map((x) => [
      x.edition_id,
      { editionId: x.edition_id, decision: x.decision, kind: x.kind, cost: x.cost, currency: x.currency, eventOver: x.event_over ?? false, meetingsHeld: x.meetings_held, accountsMet: x.accounts_met, activitySince: x.activity_since, inboundRequests: x.inbound_requests },
    ]),
  );
}

/** Dock makers for a set of accounts (for rails: "With a dock"). */
export async function getDockVendors(accountIds: string[]): Promise<Map<string, string[]>> {
  await requireUser();
  const supabase = await createClient();
  return dockVendors(supabase, accountIds);
}

/** Country of each account (owner, 18 Nov 2026: the country under every account name). */
export async function accountCountries(ids: readonly string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (ids.length === 0) return out;
  const supabase = await createClient();
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await supabase.from("account").select("id, country_code").in("id", ids.slice(i, i + 200));
    if (error) throw new Error(`Could not load account countries: ${error.message}`);
    for (const r of data ?? []) if (r.country_code) out.set(r.id, r.country_code);
  }
  return out;
}
