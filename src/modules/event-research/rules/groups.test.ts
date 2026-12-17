import { describe, expect, it } from "vitest";
import { cityOf, daysLabel, daysUntil, monthOf, todayIso } from "./dates";
import { buildColumns, decisionChange, emptyIndustryText, groupOf, industrySide, industrySplit, matchesSearch, placeEvent, priorityChange, shownDecision, type SummaryRow } from "./groups";

const row = (name: string, type: string, o: Partial<SummaryRow> = {}): SummaryRow => ({ event: "e", org: name, name, type, dji: false, kp: false, in27: false, past: true, ...o });

describe("groupOf", () => {
  it.each([
    ["Police & public safety", "account"],
    ["Security company", "account"],
    ["Security industry tech partner", "tech"],
    ["Regional partner", "partner"],
    ["Counter-drone", "drone"],
    ["DJI and dealers", "drone"],
    ["Something new", null],
    [null, null],
  ] as const)("%s → %s", (type, group) => {
    expect(groupOf(type)).toBe(group);
  });
});

describe("buildColumns", () => {
  const rows = [
    row("Zeta Police", "Police & public safety", { in27: true }),
    row("Alpha Police", "Police & public safety", { in27: true, past: true, dji: true }),
    row("Beta Fire", "Police & public safety", { dji: true }),
    row("Acme Guarding", "Security company"),
    row("Motorola Solutions", "Security tech", { in27: true }),
    row("Genetec", "Security industry tech partner", { kp: true }),
    row("Axis", "Security tech"),
    row("Zed Drones", "Drone competitor", { in27: true }),
    row("Skydio", "Drone competitor"),
    row("DJI Enterprise", "DJI and dealers"),
    row("Dedrone", "Counter-drone"),
    row("Heliguy", "Regional partner"),
    row("Only noted", "Government", { in27: false, past: false }),
  ];
  const c = buildColumns(rows);
  it("accounts in 2027: confirmed for 2027, dock users first", () => {
    expect(c.accounts27.chips.map((x) => [x.label, x.mark])).toEqual([["Alpha Police", "green"], ["Zeta Police", null]]);
  });
  it("past editions leave out anyone already listed for 2027, and rows that are only noted", () => {
    expect(c.past.chips.map((x) => x.label)).toEqual(["Beta Fire", "Acme Guarding"]);
  });
  it("security tech: known partners first (green), then 2027-confirmed names", () => {
    expect(c.tech.chips.map((x) => [x.label, x.mark])).toEqual([["Genetec", "green"], ["Motorola Solutions", null], ["Axis", null]]);
  });
  it("drone industry: Kanchi's order first, counter-drone dashed", () => {
    expect(c.drone.chips.map((x) => [x.label, x.mark])).toEqual([["DJI Enterprise", null], ["Skydio", null], ["Zed Drones", null], ["Dedrone", "dashed"]]);
  });
  it("five chips, then the rest as a count", () => {
    const many = Array.from({ length: 8 }, (_, i) => row(`Partner ${i}`, "Regional partner"));
    const col = buildColumns(many).partners;
    expect([col.chips.length, col.more, col.total]).toEqual([5, 3, 8]);
  });
});

describe("emptyIndustryText", () => {
  it.each([
    ["Not researched yet", "Exhibitors not researched yet", true],
    ["No public list", "No public exhibitor list", true],
    ["Read", "None found", false],
    [null, "None found", false],
  ] as const)("%s", (value, text, flagged) => {
    expect(emptyIndustryText(value)).toEqual({ text, flagged });
  });
});

describe("priorityChange (Not priority means Skip)", () => {
  it.each([
    [false, null, { priority: false, decision: "Skip" }],
    [false, "Secura", { priority: false, decision: "Skip" }],
    [true, "Skip", { priority: true, decision: null }],
    [true, "No-go", { priority: true, decision: null }],
    [true, "Local partner", { priority: true }],
    [true, null, { priority: true }],
  ] as const)("priority %s, decision %s", (priority, decision, expected) => {
    expect(priorityChange(priority, decision)).toEqual(expected);
  });
});

describe("decisionChange and shownDecision", () => {
  it.each([
    ["Secura", { decision: "Secura", priority: true }],
    ["Tech partner", { decision: "Tech partner", priority: true }],
    ["Skip", { decision: "Skip", priority: false }],
    ["No-go", { decision: "No-go", priority: false }],
    [null, { decision: null }],
  ] as const)("pick %s", (decision, expected) => {
    expect(decisionChange(decision)).toEqual(expected);
  });
  it.each([
    [true, null, true, "Not decided"],
    [false, null, true, "Skip"],
    [false, "No-go", true, "Skip"],
    [false, "No-go", false, "No-go"],
    [false, "Local partner", true, "Local partner"],
  ] as const)("priority %s, decision %s, main page %s → %s", (priority, decision, main, shown) => {
    expect(shownDecision(priority, decision, main)).toBe(shown);
  });
});

