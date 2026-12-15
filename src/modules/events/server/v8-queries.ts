import "server-only";
import { z } from "zod";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { getPartnersByEdition, type EditionPartnerRow } from "@/modules/partners/server";
import { editionTitle } from "../rules/format";
import { bySoonest, isUpcomingEdition } from "../rules/v7";
import { accountRank, editionOrdinals, monthGridWeeks, overlapsMonth } from "../rules/v8";
import { PARTICIPATION_DECISIONS, type EventSegment, type ParticipationDecision } from "../rules/vocab";
import {
  accountsAt,
  check,
  EDITION_COLUMNS,
  editionSchema,
  participationSchema,
  readAll,
  SERIES_COLUMNS,
  withoutRemoved,
  englishSeries,
  withSegments,
  seriesSchema,
  toEdition,
  toSeries,
  type Supabase,
  type V7Edition,
  type AccountAt,
  type V7Series,
} from "./v7-queries";

/**
 * Events redesign reads (manager brief via the owner, 18 Nov 2026; boards V10_Events*, S-local-60):
 * the List (cards), Calendar (year strip + month grid) and Series views, and the edition page's
 * speakers, accounts and editions. RLS applies (the user's client).
 */

const today = () => new Date().toISOString().slice(0, 10);

export type EventsFilters = {
  scope: string | null;
  segment: EventSegment | null;
  attending: ParticipationDecision | null;
  withPartners: boolean;
  q: string | null;
};

export type EventCard = V7Edition & {
  title: string;
  seriesName: string;
  segments: EventSegment[];
  cadence: V7Series["cadence"];
  /** 1 = the first edition of this series saved in the app. */
  ordinal: number;
  decision: ParticipationDecision;
  speakers: number;
  accounts: number;
  /** Distinct accounts attending that are live customers / have an open deal (Argus, FlytForce) / are MQLs (S-local-62). */
  customers: number;
  openDeals: number;
  mqls: number;
  partners: EditionPartnerRow[];
};

type Base = { series: Map<string, V7Series>; editions: V7Edition[]; decisions: Map<string, ParticipationDecision>; ordinals: Map<string, number> };

