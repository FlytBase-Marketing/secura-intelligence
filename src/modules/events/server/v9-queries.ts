import "server-only";
import { cache } from "react";
import { z } from "zod";
import { EVENTS_V9_WORDS } from "@/shared/ui/words-v8-events";
import { inChunks, selectIn } from "@/shared/paging";
import { requireUser } from "@/shared/auth/session";
import { countryName } from "@/shared/shell/scope";
import { DRONE_WORDS } from "@/shared/drone-words";
import { loadRuleParams } from "@/shared/rule-params";
import { createClient } from "@/shared/supabase/server";
import { getPartnersByEdition, partnersByEditionWith, type EditionPartnerRow } from "@/modules/partners/server";
import { attendanceOf, type AttendanceValue } from "../rules/attendance";
import { editionTitle } from "../rules/format";
import { DEFAULT_EVENT_PRIORITY_PARAMS, eventPriority, priorityAccounts, eventPriorityParamsSchema, type EventPriority, type EventPriorityParams, type EventPriorityReason } from "../rules/priority";
import { bySoonest, isUpcomingEdition, latestPast } from "../rules/v7";
import { editionOrdinals } from "../rules/v8";
import { isDroneSession, type EventSegment } from "../rules/vocab";
import { accountsAt, EDITION_COLUMNS, editionSchema, englishSeries, readAll, SERIES_COLUMNS, seriesSchema, toEdition, toSeries, type Supabase, type V7Edition, type V7Series, applySegments, readSeriesSegments, withoutRemoved } from "./v7-queries";

/**
 * Events boards V12 Overview, V13 By partner, V15 All events (S-local-91): one read of every upcoming edition in the
 * next 12 months with its priority (rule_version 'event_priority', plain counts), attendance level, partners (priority
 * partners first), our accounts, speakers and, once S-local-90 is applied, its scale and footfall. RLS applies.
 */

export type EventRow = {
  id: string;
  seriesId: string;
  title: string;
  seriesName: string;
  /** The saved series name when `seriesName` shows its English (S-local-70); null when English. */
  seriesNameOriginal: string | null;
  segments: EventSegment[];
  /** "" for an edition with only a year (in `undatedRows`). */
  start: string;
  end: string;
  year: number | null;
  city: string | null;
  countryCode: string | null;
  url: string | null;
  /** 1 = the first edition of this series saved in the app. */
  ordinal: number;
  editionsInApp: number;
  attendance: AttendanceValue;
  priority: EventPriority;
  reason: EventPriorityReason;
  partners: EditionPartnerRow[];
  accounts: number;
  /** Of those, target accounts (Tier 1 or 2). */
  targetAccounts: number;
  /** S-local-115: of those, accounts linked to a FlytForce company tagged Secura. */
  securaCrm: number;
  /** S-local-94: the series is closed to companies. */
  closedToCompanies: boolean;
  /** Our accounts attending, most useful first (customers, open deals, MQLs, champions, then by name). */
  accountNames: Array<{ id: string; name: string }>;
  speakers: number;
  /** "Over 12,000 attendees" from S-local-90's v_edition_size (this edition, else the series' latest earlier one); null if none. */
  scale: EventScale | null;
  /** S-local-105: agenda sessions about drones at this edition (not undone). */
  droneSessions: number;
  /** S-local-108: the programme was read ("checked"), is not online yet, or was not checked. */
  programme: "checked" | "not_published" | "not_checked";
  /** Owner, 20 Nov 2026: the series' last edition before this one (dates, priority partners, accounts); null if none in the app. */
  lastEdition: LastEdition | null;
};

/** The edition before an upcoming one (owner, 20 Nov 2026: "did they attend last year also"; "date of the last and the next edition"). */
export type LastEdition = { id: string; start: string; end: string; year: number | null; partners: EditionPartnerRow[]; priorityPartners: string[]; accounts: number; targetAccounts: number; securaCrm: number; droneSessions: number };

export type EventsBoard = {
  today: string;
  rows: EventRow[];
  /** Upcoming editions with only a year (no dates yet) inside the 12-month window (owner, 19 Nov 2026: "no way for me to see the undated events"). */
  undatedRows: EventRow[];
  /** S-local-94: editions of series closed to companies (dated and undated), left out of rows / undatedRows. */
  closedRows: EventRow[];
  /** Upcoming editions with only a year, by year (inside the 12-month window). */
  undated: Array<{ year: number; count: number }>;
  /** Owner, 20 Nov 2026 ("its not showing why", Infopol Xpo): every series in scope with its last and next edition, so search finds a series with no edition in the 12-month window. */
  seriesIndex: SeriesHit[];
  params: EventPriorityParams;
};

