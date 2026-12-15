/**
 * The event page's date tile (owner, 10 Dec 2026, canvas option B): month and year on top, the days large, the
 * weekdays under them, and how many days the event runs. Dates are ISO days (YYYY-MM-DD), read in UTC.
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_MS = 86_400_000;
const mon = (d: Date) => MONTHS[d.getUTCMonth()] ?? "";
const wd = (d: Date) => WEEKDAYS[d.getUTCDay()] ?? "";

export type DateTile = { month: string; days: string; weekdays: string; length: number };

export function dateTile(start: string, end: string | null): DateTile | null {
  const a = Date.parse(`${start}T00:00:00Z`);
  const b = Date.parse(`${end && end >= start ? end : start}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  const da = new Date(a);
  const db = new Date(b);
  const length = Math.round((b - a) / DAY_MS) + 1;
  const sameMonth = da.getUTCMonth() === db.getUTCMonth() && da.getUTCFullYear() === db.getUTCFullYear();
  const month =
    sameMonth ? `${mon(da)} ${da.getUTCFullYear()}`
    : da.getUTCFullYear() === db.getUTCFullYear() ? `${mon(da)}–${mon(db)} ${db.getUTCFullYear()}`
    : `${mon(da)} ${da.getUTCFullYear()}–${mon(db)} ${db.getUTCFullYear()}`;
  const days = length === 1 ? `${da.getUTCDate()}` : `${da.getUTCDate()}–${db.getUTCDate()}`;
  const weekdays = length === 1 ? wd(da) : `${wd(da)}–${wd(db)}`;
  return { month, days, weekdays, length };
}
