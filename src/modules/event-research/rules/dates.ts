/** Dates for the main page: "In N days", the order and the calendar months. Days are plain calendar dates (yyyy-mm-dd). */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Today as yyyy-mm-dd in India, where the team works (same choice as the Social Calendar). */
export function todayIso(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

const dayNumber = (iso: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000 : null;
};

/** Whole days from today to the start date; null when either is not a date. */
export function daysUntil(startIso: string | null | undefined, today: string): number | null {
  const a = startIso ? dayNumber(startIso) : null;
  const b = dayNumber(today);
  return a === null || b === null ? null : a - b;
}

export function daysLabel(days: number | null): string | null {
  if (days === null) return null;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

/** "2027-10" and "October 2027" for a start date; null when there is none. */
export function monthOf(startIso: string | null | undefined): { key: string; label: string } | null {
  const m = /^(\d{4})-(\d{2})/.exec(startIso ?? "");
  if (!m) return null;
  const name = MONTHS[Number(m[2]) - 1];
  return name ? { key: `${m[1]}-${m[2]}`, label: `${name} ${m[1]}` } : null;
}

/** "Birmingham, UK" → the city part; the whole text when there is no comma. */
export function cityOf(place: string | null | undefined): string {
  return (place ?? "").split(", ")[0]?.trim() ?? "";
}