async function loadBase(supabase: Supabase): Promise<Base> {
  const [seriesRows, editionRows, part] = await Promise.all([
    readAll((f, t) => supabase.from("event_series").select(SERIES_COLUMNS).order("id").range(f, t), seriesSchema, "events"),
    readAll((f, t) => supabase.from("event_edition").select(EDITION_COLUMNS).order("id").range(f, t), editionSchema, "editions"),
    readAll((f, t) => supabase.from("event_participation").select("edition_id, decision").order("edition_id").range(f, t), participationSchema.pick({ edition_id: true, decision: true }), "Attending"),
  ]);
  const kept = withoutRemoved(seriesRows, editionRows);
  const editions = kept.editions.map(toEdition);
  return {
    series: new Map((await englishSeries(await withSegments(kept.series.map(toSeries), supabase))).map((s) => [s.id, s])),
    editions,
    decisions: new Map(part.map((p) => [p.edition_id, p.decision])),
    ordinals: editionOrdinals(editions),
  };
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Scope country, segment, attending and search; the partner filter runs after partners are read. */
function matches(base: Base, e: V7Edition, f: EventsFilters): boolean {
  const s = base.series.get(e.seriesId);
  if (!s) return false;
  if (f.scope && (e.countryCode ?? s.usualCountry ?? null) !== f.scope) return false;
  if (f.segment && !s.segments.includes(f.segment)) return false;
  if (f.attending && (base.decisions.get(e.id) ?? "undecided") !== f.attending) return false;
  if (f.q) {
    const hay = norm(`${s.name} ${s.nameOriginal ?? ""} ${e.label} ${e.city ?? ""} ${e.venue ?? ""}`);
    if (!norm(f.q).split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false;
  }
  return true;
}

/** Speakers (speaker / panellist) and our accounts (through people or presence) per edition. */
type Counts = { speakers: Map<string, number>; accounts: Map<string, number>; customers: Map<string, number>; openDeals: Map<string, number>; mqls: Map<string, number> };

async function countsFor(supabase: Supabase, ids: string[]): Promise<Counts> {
  const speakers = new Map<string, number>();
  const accounts = new Map<string, number>();
  const customers = new Map<string, number>();
  const openDeals = new Map<string, number>();
  const mqls = new Map<string, number>();
  if (ids.length === 0) return { speakers, accounts, customers, openDeals, mqls };
  const apps: Array<{ edition_id: string; person_id: string }> = [];
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    apps.push(
      ...(await readAll(
        (f, t) => supabase.from("event_appearance").select("edition_id, person_id").in("edition_id", chunk).in("role", ["speaker", "panellist"]).neq("review_status", "undone").order("id").range(f, t),
        z.object({ edition_id: z.uuid(), person_id: z.uuid() }),
        "speakers",
      )),
    );
  }
  const people = new Map<string, Set<string>>();
  for (const a of apps) people.set(a.edition_id, (people.get(a.edition_id) ?? new Set()).add(a.person_id));
  for (const [id, set] of people) speakers.set(id, set.size);
  const at = await accountsAt(supabase, ids);
  const distinct = (out: Map<string, number>, keep: (a: AccountAt) => boolean) => {
    const sets = new Map<string, Set<string>>();
    for (const a of at) if (keep(a)) sets.set(a.edition_id, (sets.get(a.edition_id) ?? new Set()).add(a.account_id));
    for (const [id, set] of sets) out.set(id, set.size);
  };
  distinct(accounts, () => true);
  distinct(customers, (a) => a.is_customer);
  distinct(openDeals, (a) => a.has_open_deal);
  distinct(mqls, (a) => a.has_open_lead);
  return { speakers, accounts, customers, openDeals, mqls };
}

async function toCards(supabase: Supabase, base: Base, editions: V7Edition[], f: EventsFilters): Promise<EventCard[]> {
  const ids = editions.map((e) => e.id);
  const [partners, counts] = await Promise.all([getPartnersByEdition(ids), countsFor(supabase, ids)]);
  return editions
    .filter((e) => !f.withPartners || (partners.get(e.id)?.length ?? 0) > 0)
    .map((e) => {
      // `matches` dropped editions without a series, so this is always found.
      const s = base.series.get(e.seriesId) as V7Series;
      return {
        ...e,
        title: editionTitle(s.name, e.label, s.nameOriginal),
        seriesName: s.name,
        segments: s.segments,
        cadence: s.cadence,
        ordinal: base.ordinals.get(e.id) ?? 1,
        decision: base.decisions.get(e.id) ?? "undecided",
        speakers: counts.speakers.get(e.id) ?? 0,
        accounts: counts.accounts.get(e.id) ?? 0,
        customers: counts.customers.get(e.id) ?? 0,
        openDeals: counts.openDeals.get(e.id) ?? 0,
        mqls: counts.mqls.get(e.id) ?? 0,
        partners: partners.get(e.id) ?? [],
      };
    });
}

/* ---------------- List ---------------- */

export async function getEventsListV8(f: EventsFilters, opts: { undated: boolean; limit: number }): Promise<{ cards: EventCard[]; total: number; undatedCount: number }> {
  await requireUser();
  const supabase = await createClient();
  const base = await loadBase(supabase);
  const now = today();
  const upcoming = base.editions.filter((e) => isUpcomingEdition(e, now) && matches(base, e, f)).sort(bySoonest);
  const dated = upcoming.filter((e) => e.startDate);
  const undated = upcoming.filter((e) => !e.startDate);
  const pick = opts.undated ? undated : dated;
  // The partner filter needs partners first, so read a wider window when it is on.
  const window = f.withPartners ? pick : pick.slice(0, opts.limit);
  const cards = await toCards(supabase, base, window, f);
  return { cards: cards.slice(0, opts.limit), total: f.withPartners ? cards.length : pick.length, undatedCount: opts.undated ? 0 : undated.length };
}

/* ---------------- Calendar ---------------- */

export type CalendarBar = { id: string; title: string; segments: EventSegment[]; start: string; end: string; partners: string[] };
export type CalendarData = {
  year: number;
  month: number; // 1–12
  monthCounts: number[]; // 12, dated editions starting in each month of the year
  weeks: ReturnType<typeof monthGridWeeks>;
  bars: CalendarBar[];
};

export async function getEventsCalendar(f: EventsFilters, year: number, month: number): Promise<CalendarData> {
  await requireUser();
  const supabase = await createClient();
  const base = await loadBase(supabase);
  const inYear = base.editions.filter((e) => e.startDate && e.startDate.slice(0, 4) === String(year) && matches(base, e, f));
  const weeks = monthGridWeeks(year, month);
  const first = weeks[0]?.[0] ?? `${year}-${String(month).padStart(2, "0")}-01`;
  const last = weeks[weeks.length - 1]?.[6] ?? first;
  const shown = base.editions.filter((e) => e.startDate && overlapsMonth(e.startDate, e.endDate, first, last) && matches(base, e, f));
  const partners = await getPartnersByEdition([...new Set([...inYear, ...shown].map((e) => e.id))]);
  const keep = (e: V7Edition) => !f.withPartners || (partners.get(e.id)?.length ?? 0) > 0;
  const monthCounts = Array.from({ length: 12 }, () => 0);
  for (const e of inYear.filter(keep)) {
    const i = Number(e.startDate?.slice(5, 7)) - 1;
    monthCounts[i] = (monthCounts[i] ?? 0) + 1;
  }
  const bars = shown
    .filter(keep)
    .sort(bySoonest)
    .map((e) => {
      const s = base.series.get(e.seriesId) as V7Series;
      const start = e.startDate as string;
      return { id: e.id, title: editionTitle(s.name, e.label, s.nameOriginal), segments: s.segments, start, end: e.endDate ?? start, partners: (partners.get(e.id) ?? []).map((p) => p.name) };
    });
  return { year, month, monthCounts, weeks, bars };
}

/* ---------------- Series ---------------- */

const reachSchema = z.object({
  series_id: z.uuid(),
  editions: z.number(),
  next_start: z.string().nullable(),
  next_year: z.number().nullable(),
  latest_start: z.string().nullable(),
  latest_year: z.number().nullable(),
  people: z.number(),
  accounts: z.number(),
  partners: z.number(),
});
export type SeriesRowV8 = V7Series & { editions: number; next: { start: string | null; year: number | null }; latest: { start: string | null; year: number | null }; people: number; accounts: number; partners: number };

export async function getSeriesListV8(f: EventsFilters): Promise<SeriesRowV8[]> {
  await requireUser();
  const supabase = await createClient();
  const [base, reach] = await Promise.all([
    loadBase(supabase),
    readAll((a, b) => supabase.from("v_event_reach").select("series_id, editions, next_start, next_year, latest_start, latest_year, people, accounts, partners").order("series_id").range(a, b), reachSchema, "event reach"),
  ]);
  const bySeries = new Map<string, V7Edition[]>();
  for (const e of base.editions) bySeries.set(e.seriesId, [...(bySeries.get(e.seriesId) ?? []), e]);
  const rows: SeriesRowV8[] = [];
  for (const r of reach) {
    const s = base.series.get(r.series_id);
    if (!s) continue;
    if (f.segment && !s.segments.includes(f.segment)) continue;
    if (f.scope && s.usualCountry !== f.scope && !(bySeries.get(s.id) ?? []).some((e) => e.countryCode === f.scope)) continue;
    if (f.withPartners && r.partners === 0) continue;
    if (f.q && !norm(`${s.name} ${s.nameOriginal ?? ""} ${s.usualCity ?? ""}`).includes(norm(f.q))) continue;
    rows.push({ ...s, editions: r.editions, next: { start: r.next_start, year: r.next_year }, latest: { start: r.latest_start, year: r.latest_year }, people: r.people, accounts: r.accounts, partners: r.partners });
  }
  rows.sort((a, b) => b.editions - a.editions || b.people - a.people || a.name.localeCompare(b.name));
  return rows;
}

/* ---------------- Edition page ---------------- */

export type EditionAccountRow = {
  accountId: string;
  name: string;
  roles: string[];
  people: number;
  tier: number | null;
  isCustomer: boolean;
  hasOpenDeal: boolean;
  isMql: boolean;
  hasChampion: boolean;
  /** S-local-63: known here only from rows pending review. */
  pending: boolean;
};
export type SeriesEditionV8 = { id: string; label: string; dateText: string | null; speakers: number; accounts: number; decision: ParticipationDecision; current: boolean };

/** Our accounts at an edition (people's current jobs and presence), and every edition of its series with counts. */
export async function getEditionExtras(editionId: string, seriesId: string): Promise<{ accounts: EditionAccountRow[]; editions: SeriesEditionV8[] }> {
  await requireUser();
  const supabase = await createClient();
  const eds = check(await supabase.from("event_edition").select(EDITION_COLUMNS).eq("series_id", seriesId).limit(200), "editions");
  const editions = z.array(editionSchema).parse(eds.data ?? []).map(toEdition).sort(bySoonest).reverse();
  const ids = editions.map((e) => e.id);
  const [at, counts, part] = await Promise.all([
    accountsAt(supabase, ids),
    countsFor(supabase, ids),
    supabase.from("event_participation").select("edition_id, decision").in("edition_id", ids),
  ]);
  check(part, "Attending");
  const decisions = new Map(z.array(z.object({ edition_id: z.uuid(), decision: z.enum(PARTICIPATION_DECISIONS) })).parse(part.data ?? []).map((p) => [p.edition_id, p.decision]));
  const accounts = new Map<string, EditionAccountRow & { peopleSet: Set<string> }>();
  for (const a of at.filter((x) => x.edition_id === editionId)) {
    const row = accounts.get(a.account_id) ?? {
      accountId: a.account_id,
      name: a.account_name,
      roles: [],
      people: 0,
      tier: a.tier,
      isCustomer: false,
      hasOpenDeal: false,
      isMql: false,
      hasChampion: false,
      pending: true,
      peopleSet: new Set<string>(),
    };
    if (a.role && !row.roles.includes(a.role)) row.roles.push(a.role);
    if (a.person_id) row.peopleSet.add(a.person_id);
    row.isCustomer ||= a.is_customer;
    row.hasOpenDeal ||= a.has_open_deal;
    row.isMql ||= a.has_open_lead;
    row.hasChampion ||= a.is_champion;
    row.pending &&= a.pending;
    accounts.set(a.account_id, row);
  }
  return {
    accounts: [...accounts.values()]
      .map(({ peopleSet, ...r }) => ({ ...r, people: peopleSet.size }))
      .sort((a, b) => accountRank(a) - accountRank(b) || b.people - a.people || a.name.localeCompare(b.name)),
    editions: editions.map((e) => ({
      id: e.id,
      label: e.label,
      dateText: e.dateText,
      speakers: counts.speakers.get(e.id) ?? 0,
      accounts: counts.accounts.get(e.id) ?? 0,
      decision: decisions.get(e.id) ?? "undecided",
      current: e.id === editionId,
    })),
  };
}
