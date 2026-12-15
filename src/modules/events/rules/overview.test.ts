import { describe, expect, it } from "vitest";
import {
  weekBands,
  addDays,
  anyListFilter,
  confirmQueue,
  inWeek,
  listOrder,
  matchesList,
  NO_LIST_FILTERS,
  NO_PARTNER,
  onDay,
  weekDays,
  weekStart,
  yearMonths,
  type OverviewEvent,
} from "./overview";

const ev = (over: Partial<OverviewEvent> & { id: string }): OverviewEvent => ({
  seriesId: `s-${over.id}`,
  title: over.id,
  start: "2027-01-10",
  end: "2027-01-12",
  year: 2027,
  city: null,
  countryCode: "US",
  countryName: "United States",
  priority: "high",
  attendance: "none",
  partners: [],
  accounts: 0,
  targetAccounts: 0,
  segments: [],
  ...over,
});
const p = (id: string) => ({ id, name: id, isPriority: false });
const TODAY = "2026-12-10";

describe("confirmQueue", () => {
  it("ranks most partners, then most accounts, then the nearest date", () => {
    const rows = [
      ev({ id: "feb-2p", start: "2027-02-01", end: "2027-02-02", partners: [p("a"), p("b")] }),
      ev({ id: "jan-2p", start: "2027-01-05", end: "2027-01-06", partners: [p("a"), p("b")] }),
      ev({ id: "mar-3p", start: "2027-03-01", end: "2027-03-02", partners: [p("a"), p("b"), p("c")] }),
      ev({ id: "jan-1p-9acc", start: "2027-01-03", end: "2027-01-03", partners: [p("a")], accounts: 9 }),
      ev({ id: "jan-1p-2acc", start: "2027-01-02", end: "2027-01-02", partners: [p("a")], accounts: 2 }),
    ];
    expect(confirmQueue(rows, TODAY).map((r) => r.id)).toEqual(["mar-3p", "jan-2p", "feb-2p", "jan-1p-9acc", "jan-1p-2acc"]);
  });

  it("keeps only target events with no answer that have not ended", () => {
    const rows = [
      ev({ id: "ok" }),
      ev({ id: "going", attendance: "going" }),
      ev({ id: "level", attendance: "L2" }),
      ev({ id: "no", attendance: "not_going" }),
      ev({ id: "medium", priority: "medium" }),
      ev({ id: "past", start: "2026-11-01", end: "2026-11-02" }),
      ev({ id: "ongoing", start: "2026-12-09", end: "2026-12-11" }),
      ev({ id: "undated", start: "", end: "" }),
    ];
    expect(confirmQueue(rows, TODAY).map((r) => r.id)).toEqual(["ongoing", "ok"]);
  });

  it("refills: answering the first brings the next one up", () => {
    const rows = [ev({ id: "a", partners: [p("x"), p("y")] }), ev({ id: "b", partners: [p("x")] }), ev({ id: "c" })];
    const answered = rows.map((r) => (r.id === "a" ? { ...r, attendance: "not_going" as const } : r));
    expect(confirmQueue(answered, TODAY).map((r) => r.id)).toEqual(["b", "c"]);
  });
});

