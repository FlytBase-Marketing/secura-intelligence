import { describe, expect, it } from "vitest";
import { cityOf, daysLabel, daysUntil, monthOf, todayIso } from "./dates";
import { buildColumns, decisionChange, emptyIndustryText, groupOf, industrySide, industrySplit, matchesSearch, placeEvent, techOrder, droneOrder, splitWords, accountOrder, revenueLine, cleanNote, priorityChange, shownLevel, type SummaryRow } from "./groups";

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

describe("chip hints (shown on hover)", () => {
  const c = buildColumns([
    row("Genetec", "Security tech", { kp: true }),
    row("Axis", "Security tech"),
    row("Skydio", "Drone competitor"),
    row("Dedrone", "Counter-drone"),
    row("Chula Vista PD", "Police & public safety", { dji: true, in27: true }),
  ]);
  it("says what the colour means, else the type", () => {
    expect(c.tech.chips.map((x) => [x.label, x.hint])).toEqual([["Genetec", "Known partner"], ["Axis", "Security tech"]]);
    expect(Object.fromEntries(c.drone.chips.map((x) => [x.label, x.hint]))).toEqual({ Skydio: "Competitor", Dedrone: "Counter-drone" });
    expect(c.accounts27.chips[0]?.hint).toBe("Verified dock user");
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

describe("priority and level are set apart (17 Dec 2026)", () => {
  it("setting priority never touches the level", () => {
    expect(priorityChange(false)).toEqual({ priority: false });
    expect(priorityChange(true)).toEqual({ priority: true });
  });
  it("picking a level never touches priority", () => {
    expect(decisionChange("L2")).toEqual({ decision: "L2" });
    expect(decisionChange("Skip")).toEqual({ decision: "Skip" });
  });
  it.each([
    [false, null, "Skip"],
    [true, null, null],
    [false, "L1", "L1"],
    [true, "Skip", "Skip"],
    [true, "L3", "L3"],
    [true, "Secura", "L1"],
    [true, "Local partner", "L2"],
    [false, "No-go", "Skip"],
    [true, "Tech partner", "L2"],
  ] as const)("priority %s, saved %s → shows %s", (priority, decision, shown) => {
    expect(shownLevel(priority, decision)).toBe(shown);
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
    [[r("A", "Police & public safety"), r("B", "Security tech")], { security: 2, accounts: 1, tech: 1, drone: 0, circle: "security" }],
    [[r("A", "Police & public safety"), r("D", "Drone competitor")], { security: 1, accounts: 1, tech: 0, drone: 1, circle: "both" }],
    [[r("D", "Drone competitor"), r("C", "Counter-drone")], { security: 0, accounts: 0, tech: 0, drone: 2, circle: "drone" }],
    [[r("P", "Regional partner")], { security: 0, accounts: 0, tech: 0, drone: 0, circle: null }],
    [[r("A", "Police & public safety", { past: false })], { security: 0, accounts: 0, tech: 0, drone: 0, circle: null }],
  ] as const)("split %#", (rows, expected) => {
    expect(industrySplit(rows)).toEqual(expected);
  });
});

describe("placeEvent (Industry set by a person wins)", () => {
  const both = { security: 42, accounts: 40, tech: 2, drone: 10, circle: "both" as const };
  const none = { security: 0, accounts: 0, tech: 0, drone: 0, circle: null };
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

describe("splitWords (the parts shown under an event's name)", () => {
  it.each([
    [{ accounts: 142, tech: 3, drone: 4 }, "142 accounts · 3 tech · 4 drone"],
    [{ accounts: 1, tech: 0, drone: 0 }, "1 account"],
    [{ accounts: 0, tech: 0, drone: 2 }, "2 drone"],
    [{ accounts: 0, tech: 0, drone: 0 }, ""],
  ] as const)("%j", (split, words) => {
    expect(splitWords(split)).toBe(words);
  });
  it("the parts add up to the security count (Almedalen Week)", () => {
    const rows: SummaryRow[] = [
      ...Array.from({ length: 142 }, (_, i) => ({ event: "e", org: `a${i}`, name: `Acc ${i}`, type: "Government", dji: false, kp: false, in27: false, past: true })),
      ...Array.from({ length: 3 }, (_, i) => ({ event: "e", org: `t${i}`, name: `Tech ${i}`, type: "Security tech", dji: false, kp: false, in27: false, past: true })),
      ...Array.from({ length: 4 }, (_, i) => ({ event: "e", org: `d${i}`, name: `Drone ${i}`, type: "Drone competitor", dji: false, kp: false, in27: false, past: true })),
    ];
    const s = industrySplit(rows);
    expect([s.accounts, s.tech, s.security, s.drone, splitWords(s)]).toEqual([142, 3, 145, 4, "142 accounts · 3 tech · 4 drone"]);
  });
});

describe("Accounts list: order, revenue line, clean note", () => {
  it("DJI dock users, then other dock facts, then the rest, by name", () => {
    const rows = [
      { name: "Zed Police", dji: false, dock: false },
      { name: "Bravo Fire", dji: false, dock: true },
      { name: "Alpha Police", dji: false, dock: false },
      { name: "Network Rail", dji: true, dock: true },
      { name: "Airbus", dji: true, dock: true },
    ];
    expect([...rows].sort(accountOrder).map((r) => r.name)).toEqual(["Airbus", "Network Rail", "Bravo Fire", "Alpha Police", "Zed Police"]);
  });
  it.each([
    ["USD 454.6 million", "2025", "USD 454.6 million · 2025"],
    ["about USD 3,460 million (SDM estimate)", "2025", "about USD 3,460 million (SDM estimate) · 2025"],
    ["GBP 37.79 million", null, "GBP 37.79 million"],
    ["Not published", null, null],
    ["Not published (private)", "2024", null],
    [null, "2025", null],
    ["  ", null, null],
  ] as const)("revenue %s, %s", (revenue, period, line) => {
    expect(revenueLine(revenue, period)).toBe(line);
  });
  it.each([
    ["'", null],
    [" - ", null],
    [null, null],
    ["Verified DJI dock user", "Verified DJI dock user"],
  ] as const)("note %j", (note, clean) => {
    expect(cleanNote(note)).toBe(clean);
  });
});

describe("techOrder (event page Security tech)", () => {
  it("known partners first, then Motorola, Axon, Axis, Advancis, Brivo, Hanwha Vision, then by name", () => {
    const rows = ["Zeta Cams", "Hanwha Vision MEA FZE", "Genetec", "Brivo", "Axis Communications", "Abloy", "Motorola Solutions", "Advancis Software", "Axon"].map((name) => ({
      name,
      kp: name === "Genetec",
    }));
    expect([...rows].sort(techOrder).map((r) => r.name)).toEqual([
      "Genetec", "Motorola Solutions", "Axon", "Axis Communications", "Advancis Software", "Brivo", "Hanwha Vision MEA FZE", "Abloy", "Zeta Cams",
    ]);
  });
});

describe("droneOrder (event page Drone industry)", () => {
  it("known partners first, then DJI, Skydio, Flock, Brinc, Hextronics, then by name", () => {
    const rows = ["Zipline", "Skydio", "AeroPartner", "DJI Enterprise", "Brinc", "Acme Drones"].map((name) => ({ name, kp: name === "AeroPartner" }));
    expect([...rows].sort(droneOrder).map((r) => r.name)).toEqual(["AeroPartner", "DJI Enterprise", "Skydio", "Brinc", "Acme Drones", "Zipline"]);
  });
});
