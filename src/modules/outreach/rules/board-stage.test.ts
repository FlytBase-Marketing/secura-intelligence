import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BOARD_STAGES, moveKind, moveNeedsMeetingDate, moveNeedsReason } from "./board-stage";

describe("Outreach board moves (S-local-125)", () => {
  it.each([
    ["target", "sent", "direct"],
    ["sent", "replied", "direct"],
    ["replied", "converted", "direct"],
    ["target", "meeting", "ask"],
    ["meeting", "meeting", "ask"],
    ["replied", "sent", "ask"],
    ["converted", "target", "ask"],
    ["dead", "sent", "ask"],
    ["sent", "dead", "close"],
    ["sent", "sent", "none"],
  ] as const)("%s → %s: %s", (from, to, kind) => {
    expect(moveKind(from, to)).toBe(kind);
  });
  it("back and out of Dead need a reason; forward does not", () => {
    expect(moveNeedsReason("replied", "sent")).toBe(true);
    expect(moveNeedsReason("dead", "replied")).toBe(true);
    expect(moveNeedsReason("sent", "meeting")).toBe(false);
  });
  it("only Meeting set needs a date", () => {
    expect(BOARD_STAGES.filter(moveNeedsMeetingDate)).toEqual(["meeting"]);
  });
  it("the stage list equals the SQL CHECK list", () => {
    const sql = readFileSync(join(process.cwd(), "supabase/migrations/20261215020000_s_local_123_outreach_board_stage.sql"), "utf8");
    const m = sql.match(/check \(stage in \(([^)]*)\)\)/);
    expect(m?.[1]?.split(",").map((x) => x.trim().replace(/'/g, ""))).toEqual([...BOARD_STAGES]);
  });
});
