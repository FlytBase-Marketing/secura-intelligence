import { isAttending, type AttendanceValue } from "./attendance";
import type { EventPriority } from "./priority";
import type { EventSegment } from "./vocab";

/**
 * Events › Overview (owner, 10 Dec 2026, canvas "Events page UI"): the calendar (Year / Month / Week, All events or
 * My events, country filter), Confirm attendance (always the next best target events) and the All events list (filters).
 * Pure and client-safe: the Overview's client parts use these on plain rows the server built.
 */

export type OverviewPartner = { id: string; name: string; isPriority: boolean };

/** One edition as the Overview's client parts see it (plain, serialisable). `start` is "" for an edition with only a year. */
export type OverviewEvent = {
  id: string;
  seriesId: string;
  title: string;
  start: string;
  end: string;
  year: number | null;
  city: string | null;
  countryCode: string | null;
  countryName: string;
  priority: EventPriority;
  attendance: AttendanceValue;
  partners: OverviewPartner[];
  accounts: number;
  targetAccounts: number;
  segments: EventSegment[];
};

/* ---------- Confirm attendance ---------- */

export const CONFIRM_CARDS = 4;

/**
 * The target events still waiting for Yes or No, best first (owner, 10 Dec 2026): most partners attending, then most
 * accounts attending, then the nearest date ("the one in Jan would beat the one in Feb"). Answering one takes it out of
 * the queue, so the next one fills in and the row never empties while any target event has no answer.
 */