/** One edition's dates for the series search rows. */
export type EditionWhen = { id: string; start: string; end: string; year: number | null };
export type SeriesHit = {
  seriesId: string;
  name: string;
  nameOriginal: string | null;
  city: string | null;
  countryCode: string | null;
  closedToCompanies: boolean;
  segments: EventSegment[];
  last: EditionWhen | null;
  next: EditionWhen | null;
};

export type BoardFilters = { scope: string | null; segment: EventSegment | null; q: string | null };

const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const partSchema = z.object({ edition_id: z.uuid(), decision: z.string(), level: z.string().nullable() });

const sizeSchema = z.object({ edition_id: z.uuid(), metric: z.string(), value: z.number(), bound: z.string(), unit: z.string().nullable(), pending: z.boolean(), source_url: z.string() });

/**
 * Rule v5 (owner, 20 Nov 2026): the countries where we hold target accounts (Tier 1 or 2), read only when the live
 * params ask for it. A priority partner makes an event High only in these countries.
 */
async function targetCountries(supabase: Supabase, params: EventPriorityParams): Promise<Set<string>> {
  if (!params.priorityPartnerTargetCountriesOnly) return new Set();
  const rows = await readAll(
    (f, t) => supabase.from("account_dfr_profile").select("account_id, account:account_id(country_code)").in("tier", [1, 2]).order("account_id").range(f, t),
    z.object({ account_id: z.uuid(), account: z.object({ country_code: z.string().nullable() }).nullable() }),
    "target countries",
  );
  return new Set(rows.map((r) => r.account?.country_code).filter((c): c is string => !!c));
}

/** Scale and footfall for one edition: its own figures, else the series' latest earlier edition that has some (with that year). */
export type EventScale = { text: string; year: number | null; url: string; pending: boolean; attendees: number | null; attendeesPending: boolean };
type EditionKey = { id: string; seriesId: string; year: number | null; startDate: string | null };

/** S-local-90's v_edition_size: attendees (and exhibitors) per edition as one short line, with the saved page. */
async function scaleLines(supabase: Supabase, dated: EditionKey[], all: EditionKey[]): Promise<Map<string, EventScale>> {
  const out = new Map<string, EventScale>();
  const series = new Set(dated.map((e) => e.seriesId));
  const pool = all.filter((e) => series.has(e.seriesId));
  if (pool.length === 0) return out;
  const rows = await selectIn(
    pool.map((e) => e.id),
    (chunk, f, t) => supabase.from("v_edition_size" as never).select("edition_id, metric, value, bound, unit, pending, source_url").in("edition_id", chunk).order("figure_id").range(f, t) as never,
    { what: "event size" },
  ).then((d) => z.array(sizeSchema).parse(d));
  const fmt = (n: number) => n.toLocaleString("en-GB");
  const lead = (b: string) => (b === "at_least" ? "Over " : b === "about" ? "About " : b === "up_to" ? "Up to " : "");
  const by = new Map<string, Map<string, z.infer<typeof sizeSchema>>>();
  for (const r of rows) if (r.metric === "attendees" || r.metric === "exhibitors") by.set(r.edition_id, (by.get(r.edition_id) ?? new Map()).set(r.metric, r));
  const lineOf = (m: Map<string, z.infer<typeof sizeSchema>>) => {
    const a = m.get("attendees");
    const x = m.get("exhibitors");
    const parts: string[] = [];
    if (a) parts.push(`${lead(a.bound)}${fmt(a.value)} attendees`);
    if (x) parts.push(`${parts.length ? lead(x.bound).toLowerCase() : lead(x.bound)}${fmt(x.value)} exhibitors`);
    const first = a ?? x;
    return first ? { text: parts.join(", "), url: first.source_url, pending: Boolean(a?.pending || x?.pending), attendees: a?.value ?? null, attendeesPending: Boolean(a?.pending) } : null;
  };
  const when = (e: EditionKey) => e.startDate ?? (e.year ? `${e.year}-12-31` : "");
  for (const e of dated) {
    const own = by.get(e.id);
    if (own) {
      const l = lineOf(own);
      if (l) { out.set(e.id, { ...l, year: null }); continue; }
    }
    const earlier = pool
      .filter((p) => p.seriesId === e.seriesId && p.id !== e.id && by.has(p.id) && when(p) < when(e))
      .sort((a, b) => when(b).localeCompare(when(a)))[0];
    const l = earlier ? lineOf(by.get(earlier.id) ?? new Map()) : null;
    if (earlier && l) out.set(e.id, { ...l, year: earlier.year ?? (earlier.startDate ? Number(earlier.startDate.slice(0, 4)) : null) });
  }
  return out;
}

/** Attendees that may count toward priority (rule v3): none when the figure is pending and pending figures do not count. */
const attendeesFor = (s: EventScale | null | undefined, p: EventPriorityParams) => (!s?.attendees ? null : s.attendeesPending && p.countPendingFigures === false ? null : s.attendees);

