/**
 * How organisations at an event are grouped on the main page and the event page (the user's designs, 17 Dec 2026).
 * Display rules live here, not in the data (Kanchi, 16 Dec 2026: "the data is just data").
 */
export type SummaryRow = { event: string; org: string; name: string; type: string | null; dji: boolean; kp: boolean; in27: boolean; past: boolean };

export type Group = "account" | "tech" | "partner" | "drone";
const GROUP_OF: Record<string, Group> = {
  "Police & public safety": "account",
  Government: "account",
  "Enterprise security": "account",
  "Security company": "account",
  Lead: "account",
  "Security tech": "tech",
  "Security industry tech partner": "tech",
  "Regional partner": "partner",
  Integrator: "partner",
  "DJI and dealers": "drone",
  "Drone competitor": "drone",
  "Drone industry tech": "drone",
  "Drone industry tech partner": "drone",
  "Counter-drone": "drone",
};
export const groupOf = (type: string | null | undefined): Group | null => (type ? (GROUP_OF[type] ?? null) : null);
export const ACCOUNT_TYPES = Object.keys(GROUP_OF).filter((t) => GROUP_OF[t] === "account");

/** Kanchi's order for the drone column (16 Dec 2026): these names first, then the rest. */
/**
 * Security tech on the event page (owner, 17 Dec 2026): known partners first, then these names in this order, then
 * the rest by name. Matched on the start of the name ("Hanwha Vision MEA FZE" is Hanwha Vision).
 */
export const TECH_FIRST = ["motorola", "axon", "axis", "advancis", "brivo", "hanwha vision"];
export function techOrder(a: { name: string; kp: boolean }, b: { name: string; kp: boolean }): number {
  const rank = (n: string) => {
    const i = TECH_FIRST.findIndex((p) => n.toLowerCase().startsWith(p));
    return i < 0 ? TECH_FIRST.length : i;
  };
  return Number(b.kp) - Number(a.kp) || rank(a.name) - rank(b.name) || a.name.localeCompare(b.name, "en", { sensitivity: "base" });
}
const DRONE_FIRST = ["dji", "skydio", "flock", "brinc", "hextronics"];
const droneRank = (name: string): number => {
  const i = DRONE_FIRST.findIndex((p) => name.toLowerCase().startsWith(p));
  return i < 0 ? DRONE_FIRST.length : i;
};

/** Drone industry on the event page (owner, 17 Dec 2026): known partners first, then DJI, Skydio, Flock, Brinc, Hextronics, then by name. */
export function droneOrder(a: { name: string; kp: boolean }, b: { name: string; kp: boolean }): number {
  return Number(b.kp) - Number(a.kp) || droneRank(a.name) - droneRank(b.name) || a.name.localeCompare(b.name, "en", { sensitivity: "base" });
}

/** green = verified DJI dock user (accounts) or known partner; dashed = counter-drone. */
export type ChipMark = "green" | "dashed" | null;
/** hint = the words shown above a chip on hover (what its colour means, else the organisation's type). */
export type Chip = { org: string; label: string; mark: ChipMark; hint: string | null };
export type ChipColumn = { chips: Chip[]; more: number; total: number };
export type EventColumns = { accounts27: ChipColumn; tech: ChipColumn; partners: ChipColumn; drone: ChipColumn; past: ChipColumn };

const byName = (a: SummaryRow, b: SummaryRow) => a.name.localeCompare(b.name, "en", { sensitivity: "base" });
const first = (flag: (r: SummaryRow) => boolean) => (a: SummaryRow, b: SummaryRow) => Number(flag(b)) - Number(flag(a));
function sorted(rows: SummaryRow[], ...orders: Array<(a: SummaryRow, b: SummaryRow) => number>): SummaryRow[] {
  return [...rows].sort((a, b) => {
    for (const o of orders) {
      const n = o(a, b);
      if (n !== 0) return n;
    }
    return byName(a, b);
  });
}
function column(rows: SummaryRow[], mark: (r: SummaryRow) => ChipMark, max: number, hint: (r: SummaryRow) => string | null = () => null): ChipColumn {
  return {
    chips: rows.slice(0, max).map((r) => ({ org: r.org, label: r.name, mark: mark(r), hint: hint(r) ?? r.type })),
    more: Math.max(0, rows.length - max),
    total: rows.length,
  };
}

