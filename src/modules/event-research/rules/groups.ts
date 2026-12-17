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
const DRONE_FIRST = ["dji", "skydio", "flock", "brinc", "hextronics"];
const droneRank = (name: string): number => {
  const i = DRONE_FIRST.findIndex((p) => name.toLowerCase().startsWith(p));
  return i < 0 ? DRONE_FIRST.length : i;
};

/** green = verified DJI dock user (accounts) or known partner; dashed = counter-drone. */
export type ChipMark = "green" | "dashed" | null;
export type Chip = { org: string; label: string; mark: ChipMark };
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
function column(rows: SummaryRow[], mark: (r: SummaryRow) => ChipMark, max: number): ChipColumn {
  return { chips: rows.slice(0, max).map((r) => ({ org: r.org, label: r.name, mark: mark(r) })), more: Math.max(0, rows.length - max), total: rows.length };
}

/**
 * The five chip columns of one event. Accounts in 2027 = accounts confirmed for 2027; Past editions = accounts seen
 * before and not already listed for 2027. The three industry columns hold everyone seen, 2027-confirmed names first.
 */
export function buildColumns(rows: readonly SummaryRow[], max = 5): EventColumns {
  const seen = rows.filter((r) => r.in27 || r.past);
  const of = (g: Group) => seen.filter((r) => groupOf(r.type) === g);
  const accounts = of("account");
  const dock = (r: SummaryRow): ChipMark => (r.dji ? "green" : null);
  return {
    accounts27: column(sorted(accounts.filter((r) => r.in27), first((r) => r.dji)), dock, max),
    past: column(sorted(accounts.filter((r) => !r.in27), first((r) => r.dji)), dock, max),
    tech: column(sorted(of("tech"), first((r) => r.kp), first((r) => r.in27)), (r) => (r.kp ? "green" : null), max),
    partners: column(sorted(of("partner"), first((r) => r.in27)), (r) => (r.kp ? "green" : null), max),
    drone: column(
      sorted(of("drone"), (a, b) => droneRank(a.name) - droneRank(b.name), first((r) => r.in27)),
      (r) => (r.type === "Counter-drone" ? "dashed" : null),
      max,
    ),
  };
}

/** Why an industry column is empty, from the event's Exhibitor list field. */
export function emptyIndustryText(exhibitorList: string | null | undefined): { text: string; flagged: boolean } {
  if (exhibitorList === "Not researched yet") return { text: "Exhibitors not researched yet", flagged: true };
  if (exhibitorList === "No public list") return { text: "No public exhibitor list", flagged: true };
  return { text: "None found", flagged: false };
}

/** The words of "How we go" (Event › Decision). No-go is kept in the data and reads as Skip on the main page. */
export const DECISIONS = ["Secura", "Local partner", "Tech partner", "Skip", "No-go"] as const;
export const HOW_WE_GO = ["Secura", "Local partner", "Tech partner"] as const;
export const NOT_DECIDED = "Not decided";

/**
 * What to save when someone sets Priority or Not priority (the user's rule, 17 Dec 2026): Not priority is a Skip;
 * back to Priority clears a Skip or No-go so "How we go" is open again. Any other decision is kept.
 */
export function priorityChange(priority: boolean, currentDecision: string | null | undefined): { priority: boolean; decision?: string | null } {
  if (!priority) return { priority: false, decision: "Skip" };
  return currentDecision === "Skip" || currentDecision === "No-go" ? { priority: true, decision: null } : { priority: true };
}

/**
 * What to save when someone picks a decision: a way of going makes the event a priority, Skip or No-go makes it
 * not a priority, and "Not decided" (null) leaves Priority as it is.
 */
export function decisionChange(decision: string | null): { decision: string | null; priority?: boolean } {
  if (decision === null) return { decision: null };
  return { decision, priority: decision !== "Skip" && decision !== "No-go" };
}

/** The decision shown for an event: a not-priority event with no decision is a Skip; No-go reads as Skip on the main page. */
export function shownDecision(priority: boolean, decision: string | null | undefined, mainPage: boolean): string {
  if (!decision) return priority ? NOT_DECIDED : "Skip";
  return mainPage && decision === "No-go" ? "Skip" : decision;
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

export type IndustrySplit = { security: number; drone: number; circle: "security" | "both" | "drone" | null };

/** Distinct security and drone organisations at one event, and which part of the Venn the event falls in. */
export function industrySplit(rows: readonly SummaryRow[]): IndustrySplit {
  const sec = new Set<string>();
  const dro = new Set<string>();
  for (const r of rows) {
    if (!r.in27 && !r.past) continue;
    const side = industrySide(r);
    if (side === "security") sec.add(r.org);
    if (side === "drone") dro.add(r.org);
  }
  const security = sec.size;
  const drone = dro.size;
  const circle = security && drone ? "both" : security ? "security" : drone ? "drone" : null;
  return { security, drone, circle };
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