async function priorityParams(supabase: Supabase): Promise<EventPriorityParams> {
  return (await loadRuleParams(supabase, "event_priority", eventPriorityParamsSchema, { defaults: DEFAULT_EVENT_PRIORITY_PARAMS })).params;
}

/** The board for one request (React cache: Overview, By partner and All events share it). */
export const getEventsBoard = cache(async (scope: string | null): Promise<EventsBoard> => {
  await requireUser();
  return buildEventsBoard(await createClient(), scope);
});

/** The board from a given client: the Events pages (the request's client) and the events radar job (its own sign-in). */
export async function buildEventsBoard(supabase: Supabase, scope: string | null): Promise<EventsBoard> {
  const now = new Date();
  const today = isoDay(now);
  const horizon = isoDay(new Date(now.getTime() + 365 * 86_400_000));
  const [seriesRows, editionRows, parts, params, segmentRows] = await Promise.all([
    readAll((f, t) => supabase.from("event_series").select(SERIES_COLUMNS).order("id").range(f, t), seriesSchema, "events"),
    readAll((f, t) => supabase.from("event_edition").select(EDITION_COLUMNS).order("id").range(f, t), editionSchema, "editions"),
    readAll((f, t) => supabase.from("event_participation").select("edition_id, decision, level").order("edition_id").range(f, t), partSchema, "attendance"),
    priorityParams(supabase),
    readSeriesSegments(supabase),
  ]);
  // S-local-95: English names are read alongside the stage-3 reads below (they only change names, which the scope
  // and date filters here never look at) and swapped in before any row is built.
  // S-local-106: the shown DFR / SSP tags come from the accounts present (set by hand wins).
  // S-local-116: a deleted series and its editions leave the board (and so the events radar, which reads it).
  const kept = withoutRemoved(seriesRows, editionRows);
  const rawSeries = applySegments(kept.series.map(toSeries), segmentRows);
  const englishRead = englishSeries(rawSeries, supabase);
  const series = new Map<string, V7Series>(rawSeries.map((s) => [s.id, s]));
  const editions = kept.editions.map(toEdition);
  const ordinals = editionOrdinals(editions);
  const perSeries = new Map<string, number>();
  for (const e of editions) perSeries.set(e.seriesId, (perSeries.get(e.seriesId) ?? 0) + 1);
  const att = new Map(parts.map((p) => [p.edition_id, attendanceOf(p.decision, p.level)]));

  const inScope = (e: V7Edition) => {
    const s = series.get(e.seriesId);
    return !!s && (!scope || (e.countryCode ?? s.usualCountry ?? null) === scope);
  };
  const upcoming = editions.filter((e) => isUpcomingEdition(e, today) && inScope(e));
  const dated = upcoming.filter((e) => e.startDate && e.startDate <= horizon && (e.endDate ?? e.startDate) >= today);
  const undatedMap = new Map<number, number>();
  const lastYear = Number(horizon.slice(0, 4));
  for (const e of upcoming) if (!e.startDate && e.year && e.year <= lastYear && !series.get(e.seriesId)?.closedToCompanies) undatedMap.set(e.year, (undatedMap.get(e.year) ?? 0) + 1);

  const undatedEds = upcoming.filter((e) => !e.startDate && e.year && e.year <= lastYear);
  const ids = [...dated, ...undatedEds].map((e) => e.id);
  // Owner, 20 Nov 2026: each upcoming edition's previous edition (same series, started before it, or an earlier year).
  const bySeries = new Map<string, V7Edition[]>();
  for (const e of editions) bySeries.set(e.seriesId, [...(bySeries.get(e.seriesId) ?? []), e]);
  const previousOf = new Map<string, V7Edition>();
  for (const e of [...dated, ...undatedEds]) {
    const before = (bySeries.get(e.seriesId) ?? []).filter((x) =>
      x.id !== e.id && (e.startDate && x.startDate ? x.startDate < e.startDate : (x.year ?? 0) < (e.year ?? Number((e.startDate ?? today).slice(0, 4)))) && (x.startDate ?? `${x.year ?? 0}`) <= today,
    );
    const prev = before.sort((a, b) => (b.startDate ?? `${b.year ?? 0}`).localeCompare(a.startDate ?? `${a.year ?? 0}`))[0];
    if (prev) previousOf.set(e.id, prev);
  }
  const withPrev = [...new Set([...ids, ...[...previousOf.values()].map((e) => e.id)])];
  const [partners, at, speakerRows, scale, mainSites, englishRows, targetCc, sessionRows, programmeRows] = await Promise.all([
    partnersByEditionWith(supabase, withPrev),
    accountsAt(supabase, withPrev),
    // S-local-95: 100 editions a request, four chunks at a time (was one after another).
    inChunks(
      ids,
      (chunk) =>
        readAll(
          (f, t) => supabase.from("event_appearance").select("edition_id, person_id").in("edition_id", chunk).in("role", ["speaker", "panellist"]).neq("review_status", "undone").order("id").range(f, t),
          z.object({ edition_id: z.uuid(), person_id: z.uuid() }),
          "speakers",
        ),
      { size: 100 },
    ),
    scaleLines(supabase, [...dated, ...undatedEds], editions),
    seriesMainWebsites(supabase, [...dated, ...undatedEds].map((e) => e.seriesId)),
    englishRead,
    targetCountries(supabase, params),
    inChunks(
      withPrev,
      (chunk) =>
        readAll(
          (f, t) => supabase.from("event_session").select("id, edition_id, topics").in("edition_id", chunk).neq("review_status", "undone").order("id").range(f, t),
          z.object({ id: z.uuid(), edition_id: z.uuid(), topics: z.array(z.string()) }),
          "drone sessions",
        ),
      { size: 100 },
    ),
    // S-local-108: the programme check per edition (no row = not checked).
    inChunks(
      ids,
      (chunk) =>
        readAll(
          (f, t) => supabase.from("event_agenda_check").select("edition_id, published").in("edition_id", chunk).order("edition_id").range(f, t),
          z.object({ edition_id: z.uuid(), published: z.boolean() }),
          "programme checks",
        ),
      { size: 100 },
    ),
  ]);
  const programme = new Map(programmeRows.map((r) => [r.edition_id, r.published ? ("checked" as const) : ("not_published" as const)]));
  const sessions = new Map<string, number>();
  // S-local-110: only sessions with a drone topic count as drone sessions (the other agenda topics show on the event page).
  for (const r of sessionRows) if (isDroneSession(r.topics)) sessions.set(r.edition_id, (sessions.get(r.edition_id) ?? 0) + 1);
  for (const s of englishRows) series.set(s.id, s);
  const speakers = new Map<string, Set<string>>();
  for (const s of speakerRows) speakers.set(s.edition_id, (speakers.get(s.edition_id) ?? new Set()).add(s.person_id));
  const accounts = new Map<string, Map<string, { id: string; name: string; rank: number; target: boolean; tier: number | null; securaCrm: boolean }>>();
  for (const a of at) {
    const m = accounts.get(a.edition_id) ?? new Map();
    const rank = a.is_customer ? 0 : a.has_open_deal ? 1 : a.has_open_lead ? 2 : a.is_champion ? 3 : 4;
    const prev = m.get(a.account_id);
    // Target account = Tier 1 or 2 (owner decision 14's target accounts).
    const target = a.tier === 1 || a.tier === 2 || Boolean(prev?.target);
    const securaCrm = a.is_secura_crm || Boolean(prev?.securaCrm);
    if (!prev || rank < prev.rank) m.set(a.account_id, { id: a.account_id, name: a.account_name, rank, target, tier: a.tier ?? prev?.tier ?? null, securaCrm });
    else {
      if (target && !prev.target) prev.target = true;
      if (securaCrm) prev.securaCrm = true;
    }
    accounts.set(a.edition_id, m);
  }

  const lastOf = (id: string): LastEdition | null => {
    const p = previousOf.get(id);
    if (!p) return null;
    const accs = [...(accounts.get(p.id)?.values() ?? [])];
    return {
      id: p.id,
      start: p.startDate ?? "",
      end: p.endDate ?? p.startDate ?? "",
      year: p.year ?? (p.startDate ? Number(p.startDate.slice(0, 4)) : null),
      partners: partners.get(p.id) ?? [],
      priorityPartners: (partners.get(p.id) ?? []).filter((x) => x.isPriority).map((x) => x.name),
      accounts: accs.length,
      targetAccounts: accs.filter((a) => a.target).length,
      securaCrm: accs.filter((a) => a.securaCrm).length,
      droneSessions: sessions.get(p.id) ?? 0,
    };
  };
  const toRow = (e: (typeof editions)[number]): EventRow => {
    const s = series.get(e.seriesId) as V7Series; // inScope dropped editions without a series
    const ps = partners.get(e.id) ?? [];
    const accs = [...(accounts.get(e.id)?.values() ?? [])].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
    const cc = e.countryCode ?? s.usualCountry ?? null;
    const pri = eventPriority(
      { segments: s.segments, priorityPartners: ps.filter((p) => p.isPriority).length, otherPartners: ps.filter((p) => !p.isPriority).length, accounts: priorityAccounts(accs.map((a) => a.tier), params), attendees: attendeesFor(scale.get(e.id), params), inTargetCountry: cc !== null && targetCc.has(cc) },
      params,
    );
    return {
      id: e.id,
      seriesId: e.seriesId,
      title: editionTitle(s.name, e.label, s.nameOriginal),
      seriesName: s.name,
      seriesNameOriginal: s.nameOriginal,
      segments: s.segments,
      start: e.startDate ?? "",
      end: e.endDate ?? e.startDate ?? "",
      year: e.year ?? (e.startDate ? Number(e.startDate.slice(0, 4)) : null),
      city: e.city,
      countryCode: e.countryCode ?? s.usualCountry,
      url: e.url ?? s.website ?? mainSites.get(e.seriesId)?.url ?? null,
      ordinal: ordinals.get(e.id) ?? 1,
      editionsInApp: perSeries.get(e.seriesId) ?? 1,
      attendance: att.get(e.id) ?? "none",
      priority: pri.priority,
      reason: pri.reason,
      partners: ps,
      accounts: accs.length,
      targetAccounts: accs.filter((a) => a.target).length,
      securaCrm: accs.filter((a) => a.securaCrm).length,
      closedToCompanies: s.closedToCompanies,
      accountNames: accs.map(({ id, name }) => ({ id, name })),
      speakers: speakers.get(e.id)?.size ?? 0,
      scale: scale.get(e.id) ?? null,
      droneSessions: sessions.get(e.id) ?? 0,
      programme: programme.get(e.id) ?? "not_checked",
      lastEdition: lastOf(e.id),
    };
  };
  // S-local-94 (owner, 19 Nov 2026): series closed to companies leave the lists; All events can show them on request.
  const isClosed = (e: { seriesId: string }) => series.get(e.seriesId)?.closedToCompanies === true;
  const rows = dated.filter((e) => !isClosed(e)).map(toRow);
  const undatedRows = undatedEds
    .filter((e) => !isClosed(e))
    .map(toRow)
    .sort((a, b) => (a.year ?? 0) - (b.year ?? 0) || a.title.localeCompare(b.title));
  const closedRows = [...dated, ...undatedEds].filter(isClosed).map(toRow);
  rows.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  const undated = [...undatedMap].sort((a, b) => a[0] - b[0]).map(([year, count]) => ({ year, count }));
  const when = (e: V7Edition | null | undefined): EditionWhen | null =>
    e ? { id: e.id, start: e.startDate ?? "", end: e.endDate ?? e.startDate ?? "", year: e.year ?? (e.startDate ? Number(e.startDate.slice(0, 4)) : null) } : null;
  const seriesIndex: SeriesHit[] = [];
  for (const s of series.values()) {
    const eds = (bySeries.get(s.id) ?? []).filter((e) => e.status !== "cancelled");
    if (scope && s.usualCountry !== scope && !eds.some((e) => e.countryCode === scope)) continue;
    const next = eds.filter((e) => isUpcomingEdition(e, today)).sort(bySoonest)[0];
    const last = latestPast(eds, today);
    seriesIndex.push({
      seriesId: s.id,
      name: s.name,
      nameOriginal: s.nameOriginal,
      city: (next ?? last)?.city ?? s.usualCity,
      countryCode: (next ?? last)?.countryCode ?? s.usualCountry,
      closedToCompanies: s.closedToCompanies,
      segments: s.segments,
      last: when(last),
      next: when(next),
    });
  }
  return { today, rows, undatedRows, closedRows, undated, seriesIndex, params };
}

