import { describe, expect, it } from "vitest";
import { asksForSchedule, stageAfterTick, stageOf } from "./stage";

describe("post stage (S-local-124): derived from the two timestamps", () => {
  it.each([
    [null, null, "idea"],
    ["2026-12-15T09:00:00Z", null, "creative_made"],
    ["2026-12-15T09:00:00Z", "2026-12-17T09:00:00Z", "posted"],
  ] as const)("creative %s, posted %s → %s", (creativeMadeAt, postedAt, stage) => {
    expect(stageOf({ creativeMadeAt, postedAt })).toBe(stage);
  });
});

describe("ticking a box on a card", () => {
  it.each([
    ["idea", "creative_made", true, "creative_made"],
    ["creative_made", "creative_made", false, "idea"],
    ["posted", "creative_made", false, "idea"],
    ["idea", "posted", true, "posted"],
    ["creative_made", "posted", true, "posted"],
    ["posted", "posted", false, "creative_made"],
  ] as const)("%s, %s ticked=%s → %s", (current, box, ticked, next) => {
    expect(stageAfterTick(current, box, ticked)).toBe(next);
  });
});

describe("asking for the schedule (owner, 15 Dec 2026)", () => {
  it("asks when the creative is made and there is no date", () => {
    expect(asksForSchedule("idea", "creative_made", false)).toBe(true);
  });
  it("does not ask when a date is set", () => {
    expect(asksForSchedule("idea", "creative_made", true)).toBe(false);
  });
  it("does not ask when ticking Posted straight away (Posted takes today)", () => {
    expect(asksForSchedule("idea", "posted", false)).toBe(false);
  });
});