/**
 * The five chip columns of one event. Accounts in 2027 = accounts confirmed for 2027; Past editions = accounts seen
 * before and not already listed for 2027. The three industry columns hold everyone seen, 2027-confirmed names first.
 */
const dockHint = (r: SummaryRow) => (r.dji ? "Verified dock user" : null);
const partnerHint = (r: SummaryRow) => (r.kp ? "Known partner" : null);

export function buildColumns(rows: readonly SummaryRow[], max = 5): EventColumns {
  const seen = rows.filter((r) => r.in27 || r.past);
  const of = (g: Group) => seen.filter((r) => groupOf(r.type) === g);
  const accounts = of("account");
  const dock = (r: SummaryRow): ChipMark => (r.dji ? "green" : null);
  return {
    accounts27: column(sorted(accounts.filter((r) => r.in27), first((r) => r.dji)), dock, max, dockHint),
    past: column(sorted(accounts.filter((r) => !r.in27), first((r) => r.dji)), dock, max, dockHint),
    tech: column(sorted(of("tech"), first((r) => r.kp), first((r) => r.in27)), (r) => (r.kp ? "green" : null), max, partnerHint),
    partners: column(sorted(of("partner"), first((r) => r.in27)), (r) => (r.kp ? "green" : null), max, partnerHint),
    drone: column(
      sorted(of("drone"), (a, b) => droneRank(a.name) - droneRank(b.name), first((r) => r.in27)),
      (r) => (r.type === "Counter-drone" ? "dashed" : null),
      max,
      (r) => (r.type === "Drone competitor" ? "Competitor" : null),
    ),
  };
}

/** Why an industry column is empty, from the event's Exhibitor list field. */
export function emptyIndustryText(exhibitorList: string | null | undefined): { text: string; flagged: boolean } {
  if (exhibitorList === "Not researched yet") return { text: "Exhibitors not researched yet", flagged: true };
  if (exhibitorList === "No public list") return { text: "No public exhibitor list", flagged: true };
  return { text: "None found", flagged: false };
}

/**
 * The level of an event (Event › Decision), the user's rule of 17 Dec 2026: L1, L2, L3 or Skip, set apart from
 * Priority. Migration 006 moved the old words over: Secura → L1, Local partner and Tech partner → L2. No-go stays in
 * the data and reads as Skip.
 */
export const LEVELS = ["L1", "L2", "L3", "Skip"] as const;
export type Level = (typeof LEVELS)[number];
const OLD_WORDS: Record<string, Level> = { Secura: "L1", "Local partner": "L2", "Tech partner": "L2", "No-go": "Skip" };

/** Priority alone: setting Priority or Not priority never changes the level. */
export function priorityChange(priority: boolean): { priority: boolean } {
  return { priority };
}

/** The level alone: picking a level never changes Priority. */
export function decisionChange(decision: Level): { decision: Level } {
  return { decision };
}

/**
 * The level shown for an event: the saved level; with none saved, Skip for an event that is not a priority and
 * nothing picked for a priority. The old words read as their level until migration 008 (levels) is applied.
 */
export function shownLevel(priority: boolean, decision: string | null | undefined): Level | null {
  if (!decision) return priority ? null : "Skip";
  if ((LEVELS as readonly string[]).includes(decision)) return decision as Level;
  return OLD_WORDS[decision] ?? null;
}

/**
 * Search on Priority events and the Calendar (owner, 17 Dec 2026): every word must appear in the event's name, place,
 * country, dates or the name of anyone listed at it (accounts, tech, partners, drone industry, past editions).
 */