describe("dates", () => {
  it("days until and its words", () => {
    expect(daysUntil("2027-01-12", "2026-12-17")).toBe(26);
    expect(daysUntil(null, "2026-12-17")).toBeNull();
    expect([26, 0, 1, -1, -5, null].map(daysLabel)).toEqual(["In 26 days", "Today", "Tomorrow", "Yesterday", "5 days ago", null]);
  });
  it("month, city and India's day", () => {
    expect(monthOf("2027-10-06")).toEqual({ key: "2027-10", label: "October 2027" });
    expect(monthOf(null)).toBeNull();
    expect(cityOf("Birmingham, UK")).toBe("Birmingham");
    expect(todayIso(new Date("2026-12-16T20:00:00Z"))).toBe("2026-12-17");
  });
});

describe("matchesSearch", () => {
  const people = [{ event: "e", org: "o", name: "Genetec", type: "Security tech", dji: false, kp: true, in27: true, past: false }];
  it("an empty search matches everything", () => expect(matchesSearch(["Sectech"], [], "  ")).toBe(true));
  it("matches the name, place and anyone listed, ignoring case", () => {
    expect(matchesSearch(["Sectech Sweden", "Stockholm"], people, "stockholm")).toBe(true);
    expect(matchesSearch(["Sectech Sweden", "Stockholm"], people, "GENETEC")).toBe(true);
  });
  it("every word must match", () => {
    expect(matchesSearch(["Sectech Sweden", "Stockholm"], people, "sectech genetec")).toBe(true);
    expect(matchesSearch(["Sectech Sweden", "Stockholm"], people, "sectech axis")).toBe(false);
  });
});

describe("industrySide and industrySplit (Kanchi's Venn rule)", () => {
  it.each([
    ["Met Police", "Police & public safety", "security"],
    ["Genetec", "Security industry tech partner", "security"],
    ["Motorola Solutions", "Security tech", "security"],
    ["DJI", "DJI and dealers", "drone"],
    ["Dedrone", "Counter-drone", "drone"],
    ["Skydio", "Drone competitor", "drone"],
    ["Heliguy", "Regional partner", null],
    ["ASTRID", "Regional partner", "security"],
    ["LUGN Security", null, "security"],
  ] as const)("%s (%s) → %s", (name, type, side) => {
    expect(industrySide({ name, type })).toBe(side);
  });
  const r = (org: string, type: string, o: Partial<SummaryRow> = {}): SummaryRow => ({ event: "e", org, name: org, type, dji: false, kp: false, in27: false, past: true, ...o });
  it.each([
    [[r("A", "Police & public safety"), r("B", "Security tech")], { security: 2, drone: 0, circle: "security" }],
    [[r("A", "Police & public safety"), r("D", "Drone competitor")], { security: 1, drone: 1, circle: "both" }],
    [[r("D", "Drone competitor"), r("C", "Counter-drone")], { security: 0, drone: 2, circle: "drone" }],
    [[r("P", "Regional partner")], { security: 0, drone: 0, circle: null }],
    [[r("A", "Police & public safety", { past: false })], { security: 0, drone: 0, circle: null }],
  ] as const)("split %#", (rows, expected) => {
    expect(industrySplit(rows)).toEqual(expected);
  });
});

describe("placeEvent (Industry set by a person wins)", () => {
  const both = { security: 42, drone: 10, circle: "both" as const };
  const none = { security: 0, drone: 0, circle: null };
  it.each([
    [both, null, { circle: "both", setByHand: false, disagrees: false, attendeesSay: "Both" }],
    [both, "Security", { circle: "security", setByHand: true, disagrees: true, attendeesSay: "Both" }],
    [both, "Both", { circle: "both", setByHand: true, disagrees: false, attendeesSay: "Both" }],
    [none, "Drone", { circle: "drone", setByHand: true, disagrees: false, attendeesSay: null }],
    [none, null, { circle: null, setByHand: false, disagrees: false, attendeesSay: null }],
    [both, "Something else", { circle: "both", setByHand: false, disagrees: false, attendeesSay: "Both" }],
  ] as const)("%# industry %s", (split, industry, expected) => {
    expect(placeEvent(split, industry)).toEqual(expected);
  });
});
