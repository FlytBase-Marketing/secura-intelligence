import { describe, expect, it } from "vitest";
import { addDays, isSkippedByDefault, moveBlocker, nextOpenSlot, openSlots, planDays, planSlots, planStart, plannedUntil, todayIn, todoItems, type Slot, type SlotPost } from "./slots";

const TODAY = "2026-12-17"; // Thursday
const slot = (id: string, date: string, pillarId: string): Slot => ({ id, date, pillarId });
const post = (id: string, pillarId: string, postDate: string | null, stage: "idea" | "made" | "posted" = "made"): SlotPost => ({
  id,
  pillarId,
  title: id,
  postDate,
  creativeMadeAt: stage === "idea" ? null : "2026-12-10T00:00:00Z",
  postedAt: stage === "posted" ? "2026-12-11T00:00:00Z" : null,
});
const ideas = (pillarId: string, n: number) => Array.from({ length: n }, (_, i) => post(`${pillarId}${i}`, pillarId, null, "idea"));
const pillars = ["a", "b", "c"].map((id, sortOrder) => ({ id, sortOrder }));
const ids = (xs: Array<{ id: string }>) => xs.map((x) => x.id);

describe("dates", () => {
  it("today is India's day, not UTC's", () => {
    expect(todayIn(new Date("2026-12-16T22:00:00Z"))).toBe("2026-12-17");
    expect(todayIn(new Date("2026-12-16T18:00:00Z"))).toBe("2026-12-16");
  });
  it("crosses month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(planDays("2026-12-31", 1)).toEqual(["2026-12-31", "2027-01-01", "2027-01-04", "2027-01-05", "2027-01-06"]);
  });
  it("two weeks are ten weekdays", () => expect(planDays(TODAY, 2)).toHaveLength(10));
  it("skips Christmas and New Year's Day by default", () => {
    expect(["2026-12-24", "2026-12-25", "2027-01-01"].map(isSkippedByDefault)).toEqual([false, true, true]);
  });
});

describe("openSlots", () => {
  it("a made or posted post of the same pillar and day fills one slot", () => {
    const slots = [slot("1", TODAY, "a"), slot("2", TODAY, "a"), slot("3", TODAY, "b")];
    expect(ids(openSlots(slots, [post("p", "a", TODAY)]))).toEqual(["2", "3"]);
    expect(ids(openSlots(slots, [post("p", "b", TODAY, "posted")]))).toEqual(["1", "2"]);
  });
  it("more posts than slots leaves none open; an idea, another day or another pillar fills nothing", () => {
    const slots = [slot("1", TODAY, "a")];
    expect(openSlots(slots, [post("p", "a", TODAY), post("q", "a", TODAY)])).toEqual([]);
    expect(openSlots(slots, [post("p", "a", TODAY, "idea"), post("q", "a", "2026-12-18"), post("r", "b", TODAY)])).toHaveLength(1);
  });
});

describe("nextOpenSlot", () => {
  const slots = [slot("0", "2026-12-16", "a"), slot("3", "2026-12-22", "a"), slot("2", "2026-12-18", "a"), slot("1", TODAY, "b")];
  it("the earliest for the pillar, never in the past", () => expect(nextOpenSlot("a", TODAY, slots, [])?.id).toBe("2"));
  it("skips filled slots and those another idea is dated for", () => {
    expect(nextOpenSlot("a", TODAY, slots, [post("p", "a", "2026-12-18")])?.id).toBe("3");
    expect(nextOpenSlot("a", TODAY, slots, [post("p", "a", "2026-12-18", "idea")])?.id).toBe("3");
    expect(nextOpenSlot("a", TODAY, slots, [post("p", "a", "2026-12-18", "idea")], "p")?.id).toBe("2");
  });
  it("none", () => expect(nextOpenSlot("c", TODAY, slots, [])).toBeNull());
});

