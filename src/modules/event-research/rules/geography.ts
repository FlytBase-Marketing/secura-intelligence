import type { SummaryRow } from "./groups";

/**
 * Year by geography (owner's design + LOGIC.md, 17 Dec 2026): every event placed by region, country and month.
 * Built live from the events database: Event, and the attendance summary for dock users and 2027 partners.
 */
export type GeoLevel = "L1" | "L2" | "L3" | "Skip";
export type GeoEvent = {
  id: string;
  name: string;
  /** The dates as written (Event › Dates 2027). */
  dates: string | null;
  /** 1–12, or 0 when there is no start date (the No date column). */
  month: number;
  day: number;
  city: string | null;
  country: string;
  region: string;
  priority: boolean;
  level: GeoLevel | null;
  /** DJI dock users seen at the event (any edition, buyer types). */
  dockUsers: string[];
  /** Secura partners confirmed for the 2027 edition. */
  partners27: string[];
};

export const REGIONS = ["Europe", "North America", "Middle East", "Asia Pacific", "Latin America", "Africa"] as const;
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
export const LEVEL_WORDS: Record<GeoLevel, string> = {
  L1: "Secura exhibits",
  L2: "Secura on a partner's booth",
  L3: "A partner that is attending takes our material",
  Skip: "We skip it",
};

const BUYERS = new Set(["Police & public safety", "Security company", "Enterprise security", "Government"]);
const PARTNERS = new Set(["Security industry tech partner", "Drone industry tech partner", "Regional partner"]);
const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));

/** Dock users (DJI dock, a buyer type, counted attendance) and the 2027 partners of one event. */
export function geoPeople(rows: readonly SummaryRow[]): { dockUsers: string[]; partners27: string[] } {
  return {
    dockUsers: uniq(rows.filter((r) => r.dji && BUYERS.has(r.type ?? "") && (r.in27 || r.past)).map((r) => r.name)),
    partners27: uniq(rows.filter((r) => PARTNERS.has(r.type ?? "") && r.in27).map((r) => r.name)),
  };
}

/** Month and day from an ISO start date; 0 / 0 when there is none. */
export function monthDay(start: string | null | undefined): { month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(start ?? "");
  return m ? { month: Number(m[2]), day: Number(m[3]) } : { month: 0, day: 0 };
}

/** The city: the part of Place before the country ("Stockholm, Sweden" → "Stockholm"). */
export function cityOfPlace(place: string | null | undefined): string | null {
  const first = (place ?? "").split(",")[0]?.trim();
  return first ? first : null;
}

export type GeoCountry = { country: string; dockUsers: string[]; localPartners: string[]; cells: GeoEvent[][]; events: number };
export type GeoRegion = { region: string; events: number; countries: GeoCountry[] };

/**
 * The grid: regions in the fixed order (others last), countries by distinct dock users then events, 13 cells per
 * country (Jan–Dec, then No date) sorted by day. Only countries with an event left after the filters.
 * Dock users: an event stays when it has any of the picked ones (OR); Priority only: AND with that.
 */
export function buildGeography(
  events: readonly GeoEvent[],
  opts: { priorityOnly: boolean; dockUsers: readonly string[]; localPartners: Readonly<Record<string, readonly string[]>> },
): GeoRegion[] {
  const picked = new Set(opts.dockUsers);
  const kept = events.filter((e) => (!opts.priorityOnly || e.priority) && (picked.size === 0 || e.dockUsers.some((n) => picked.has(n))));
  const byRegion = new Map<string, Map<string, GeoEvent[]>>();
  for (const e of kept) {
    const countries = byRegion.get(e.region) ?? new Map<string, GeoEvent[]>();
    countries.set(e.country, [...(countries.get(e.country) ?? []), e]);
    byRegion.set(e.region, countries);
  }
  const order = (r: string) => {
    const i = (REGIONS as readonly string[]).indexOf(r);
    return i < 0 ? REGIONS.length : i;
  };
  return [...byRegion.entries()]
    .sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b))
    .map(([region, countries]) => {
      const list: GeoCountry[] = [...countries.entries()]
        .map(([country, evs]) => ({
          country,
          dockUsers: uniq(evs.flatMap((e) => e.dockUsers)),
          localPartners: [...(opts.localPartners[country] ?? [])],
          cells: Array.from({ length: 13 }, (_, i) => evs.filter((e) => (i === 12 ? e.month === 0 : e.month === i + 1)).sort((a, b) => a.day - b.day || a.name.localeCompare(b.name))),
          events: evs.length,
        }))
        .sort((a, b) => b.dockUsers.length - a.dockUsers.length || b.events - a.events || a.country.localeCompare(b.country));
      return { region, events: list.reduce((n, c) => n + c.events, 0), countries: list };
    });
}

/** The tag on a card: its level (L1–L3), TBD for a priority with no level, Skip for a priority set to Skip. */
export function levelTag(priority: boolean, level: GeoLevel | null): string | null {
  // Only a level that is set shows; no "TBD" placeholder (owner, 17 Dec 2026).
  if (level && level !== "Skip") return level;
  if (priority && level === "Skip") return "Skip";
  return null;
}

/** The look of a card: a priority, a non-priority we still go to (L1–L3), or a skip. */
export function cardLook(priority: boolean, level: GeoLevel | null): "priority" | "partner" | "skip" {
  if (priority) return "priority";
  return level && level !== "Skip" ? "partner" : "skip";
}

/** Skips go to the bottom of a list (Venn diagram columns, owner, 17 Dec 2026); the rest keep their order. */
export function skipsLast(a: { priority: boolean; level: GeoLevel | null }, b: { priority: boolean; level: GeoLevel | null }): number {
  return Number(cardLook(a.priority, a.level) === "skip") - Number(cardLook(b.priority, b.level) === "skip");
}

/**
 * Pill rule (LOGIC.md §6): show the pills that fit in `lines` rows of `width` px, then "+N". Widths are estimated
 * from the text: chars × font × 0.52 + 2 × padding + 2, with a 4px gap.
 */
export function fitPills(items: readonly string[], width: number, font: number, padX: number, lines = 3): { shown: number; more: number } {
  const w = (t: string) => Math.min(t.length * font * 0.52 + 2 * padX + 2, width);
  const rows = (list: readonly string[]) => {
    let r = 1;
    let x = 0;
    for (const t of list) {
      const wi = w(t);
      if (x > 0 && x + 4 + wi > width) {
        r++;
        x = 0;
      }
      x += (x ? 4 : 0) + wi;
    }
    return r;
  };
  if (rows(items) <= lines) return { shown: items.length, more: 0 };
  let k = items.length - 1;
  while (k > 0 && rows([...items.slice(0, k), `+${items.length - k}`]) > lines) k--;
  return { shown: k, more: items.length - k };
}
