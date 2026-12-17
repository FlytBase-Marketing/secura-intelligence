import { describe, expect, it } from "vitest";
import type { SummaryRow } from "./groups";
import { buildGeography, cardLook, cityOfPlace, fitPills, geoPeople, levelTag, monthDay, skipsLast, type GeoEvent } from "./geography";

const s = (name: string, type: string, o: Partial<SummaryRow> = {}): SummaryRow => ({ event: "e", org: name, name, type, dji: false, kp: false, in27: false, past: false, ...o });
const ev = (o: Partial<GeoEvent>): GeoEvent => ({
  id: o.name ?? "x", name: "x", dates: null, month: 0, day: 0, city: null, country: "Sweden", region: "Europe", priority: false, level: null, dockUsers: [], partners27: [], ...o,
});

describe("geoPeople", () => {
  it("dock users: DJI dock, buyer types, counted attendance only", () => {
    const p = geoPeople([
      s("Dubai Police", "Police & public safety", { dji: true, past: true }),
      s("Noted Police", "Police & public safety", { dji: true }),
      s("DJI dealer", "DJI and dealers", { dji: true, past: true }),
      s("Other PD", "Police & public safety", { past: true }),
    ]);
    expect(p.dockUsers).toEqual(["Dubai Police"]);
  });
  it("2027 partners: partner types confirmed for 2027", () => {
    const p = geoPeople([s("Genetec", "Security industry tech partner", { in27: true }), s("Old", "Regional partner", { past: true }), s("Axis", "Security tech", { in27: true })]);
    expect(p.partners27).toEqual(["Genetec"]);
  });
});

describe("dates and places", () => {
  it("month and day, or 0 for no date", () => {
    expect(monthDay("2027-10-26")).toEqual({ month: 10, day: 26 });
    expect(monthDay(null)).toEqual({ month: 0, day: 0 });
  });
  it("city is the part before the country", () => {
    expect(cityOfPlace("Stockholm, Sweden")).toBe("Stockholm");
    expect(cityOfPlace("")).toBeNull();
  });
});

describe("buildGeography", () => {
  const events = [
    ev({ name: "A", region: "North America", country: "United States", month: 3, day: 9 }),
    ev({ name: "B", region: "Europe", country: "Sweden", month: 1, day: 27, priority: true, dockUsers: ["Statnett"] }),
    ev({ name: "C", region: "Europe", country: "Germany", month: 1, day: 19 }),
    ev({ name: "D", region: "Europe", country: "Germany", month: 1, day: 7 }),
    ev({ name: "E", region: "Mars", country: "Olympus", month: 0 }),
  ];
  const lp = { Sweden: ["Titan"] };
  it("regions in order, others last; countries by dock users then events; cells by day; No date last", () => {
    const g = buildGeography(events, { priorityOnly: false, dockUsers: [], localPartners: lp });
    expect(g.map((r) => r.region)).toEqual(["Europe", "North America", "Mars"]);
    expect(g[0]?.countries.map((c) => c.country)).toEqual(["Sweden", "Germany"]);
    expect(g[0]?.countries[1]?.cells[0]?.map((e) => e.name)).toEqual(["D", "C"]);
    expect(g[0]?.countries[0]?.localPartners).toEqual(["Titan"]);
    expect(g[2]?.countries[0]?.cells[12]?.map((e) => e.name)).toEqual(["E"]);
  });
  it("Priority only and picked dock users combine with AND; dock users with OR", () => {
    expect(buildGeography(events, { priorityOnly: true, dockUsers: [], localPartners: {} }).flatMap((r) => r.countries.map((c) => c.country))).toEqual(["Sweden"]);
    expect(buildGeography(events, { priorityOnly: false, dockUsers: ["Statnett", "Nobody"], localPartners: {} })).toHaveLength(1);
    expect(buildGeography(events, { priorityOnly: false, dockUsers: ["Nobody"], localPartners: {} })).toEqual([]);
  });
});

describe("cards", () => {
  it.each([
    [true, null, "TBD", "priority"],
    [true, "L1", "L1", "priority"],
    [true, "Skip", "Skip", "priority"],
    [false, "L2", "L2", "partner"],
    [false, "Skip", null, "skip"],
    [false, null, null, "skip"],
  ] as const)("priority %s, level %s → tag %s, look %s", (pr, lv, tag, look) => {
    expect(levelTag(pr, lv)).toBe(tag);
    expect(cardLook(pr, lv)).toBe(look);
  });
});

describe("fitPills", () => {
  it("all fit: no +N", () => expect(fitPills(["A", "B"], 222, 12, 8)).toEqual({ shown: 2, more: 0 }));
  it("too many: the ones that fit in 3 lines, then +N", () => {
    const many = Array.from({ length: 20 }, (_, i) => `Police force ${i}`);
    const r = fitPills(many, 222, 12, 8);
    expect(r.shown).toBeGreaterThan(0);
    expect(r.shown + r.more).toBe(20);
    expect(r.shown).toBeLessThan(6);
  });
});

describe("skipsLast", () => {
  it("skips go to the bottom; the rest keep their order", () => {
    const list = [
      { name: "a", priority: false, level: "Skip" as const },
      { name: "b", priority: true, level: null },
      { name: "c", priority: false, level: null },
      { name: "d", priority: false, level: "L2" as const },
    ];
    expect([...list].sort(skipsLast).map((x) => x.name)).toEqual(["b", "d", "a", "c"]);
  });
});