describe("matchesList", () => {
  const rows = [
    ev({ id: "hi-us-going", attendance: "L1", partners: [p("gen")] }),
    ev({ id: "med-se", priority: "medium", countryCode: "SE", attendance: "not_going" }),
    ev({ id: "low-no", priority: "low", countryCode: "NO", partners: [p("mil")] }),
    ev({ id: "undated", start: "", end: "", priority: "high" }),
  ];
  const ids = (f: Partial<typeof NO_LIST_FILTERS>) => rows.filter((r) => matchesList(r, { ...NO_LIST_FILTERS, ...f })).map((r) => r.id);

  it("filters by priority, with No date yet for editions with only a year", () => {
    expect(ids({ priority: "high" })).toEqual(["hi-us-going"]);
    expect(ids({ priority: "undated" })).toEqual(["undated"]);
  });
  it("filters by attendance; Going covers the levels; Not set is no answer", () => {
    expect(ids({ attendance: "going" })).toEqual(["hi-us-going"]);
    expect(ids({ attendance: "not_going" })).toEqual(["med-se"]);
    expect(ids({ attendance: "none" })).toEqual(["low-no", "undated"]);
  });
  it("takes several partners or countries at once", () => {
    expect(ids({ partners: ["gen", "mil"] })).toEqual(["hi-us-going", "low-no"]);
    expect(ids({ partners: [NO_PARTNER] })).toEqual(["med-se", "undated"]);
    expect(ids({ countries: ["SE", "NO"] })).toEqual(["med-se", "low-no"]);
  });
  it("skips one filter to count that filter's choices", () => {
    const f = { ...NO_LIST_FILTERS, priority: "high" as const, countries: ["SE"] };
    expect(rows.filter((r) => matchesList(r, f, "countries")).map((r) => r.id)).toEqual(["hi-us-going"]);
    expect(anyListFilter(f)).toBe(true);
    expect(anyListFilter(NO_LIST_FILTERS)).toBe(false);
  });
  it("orders dated soonest first, then editions with only a year", () => {
    const [hi, , , undated] = rows as [OverviewEvent, OverviewEvent, OverviewEvent, OverviewEvent];
    const sorted = [undated, hi, ev({ id: "earlier", start: "2027-01-01", end: "2027-01-01" })].sort(listOrder);
    expect(sorted.map((r) => r.id)).toEqual(["earlier", "hi-us-going", "undated"]);
  });
});

describe("calendar helpers", () => {
  it("weeks start on Monday", () => {
    expect(weekStart("2026-12-10")).toBe("2026-12-07");
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
    expect(weekStart("2026-12-13")).toBe("2026-12-07");
    expect(weekDays("2026-12-28")).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });
  it("lists the 12 months from today's month, across the year end", () => {
    const m = yearMonths("2026-12-10");
    expect(m).toHaveLength(12);
    expect(m[0]).toEqual([2026, 12]);
    expect(m[1]).toEqual([2027, 1]);
    expect(m[11]).toEqual([2027, 11]);
  });
  it("finds events on a day and in a week, including events that span it", () => {
    const rows = [ev({ id: "a", start: "2027-01-26", end: "2027-01-29" }), ev({ id: "b", start: "2027-01-31", end: "2027-02-03" }), ev({ id: "u", start: "", end: "" })];
    expect(onDay(rows, "2027-01-28").map((r) => r.id)).toEqual(["a"]);
    expect(onDay(rows, "2027-02-02").map((r) => r.id)).toEqual(["b"]);
    expect(inWeek(rows, "2027-02-01").map((r) => r.id)).toEqual(["b"]);
    expect(inWeek(rows, "2027-01-25").map((r) => r.id)).toEqual(["a", "b"]);
  });
});

describe("weekBands (month calendar bands)", () => {
  const week = ["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14", "2027-01-15", "2027-01-16", "2027-01-17"];
  const e = (id: string, start: string, end: string) => ({ id, start, end });

  it("one band per event across its days, clipped to the week", () => {
    const { bands } = weekBands([e("intersec", "2027-01-12", "2027-01-14"), e("long", "2027-01-08", "2027-01-20")], week, 2);
    const byId = Object.fromEntries(bands.map((b) => [b.e.id, b]));
    expect(byId.long).toMatchObject({ from: 0, to: 6, lane: 0, startsBefore: true, endsAfter: true });
    expect(byId.intersec).toMatchObject({ from: 1, to: 3, lane: 1, startsBefore: false, endsAfter: false });
  });

  it("events that do not overlap share a lane", () => {
    const { bands } = weekBands([e("a", "2027-01-11", "2027-01-12"), e("b", "2027-01-14", "2027-01-15")], week, 2);
    expect(bands.map((b) => b.lane)).toEqual([0, 0]);
  });

  it("counts events past the last lane per day", () => {
    const rows = [e("a", "2027-01-11", "2027-01-13"), e("b", "2027-01-12", "2027-01-12"), e("c", "2027-01-12", "2027-01-13")];
    const { bands, hidden } = weekBands(rows, week, 2);
    expect(bands).toHaveLength(2);
    // a takes lane 0, c (longer) lane 1, so the one-day b is the one counted.
    expect(hidden).toEqual([0, 1, 0, 0, 0, 0, 0]);
  });

  it("a one-day event without an end date", () => {
    const { bands } = weekBands([e("one", "2027-01-17", "")], week, 2);
    expect(bands[0]).toMatchObject({ from: 6, to: 6 });
  });
});
