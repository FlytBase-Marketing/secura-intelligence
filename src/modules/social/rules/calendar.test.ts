import { describe, expect, it } from "vitest";
import { byTime, monthGrid, monthKey, onCalendar, parseMonth, shiftMonth } from "./calendar";

const post = (id: string, postDate: string | null, postTime: string | null, stage: "idea" | "creative" | "posted") => ({
  id,
  title: id,
  postDate,
  postTime,
  creativeMadeAt: stage === "idea" ? null : "2026-12-01T00:00:00Z",
  postedAt: stage === "posted" ? "2026-12-02T00:00:00Z" : null,
});

describe("calendar month (S-local-124)", () => {
  it("reads ?month=YYYY-MM, else today's month", () => {
    expect(parseMonth("2027-01", "2026-12-15")).toEqual({ year: 2027, month: 1 });
    expect(parseMonth("2027-13", "2026-12-15")).toEqual({ year: 2026, month: 12 });
    expect(parseMonth(null, "2026-12-15")).toEqual({ year: 2026, month: 12 });
  });

  it("moves across years", () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(monthKey(2027, 3)).toBe("2027-03");
  });

  it("December 2026 starts on Tuesday: whole Monday weeks, 35 cells", () => {
    const grid = monthGrid(2026, 12, "2026-12-15", []);
    expect(grid).toHaveLength(35);
    expect(grid[0]).toMatchObject({ iso: "2026-11-30", inMonth: false, isWeekend: false });
    expect(grid[1]).toMatchObject({ iso: "2026-12-01", inMonth: true, day: 1 });
    expect(grid.find((d) => d.isToday)?.iso).toBe("2026-12-15");
    expect(grid[5]).toMatchObject({ iso: "2026-12-05", isWeekend: true });
  });

  it("a month starting on Monday with 28 days fills exactly four weeks", () => {
    expect(monthGrid(2027, 2, "2027-02-01", [])).toHaveLength(28);
  });
});

describe("what shows on the calendar (owner, 15 Dec 2026: only once the creative is made)", () => {
  it.each([
    ["idea with a date", post("a", "2026-12-17", "09:00", "idea"), false],
    ["creative made with a date", post("b", "2026-12-17", "09:00", "creative"), true],
    ["posted", post("c", "2026-12-17", null, "posted"), true],
    ["creative made, no date", post("d", null, null, "creative"), false],
  ] as const)("%s → %s", (_name, p, shown) => {
    expect(onCalendar(p)).toBe(shown);
  });

  it("several posts a day sort by time, no time last", () => {
    const grid = monthGrid(2026, 12, "2026-12-15", [
      post("late", "2026-12-17", "16:00", "creative"),
      post("none", "2026-12-17", null, "creative"),
      post("early", "2026-12-17", "09:00", "posted"),
      post("hidden", "2026-12-17", "08:00", "idea"),
    ]);
    expect(grid.find((d) => d.iso === "2026-12-17")?.posts.map((p) => p.id)).toEqual(["early", "late", "none"]);
  });

  it("byTime falls back to the title", () => {
    expect(byTime({ postTime: null, title: "b" }, { postTime: null, title: "a" })).toBeGreaterThan(0);
  });
});
