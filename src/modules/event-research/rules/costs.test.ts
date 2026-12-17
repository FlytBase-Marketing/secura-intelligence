import { describe, expect, it } from "vitest";
import { costTotal } from "./costs";

describe("costTotal", () => {
  it.each([
    ["EUR 4,000", "EUR 1,500", "EUR 5,500"],
    ["£1,200", null, "£ 1,200"],
    [null, "900", "900"],
    ["on request", "", null],
    [null, null, null],
  ] as const)("%s + %s = %s", (booth, slot, total) => {
    expect(costTotal(booth, slot)).toBe(total);
  });
});