describe("planStart", () => {
  it("today when nothing is planned, else the weekday after the last slot", () => {
    expect(planStart([], TODAY)).toBe(TODAY);
    expect(planStart([], "2026-12-19")).toBe("2026-12-21");
    expect(planStart([slot("1", "2026-12-18", "a")], TODAY)).toBe("2026-12-21");
    expect(plannedUntil([slot("1", "2026-12-10", "a")], TODAY)).toBeNull();
  });
});

describe("planSlots", () => {
  const base = { perDay: 2, today: TODAY, pillars, slots: [] as Slot[], posts: [...ideas("a", 9), ...ideas("b", 9), ...ideas("c", 9)] };
  it("pillars take turns, two a day, never twice in a day", () => {
    const out = planSlots({ ...base, days: planDays(TODAY, 2) });
    expect(out).toHaveLength(20);
    expect(out.slice(0, 4).map((x) => x.pillarId)).toEqual(["a", "b", "c", "a"]);
    for (const d of planDays(TODAY, 2)) expect(new Set(out.filter((x) => x.date === d).map((x) => x.pillarId)).size).toBe(2);
  });
  it("planning again adds nothing", () => {
    const slots = planSlots({ ...base, days: planDays(TODAY, 2) }).map((x, i) => slot(String(i), x.date, x.pillarId));
    expect(planSlots({ ...base, slots, days: planDays(TODAY, 2) })).toEqual([]);
  });
  it("counts a post already on the day, and not twice when it filled a slot", () => {
    const out = planSlots({ ...base, slots: [slot("1", TODAY, "a")], posts: [...base.posts, post("p", "a", TODAY)], days: [TODAY] });
    expect(out).toEqual([{ date: TODAY, pillarId: "b" }]);
  });
  it("a pillar gets no more slots than it has ideas while others have some", () => {
    const out = planSlots({ ...base, posts: [...ideas("a", 1), ...ideas("b", 9), ...ideas("c", 9)], days: planDays(TODAY, 1) });
    expect(out.filter((x) => x.pillarId === "a")).toHaveLength(1);
  });
  it("no ideas at all still shares the pillars", () => expect(planSlots({ ...base, posts: [], days: planDays(TODAY, 1) })).toHaveLength(10));
  it("one pillar gives one a day; no pillars gives none", () => {
    expect(planSlots({ ...base, pillars: pillars.slice(0, 1), days: planDays(TODAY, 1) })).toHaveLength(5);
    expect(planSlots({ ...base, pillars: [], days: planDays(TODAY, 1) })).toEqual([]);
  });
});

describe("todoItems", () => {
  it("overdue ideas, then today, tomorrow and later days within a week", () => {
    const slots = [slot("1", "2026-12-18", "a"), slot("2", TODAY, "b"), slot("3", "2026-12-23", "c"), slot("4", "2026-12-24", "c"), slot("5", "2026-12-16", "c")];
    const g = todoItems(slots, [post("late", "a", "2026-12-15", "idea")], TODAY);
    expect(g.map((x) => [x.when, x.date, x.items.map((i) => i.key)])).toEqual([
      ["overdue", null, ["late"]],
      ["today", TODAY, ["2"]],
      ["tomorrow", "2026-12-18", ["1"]],
      ["later", "2026-12-23", ["3"]],
    ]);
  });
  it("a dated idea stands in for its pillar's slot; a made creative needs nothing", () => {
    const slots = [slot("1", TODAY, "a"), slot("2", TODAY, "b")];
    const g = todoItems(slots, [post("idea", "a", TODAY, "idea"), post("made", "b", TODAY)], TODAY);
    expect(g).toHaveLength(1);
    expect(g[0]?.items.map((i) => i.key)).toEqual(["idea"]);
  });
});

describe("moveBlocker", () => {
  it.each([
    ["made", null, null],
    ["made", "draft", null],
    ["made", "scheduled", "in_buffer"],
    ["made", "sent", "posted"],
    ["posted", null, "posted"],
  ] as const)("%s, Buffer %s → %s", (stage, bufferStatus, want) => {
    expect(moveBlocker({ ...post("p", "a", TODAY, stage), bufferStatus })).toBe(want);
  });
});
