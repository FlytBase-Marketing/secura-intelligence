import { stageOf, type StageInput } from "./stage";

// The month calendar (S-local-124). Owner, 15 Dec 2026: a post shows on the calendar only once its
// creative is made, on its post date, sorted by time (no time last). Weeks start on Monday.

export type CalendarPost = StageInput & { id: string; postDate: string | null; postTime: string | null; title: string };

export type CalendarDay<T> = { iso: string; day: number; inMonth: boolean; isToday: boolean; isWeekend: boolean; posts: T[] };

/** "2026-12" → { year, month (1–12) }; anything else → the month of `today`. */
export function parseMonth(value: string | null | undefined, today: string): { year: number; month: number } {
  const m = /^(\d{4})-(\d{2})$/.exec(value ?? "");
  const mm = m ? Number(m[2]) : NaN;
  if (m && mm >= 1 && mm <= 12) return { year: Number(m[1]), month: mm };
  return { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) };
}

export function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function shiftMonth(year: number, month: number, by: number): { year: number; month: number } {
  const i = year * 12 + (month - 1) + by;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function onCalendar(p: StageInput & { postDate: string | null }): boolean {
  return p.postDate !== null && stageOf(p) !== "idea";
}

export function byTime(a: { postTime: string | null; title: string }, b: { postTime: string | null; title: string }): number {
  if (a.postTime !== b.postTime) {
    if (a.postTime === null) return 1;
    if (b.postTime === null) return -1;
    return a.postTime < b.postTime ? -1 : 1;
  }
  return a.title.localeCompare(b.title);
}

/** Whole weeks (Monday–Sunday) covering the month, each day with its posts sorted by time. */
export function monthGrid<T extends CalendarPost>(year: number, month: number, today: string, posts: readonly T[]): CalendarDay<T>[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7; // days before the 1st, Monday first
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Math.ceil((lead + daysInMonth) / 7) * 7;
  const byDay = new Map<string, T[]>();
  for (const p of posts) {
    if (!onCalendar(p) || !p.postDate) continue;
    const list = byDay.get(p.postDate) ?? [];
    list.push(p);
    byDay.set(p.postDate, list);
  }
  const out: CalendarDay<T>[] = [];
  for (let n = 0; n < cells; n++) {
    const d = new Date(Date.UTC(year, month - 1, 1 - lead + n));
    const key = iso(d);
    const dow = d.getUTCDay();
    out.push({
      iso: key,
      day: d.getUTCDate(),
      inMonth: d.getUTCMonth() === month - 1,
      isToday: key === today,
      isWeekend: dow === 0 || dow === 6,
      posts: [...(byDay.get(key) ?? [])].sort(byTime),
    });
  }
  return out;
}
