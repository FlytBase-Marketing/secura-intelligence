import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CLOSE_REASONS, ROUTE_TYPES, TOUCH_CHANNELS, TOUCH_OUTCOMES } from "./vocab";

// Parity: the TS lists equal the CHECK lists in the S-local-121 migration.
const sql = readFileSync(join(process.cwd(), "supabase/migrations/20261215010000_s_local_121_outreach_tracker.sql"), "utf8");
const checkList = (column: string) => {
  const m = sql.match(new RegExp(`\\n  ${column} text [^\\n]*check \\(${column} in \\(([^)]*)\\)\\)`));
  return m?.[1]?.split(",").map((x) => x.trim().replace(/'/g, "")) ?? [];
};

describe("outreach vocab = SQL CHECK lists (S-local-121)", () => {
  it.each([
    ["channel", TOUCH_CHANNELS],
    ["outcome", TOUCH_OUTCOMES],
    ["closed_reason", CLOSE_REASONS],
    ["route_type", ROUTE_TYPES],
  ] as const)("%s", (column, list) => {
    expect(checkList(column)).toEqual([...list]);
  });
});