export function confirmQueue<T extends Pick<OverviewEvent, "start" | "end" | "title" | "priority" | "attendance" | "partners" | "accounts">>(
  rows: readonly T[],
  today: string,
): T[] {
  return rows
    .filter((r) => r.priority === "high" && r.attendance === "none" && r.start !== "" && (r.end || r.start) >= today)
    .sort((a, b) => b.partners.length - a.partners.length || b.accounts - a.accounts || a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}

/* ---------- All events filters ---------- */

export const LIST_PRIORITIES = ["all", "high", "medium", "low", "undated"] as const;
export type ListPriority = (typeof LIST_PRIORITIES)[number];
export const LIST_ATTENDANCE = ["all", "going", "not_going", "none"] as const;
export type ListAttendance = (typeof LIST_ATTENDANCE)[number];
/** The partner filter's "No partner" choice (partner ids are uuids, so this never clashes). */
export const NO_PARTNER = "none";

export type ListFilters = { priority: ListPriority; attendance: ListAttendance; partners: string[]; countries: string[] };
export const NO_LIST_FILTERS: ListFilters = { priority: "all", attendance: "all", partners: [], countries: [] };
type FilterKey = keyof ListFilters;

/** Priority as the list filters it: an edition with only a year is "No date yet", whatever its priority. */
export const listPriority = (e: Pick<OverviewEvent, "start" | "priority">): Exclude<ListPriority, "all"> => (e.start ? e.priority : "undated");

/** Going covers Going and the levels L1, L2, L3. */
export const listAttendance = (v: AttendanceValue): Exclude<ListAttendance, "all"> => (isAttending(v) ? "going" : v === "not_going" ? "not_going" : "none");

/** True when the event passes every filter except `skip` (used to count each filter's choices against the others). */
export function matchesList(e: OverviewEvent, f: ListFilters, skip?: FilterKey): boolean {
  if (skip !== "priority" && f.priority !== "all" && listPriority(e) !== f.priority) return false;
  if (skip !== "attendance" && f.attendance !== "all" && listAttendance(e.attendance) !== f.attendance) return false;
  if (skip !== "partners" && f.partners.length) {
    const hit = e.partners.some((p) => f.partners.includes(p.id)) || (f.partners.includes(NO_PARTNER) && e.partners.length === 0);
    if (!hit) return false;
  }
  if (skip !== "countries" && f.countries.length && !f.countries.includes(e.countryCode ?? "")) return false;
  return true;
}

export const anyListFilter = (f: ListFilters): boolean => f.priority !== "all" || f.attendance !== "all" || f.partners.length > 0 || f.countries.length > 0;

/** List order: dated events soonest first, then editions with only a year (by year), then by name. */
export function listOrder(a: OverviewEvent, b: OverviewEvent): number {
  if (!!a.start !== !!b.start) return a.start ? -1 : 1;
  return a.start.localeCompare(b.start) || (a.year ?? 0) - (b.year ?? 0) || a.title.localeCompare(b.title);
}

/* ---------- calendar ---------- */

export const CALENDAR_VIEWS = ["year", "month", "week"] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

const DAY = 86_400_000;
const toTime = (d: string) => Date.parse(`${d}T00:00:00Z`);
const toIso = (t: number) => new Date(t).toISOString().slice(0, 10);

export const addDays = (day: string, n: number): string => toIso(toTime(day) + n * DAY);

/** The Monday of the week holding `day`. */
export function weekStart(day: string): string {
  const dow = (new Date(toTime(day)).getUTCDay() + 6) % 7; // Monday = 0
  return addDays(day, -dow);
}

/** The 7 days from a Monday. */
export const weekDays = (monday: string): string[] => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

/** The 12 months from today's month: [year, month] pairs. */
export function yearMonths(today: string): Array<[number, number]> {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  return Array.from({ length: 12 }, (_, i) => {
    const idx = y * 12 + (m - 1) + i;
    return [Math.floor(idx / 12), (idx % 12) + 1] as [number, number];
  });
}

export const monthKey = (year: number, month: number): string => `${year}-${String(month).padStart(2, "0")}`;

/** Dated events that touch the day. */
export const onDay = <T extends Pick<OverviewEvent, "start" | "end">>(rows: readonly T[], day: string): T[] => rows.filter((r) => r.start !== "" && r.start <= day && (r.end || r.start) >= day);

/** Dated events that start in the month ("YYYY-MM"). */
export const startingIn = <T extends Pick<OverviewEvent, "start">>(rows: readonly T[], key: string): T[] => rows.filter((r) => r.start.slice(0, 7) === key);

/** Dated events that touch the week starting on `monday`. */
export const inWeek = <T extends Pick<OverviewEvent, "start" | "end">>(rows: readonly T[], monday: string): T[] => {
  const sunday = addDays(monday, 6);
  return rows.filter((r) => r.start !== "" && r.start <= sunday && (r.end || r.start) >= monday);
};

/**
 * Month calendar (owner, 10 Dec 2026: "one event that is across multiple days should be a band, not a pill in the days").
 * Lays the events of one week (Monday … Sunday) out as bands: each event takes one lane from its first to its last day in
 * the week; earlier and longer events get the upper lanes. Events past `maxLanes` are counted per day as "+N more".
 */
export type WeekBand<T> = { e: T; from: number; to: number; lane: number; startsBefore: boolean; endsAfter: boolean };
export function weekBands<T extends Pick<OverviewEvent, "start" | "end">>(rows: readonly T[], week: readonly string[], maxLanes: number): { bands: WeekBand<T>[]; hidden: number[] } {
  const first = week[0] ?? "";
  const last = week[week.length - 1] ?? "";
  const items = rows
    .filter((r) => r.start !== "" && r.start <= last && (r.end || r.start) >= first)
    .map((e) => {
      const end = e.end || e.start;
      const from = e.start < first ? 0 : week.indexOf(e.start);
      const to = end > last ? week.length - 1 : week.indexOf(end);
      return { e, from, to, startsBefore: e.start < first, endsAfter: end > last };
    })
    .sort((a, b) => a.from - b.from || b.to - b.from - (a.to - a.from));
  const lanes: number[] = []; // last day taken in each lane
  const bands: WeekBand<T>[] = [];
  const hidden = week.map(() => 0);
  for (const it of items) {
    let lane = lanes.findIndex((lastDay) => lastDay < it.from);
    if (lane === -1) lane = lanes.length;
    lanes[lane] = it.to;
    if (lane < maxLanes) bands.push({ ...it, lane });
    else for (let d = it.from; d <= it.to; d++) hidden[d] = (hidden[d] ?? 0) + 1;
  }
  return { bands, hidden };
}