/**
 * A search word matches when it is in the text, or when it is exactly the
 * two-letter country code ("be" finds Belgium, but "be" alone does not match
 * every title that contains those letters).
 */
function wordMatches(word: string, hay: string, countryCode: string | null | undefined): boolean {
  if (hay.includes(word)) return true;
  return countryCode ? word === countryCode.toLowerCase() : false;
}

/** Segment and search filters, applied after the shared read. */
export function filterRows(rows: EventRow[], f: BoardFilters): EventRow[] {
  return rows.filter((r) => {
    if (f.segment && !r.segments.includes(f.segment)) return false;
    if (f.q) {
      // Owner, 19 Nov 2026: search an event or a partner (partner names attending count too).
      // Owner, 24 Nov 2026: also the country (name, or its code), not only the city.
      const hay = norm(`${r.title} ${r.seriesNameOriginal ?? ""} ${r.city ?? ""} ${countryName(r.countryCode)} ${r.partners.map((p) => p.name).join(" ")}`);
      if (!norm(f.q).split(/\s+/).filter(Boolean).every((w) => wordMatches(w, hay, r.countryCode))) return false;
    }
    return true;
  });
}

/** Search over every series (name, saved name, city, country), for series the dated and undated lists do not show. */
export function searchSeries(index: SeriesHit[], q: string, shown: ReadonlySet<string>, segment: EventSegment | null): SeriesHit[] {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return index
    .filter((s) => !shown.has(s.seriesId) && (!segment || s.segments.includes(segment)))
    .filter((s) => {
      const hay = norm(`${s.name} ${s.nameOriginal ?? ""} ${s.city ?? ""} ${countryName(s.countryCode)}`);
      return words.every((w) => wordMatches(w, hay, s.countryCode));
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/* ---------------- Event page (V15_EventPage) ---------------- */

export type EditionSpeaker = { personId: string; name: string; title: string | null; countryCode: string | null; session: string | null; drone: boolean; fromAccount: boolean };
export type EditionV9 = {
  attendance: AttendanceValue;
  notes: string;
  priority: EventPriority;
  reason: EventPriorityReason;
  partners: EditionPartnerRow[];
  accounts: Array<{ id: string; name: string; countryCode: string | null; pending: boolean; tier: number | null; securaCrm: boolean }>;
  speakers: EditionSpeaker[];
  speakersTotal: number;
  /** Every speaker on the programme, before the key-speaker filter. */
  speakersAll: number;
  /** The saved programme page most speakers come from (View full program). */
  programmeUrl: string | null;
  editionsInApp: number;
};

const DRONE_RE = new RegExp(
  Object.values(DRONE_WORDS)
    .flat()
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|"),
  "i",
);
/** Drone-related topics beyond the plain drone words: DFR, BVLOS, counter-drone, U-space (owner, 19 Nov 2026). */
const DRONE_TOPIC_RE = /\bDFR\b|first[- ]responders?\b.*\bdrone|drone as (a )?first responder|\bBVLOS\b|\bC-?UAS\b|counter[- ]?(drone|uas)|anti[- ]?drone|\bU-?space\b|drone[- ]?dock|drone[- ]in[- ]a[- ]box/i;

export async function getEditionV9(editionId: string, seriesId: string, segments: readonly string[]): Promise<EditionV9> {
  await requireUser();
  const supabase = await createClient();
  const [part, partners, at, apps, siblings, params] = await Promise.all([
    supabase.from("event_participation").select("decision, level, note").eq("edition_id", editionId).maybeSingle(),
    getPartnersByEdition([editionId]).then((m) => m.get(editionId) ?? []),
    accountsAt(supabase, [editionId]),
    supabase.from("event_appearance").select("person_id, role, topic, source_item_id, person:person_id(full_name)").eq("edition_id", editionId).in("role", ["speaker", "panellist"]).neq("review_status", "undone").limit(1000),
    supabase.from("event_edition").select("id", { count: "exact", head: true }).eq("series_id", seriesId),
    priorityParams(supabase),
  ]);
  if (part.error) throw new Error(`attendance: ${part.error.message}`);
  if (apps.error) throw new Error(`speakers: ${apps.error.message}`);
  if (siblings.error) throw new Error(`editions: ${siblings.error.message}`);
  const p = part.data ? partSchema.omit({ edition_id: true }).extend({ note: z.string().nullable() }).parse(part.data) : null;
  const appRows = z
    .array(z.object({ person_id: z.uuid(), role: z.string(), topic: z.string().nullable(), source_item_id: z.uuid().nullable(), person: z.object({ full_name: z.string() }).nullable() }))
    .parse(apps.data ?? []);

  // One row per speaker: their sessions joined, their current job title.
  const byPerson = new Map<string, { name: string; sessions: string[]; items: string[] }>();
  for (const a of appRows) {
    const e = byPerson.get(a.person_id) ?? { name: a.person?.full_name ?? "", sessions: [], items: [] };
    if (a.topic && !e.sessions.includes(a.topic)) e.sessions.push(a.topic);
    if (a.source_item_id) e.items.push(a.source_item_id);
    byPerson.set(a.person_id, e);
  }
  const ids = [...byPerson.keys()];
  const titles = new Map<string, string>();
  const speakerCountry = new Map<string, string>();
  const atAccount = new Set<string>();
  for (let i = 0; i < ids.length; i += 150) {
    const { data, error } = await supabase.from("employment").select("person_id, title, account_id, account:account_id(country_code)").in("person_id", ids.slice(i, i + 150)).is("end_date", null).order("id").limit(1000);
    if (error) throw new Error(`speaker titles: ${error.message}`);
    for (const r of data ?? []) {
      if (r.title && !titles.has(r.person_id)) titles.set(r.person_id, r.title);
      const cc = (r.account as { country_code?: string | null } | null)?.country_code;
      if (cc && !speakerCountry.has(r.person_id)) speakerCountry.set(r.person_id, cc);
      if (r.account_id && r.account) atAccount.add(r.person_id);
    }
  }
  const speakers: EditionSpeaker[] = ids
    .map((id) => {
      const e = byPerson.get(id) as { name: string; sessions: string[]; items: string[] };
      const title = titles.get(id) ?? null;
      const session = e.sessions.join("; ") || null;
      const words = `${session ?? ""} ${title ?? ""}`;
      return {
        personId: id,
        name: e.name,
        title: title ? title.charAt(0).toUpperCase() + title.slice(1) : null,
        countryCode: speakerCountry.get(id) ?? null,
        session,
        drone: DRONE_RE.test(words) || DRONE_TOPIC_RE.test(words),
        fromAccount: atAccount.has(id),
      };
    })
    // Owner, 19 Nov 2026: key speakers = people from our accounts, and people speaking on drones, DFR or related topics.
    .filter((s) => s.fromAccount || s.drone)
    .sort((a, b) => Number(b.drone) - Number(a.drone) || Number(b.fromAccount) - Number(a.fromAccount) || Number(!!b.session) - Number(!!a.session) || a.name.localeCompare(b.name));

  // The programme page: the saved page most speaker rows point to.
  const counts = new Map<string, number>();
  for (const e of byPerson.values()) for (const i of new Set(e.items)) counts.set(i, (counts.get(i) ?? 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  let programmeUrl: string | null = null;
  if (top) {
    const { data, error } = await supabase.from("source_item").select("url").eq("id", top).maybeSingle();
    if (error) throw new Error(`programme page: ${error.message}`);
    programmeUrl = data?.url && /^https?:\/\//.test(data.url) ? data.url : null;
  }

  const accMap = new Map<string, { id: string; name: string; countryCode: string | null; pending: boolean; tier: number | null; securaCrm: boolean }>();
  for (const a of at) {
    const prev = accMap.get(a.account_id);
    accMap.set(a.account_id, { id: a.account_id, name: a.account_name, countryCode: null, pending: prev ? prev.pending && a.pending : a.pending, tier: a.tier ?? prev?.tier ?? null, securaCrm: a.is_secura_crm || Boolean(prev?.securaCrm) });
  }
  const accIds = [...accMap.keys()];
  for (let i = 0; i < accIds.length; i += 150) {
    const { data, error } = await supabase.from("account").select("id, country_code").in("id", accIds.slice(i, i + 150)).order("id");
    if (error) throw new Error(`account countries: ${error.message}`);
    for (const r of data ?? []) {
      const a = accMap.get(r.id);
      if (a) a.countryCode = r.country_code;
    }
  }
  const accounts = [...accMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  // Scale (rule v3): the same figure as All events (this edition's, else the series' latest earlier one).
  const [{ data: sib, error: sibErr }, { data: ser, error: serErr }, targetCc] = await Promise.all([
    supabase.from("event_edition").select("id, series_id, year, start_date, country_code").eq("series_id", seriesId).order("id").limit(200),
    supabase.from("event_series").select("usual_country_code").eq("id", seriesId).maybeSingle(),
    targetCountries(supabase, params),
  ]);
  if (sibErr) throw new Error(`editions: ${sibErr.message}`);
  if (serErr) throw new Error(`event: ${serErr.message}`);
  const editionCc = (sib ?? []).find((r) => r.id === editionId)?.country_code ?? ser?.usual_country_code ?? null;
  const keys = (sib ?? []).map((r) => ({ id: r.id, seriesId: r.series_id, year: r.year, startDate: r.start_date }));
  const me = keys.find((k) => k.id === editionId);
  const scale = me ? (await scaleLines(supabase, [me], keys)).get(editionId) : undefined;
  const pri = eventPriority(
    { segments, priorityPartners: partners.filter((x) => x.isPriority).length, otherPartners: partners.filter((x) => !x.isPriority).length, accounts: priorityAccounts(accounts.map((a) => a.tier), params), attendees: attendeesFor(scale, params), inTargetCountry: editionCc !== null && targetCc.has(editionCc) },
    params,
  );
  return {
    attendance: attendanceOf(p?.decision, p?.level),
    notes: p?.note ?? "",
    priority: pri.priority,
    reason: pri.reason,
    partners,
    accounts,
    speakers,
    speakersTotal: speakers.length,
    speakersAll: byPerson.size,
    programmeUrl,
    editionsInApp: siblings.count ?? 1,
  };
}

/** An account's name (the organiser found by research, S-local-93), or null. */
export async function accountNameOf(accountId: string | null | undefined): Promise<string | null> {
  if (!accountId || !z.uuid().safeParse(accountId).success) return null;
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("account").select("canonical_name").eq("id", accountId).maybeSingle();
  if (error) throw new Error(`organiser: ${error.message}`);
  return data?.canonical_name ?? null;
}

/** S-local-90 / 93: size figures and details research added to this edition that wait for Keep / Undo. */
export type PendingResearchRow = {
  kind: "figure" | "detail";
  id: string;
  what: string;
  value: string;
  basis: string | null;
  words: string;
  sourceUrl: string | null;
};

export async function getEditionPendingResearch(editionId: string): Promise<PendingResearchRow[]> {
  await requireUser();
  const supabase = await createClient();
  const [figs, dets] = await Promise.all([
    supabase.from("event_edition_figure").select("id, metric, value, bound, unit, basis, words, source:source_item_id(url)").eq("edition_id", editionId).eq("review_status", "pending").order("id").limit(200),
    supabase.from("event_edition_detail").select("id, field, value, words, source:source_item_id(url)").eq("edition_id", editionId).eq("review_status", "pending").order("id").limit(200),
  ]);
  if (figs.error) throw new Error(`pending figures: ${figs.error.message}`);
  if (dets.error) throw new Error(`pending details: ${dets.error.message}`);
  const urlOf = (s: unknown) => {
    const u = (s as { url?: string | null } | null)?.url ?? null;
    return u && /^https?:\/\//.test(u) ? u : null;
  };
  const RW = EVENTS_V9_WORDS.page.research;
  const fmt = (n: number) => n.toLocaleString("en-GB");
  const out: PendingResearchRow[] = [
    ...(figs.data ?? []).map((f) => ({
      kind: "figure" as const,
      id: f.id,
      what: RW.metric[f.metric as keyof typeof RW.metric] ?? f.metric,
      value: `${RW.bound[f.bound as keyof typeof RW.bound] ?? ""}${fmt(f.value)}${f.unit ? ` ${RW.unit[f.unit as keyof typeof RW.unit] ?? f.unit}` : ""}`,
      basis: RW.basis[f.basis as keyof typeof RW.basis] ?? null,
      words: f.words,
      sourceUrl: urlOf(f.source),
    })),
    ...(dets.data ?? []).map((d) => ({
      kind: "detail" as const,
      id: d.id,
      what: RW.field[d.field as keyof typeof RW.field] ?? d.field,
      value: d.value,
      basis: null,
      words: d.words,
      sourceUrl: urlOf(d.source),
    })),
  ];
  return out;
}

/**
 * The event's main website (owner, 19 Nov 2026: "use the event's main website … and set it for the editions also"):
 * from the websites research found for any edition of the series (S-local-93 v_edition_details), the most common
 * site, and within it the shortest address (the closest to the home page). Shown on every edition that has no
 * website of its own; a person's edition or series website wins. Derived on read, never stored.
 */
export type MainWebsite = { url: string; sourceUrl: string | null; pending: boolean };

export async function seriesMainWebsites(supabase: Supabase, seriesIds: string[]): Promise<Map<string, MainWebsite>> {
  const out = new Map<string, MainWebsite>();
  const ids = [...new Set(seriesIds)];
  if (!ids.length) return out;
  const seriesOf = new Map<string, string>();
  // S-local-95: both reads 150 ids a request, four chunks at a time (were one chunk after another). Rows keep chunk order.
  const editionRows = await inChunks(
    ids,
    async (part) => {
      const { data, error } = await supabase.from("event_edition").select("id, series_id").in("series_id", part).order("id").limit(1000);
      if (error) throw new Error(`editions: ${error.message}`);
      return data ?? [];
    },
    { size: 150 },
  );
  for (const r of editionRows) seriesOf.set(r.id, r.series_id);
  const editionIds = [...seriesOf.keys()];
  const found = new Map<string, Array<{ url: URL; raw: string; sourceUrl: string | null; pending: boolean }>>();
  const detailRows = await inChunks(
    editionIds,
    async (part) => {
      const { data, error } = await supabase
        .from("v_edition_details")
        .select("detail_id, edition_id, value, pending, source_url")
        .eq("field", "website")
        .in("edition_id", part)
        .order("detail_id")
        .limit(1000);
      if (error) throw new Error(`event websites: ${error.message}`);
      return data ?? [];
    },
    { size: 150 },
  );
  for (const r of detailRows) {
    const sid = r.edition_id ? seriesOf.get(r.edition_id) : undefined;
    if (!sid || !r.value) continue;
    let url: URL;
    try {
      url = new URL(r.value);
    } catch {
      continue;
    }
    found.set(sid, [...(found.get(sid) ?? []), { url, raw: r.value, sourceUrl: r.source_url ?? null, pending: Boolean(r.pending) }]);
  }
  const host = (u: URL) => u.hostname.toLowerCase().replace(/^www\./, "");
  for (const [sid, list] of found) {
    const counts = new Map<string, number>();
    for (const x of list) counts.set(host(x.url), (counts.get(host(x.url)) ?? 0) + 1);
    const top = [...counts].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0]?.[0];
    const pick = list
      .filter((x) => host(x.url) === top)
      .sort((a, b) => (a.url.pathname + a.url.search).length - (b.url.pathname + b.url.search).length || Number(a.pending) - Number(b.pending))[0];
    if (pick) out.set(sid, { url: pick.raw, sourceUrl: pick.sourceUrl, pending: pick.pending });
  }
  return out;
}