export function matchesSearch(fields: Array<string | null | undefined>, people: SummaryRow[], q: string): boolean {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const hay = [...fields, ...people.map((p) => p.name)].filter(Boolean).join(" \u0000 ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

// ───────── Security vs drone (Kanchi's Venn rule, 16 Dec 2026; the user's design "6. Views", 17 Dec 2026) ─────────

/** Names that always count on the security side, whatever their type (Kanchi's list, dashboard-rules.json). */
const SECURITY_SIDE_NAMES = ["astrid", "lugn security", "mss security", "titan protection", "belgian police", "fs systems", "solectric", "navigate", "emy"];

/**
 * Security industry = buyers (police, public safety, government, enterprise security, security companies, leads) plus
 * security and public-safety tech. Drone industry = DJI and dealers, drone competitors, drone tech and counter-drone.
 * Regional partners and integrators are on neither side.
 */
export function industrySide(row: Pick<SummaryRow, "name" | "type">): "security" | "drone" | null {
  const name = row.name.toLowerCase();
  if (SECURITY_SIDE_NAMES.some((n) => name === n || name.startsWith(`${n} `) || name.startsWith(`${n}(`))) return "security";
  const g = groupOf(row.type);
  if (g === "account" || g === "tech") return "security";
  if (g === "drone") return "drone";
  return null;
}

/** security = accounts + tech (Kanchi's Venn rule); the parts are kept so screens can show them. */
export type IndustrySplit = { security: number; accounts: number; tech: number; drone: number; circle: "security" | "both" | "drone" | null };

/** Distinct security and drone organisations at one event, and which part of the Venn the event falls in. */
export function industrySplit(rows: readonly SummaryRow[]): IndustrySplit {
  const acc = new Set<string>();
  const tech = new Set<string>();
  const dro = new Set<string>();
  for (const r of rows) {
    if (!r.in27 && !r.past) continue;
    const side = industrySide(r);
    // Kanchi's named security-side list counts with the accounts unless its type is security tech
    if (side === "security") (groupOf(r.type) === "tech" ? tech : acc).add(r.org);
    if (side === "drone") dro.add(r.org);
  }
  for (const o of acc) tech.delete(o);
  const security = acc.size + tech.size;
  const drone = dro.size;
  const circle = security && drone ? "both" : security ? "security" : drone ? "drone" : null;
  return { security, accounts: acc.size, tech: tech.size, drone, circle };
}

/** "142 accounts · 3 tech · 4 drone"; zero parts left out; "" when there is nothing. */
export function splitWords(split: Pick<IndustrySplit, "accounts" | "tech" | "drone">): string {
  const part = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : null);
  return [part(split.accounts, "account", "accounts"), part(split.tech, "tech", "tech"), part(split.drone, "drone", "drone")].filter(Boolean).join(" · ");
}

export const INDUSTRIES = ["Security", "Both", "Drone"] as const;
export type Industry = (typeof INDUSTRIES)[number];
const CIRCLE_OF: Record<Industry, "security" | "both" | "drone"> = { Security: "security", Both: "both", Drone: "drone" };
const INDUSTRY_OF: Record<"security" | "both" | "drone", Industry> = { security: "Security", both: "Both", drone: "Drone" };

/**
 * Where an event sits on the Security vs drone view. Industry set by a person wins; empty = worked out from who attends.
 * `disagrees` is true when a person's setting and the attendees point to different places.
 */
export function placeEvent(split: IndustrySplit, industry: string | null | undefined): {
  circle: "security" | "both" | "drone" | null;
  setByHand: boolean;
  disagrees: boolean;
  attendeesSay: Industry | null;
} {
  const attendeesSay = split.circle ? INDUSTRY_OF[split.circle] : null;
  const set = INDUSTRIES.find((i) => i === industry);
  if (!set) return { circle: split.circle, setByHand: false, disagrees: false, attendeesSay };
  return { circle: CIRCLE_OF[set], setByHand: true, disagrees: attendeesSay !== null && attendeesSay !== set, attendeesSay };
}

// ───────── Accounts list on the event page (user, 17 Dec 2026) ─────────

/** DJI dock users first, then other dock facts (a dock not confirmed as DJI), then the rest; by name within each. */
export function accountOrder<T extends { name: string; dji: boolean; dock?: boolean }>(a: T, b: T): number {
  const rank = (r: T) => (r.dji ? 0 : r.dock ? 1 : 2);
  return rank(a) - rank(b) || a.name.localeCompare(b.name, "en", { sensitivity: "base" });
}

/** "USD 454.6 million · 2025" under the type; nothing when the revenue is empty or not published. */
export function revenueLine(revenue: string | null | undefined, period: string | null | undefined): string | null {
  const r = (revenue ?? "").trim();
  if (!r || /^not published/i.test(r)) return null;
  const p = (period ?? "").trim();
  return p ? `${r} · ${p}` : r;
}

/** A dock or drone note that is only punctuation (e.g. a stray "'" from the Sheet) counts as no note. */
export function cleanNote(note: string | null | undefined): string | null {
  const n = (note ?? "").trim();
  return /[\p{L}\p{N}]/u.test(n) ? n : null;
}
