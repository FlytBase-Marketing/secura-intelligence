import { describe, expect, it } from "vitest";
import { displayValue, fieldNameFromLabel, formatDateTime, parseInput } from "./fields";

describe("parseInput", () => {
  it.each([
    ["TEXT", "  hello ", { ok: true, value: "hello" }],
    ["TEXT", "   ", { ok: true, value: null }],
    ["NUMBER", "29,000", { ok: true, value: 29000 }],
    ["NUMBER", "abc", { ok: false, error: "Type a number." }],
    ["RATING", "6", { ok: false, error: "A rating is a whole number from 0 to 5." }],
    ["BOOLEAN", "true", { ok: true, value: true }],
    ["BOOLEAN", "false", { ok: true, value: false }],
    ["DATE", "2027-10-06", { ok: true, value: "2027-10-06" }],
    ["DATE", "6 Oct", { ok: false, error: "Pick a date." }],
    ["MULTI_SELECT", "a, b ,", { ok: true, value: ["a", "b"] }],
    ["LINK", "https://example.org/x", { ok: true, value: "https://example.org/x" }],
    ["LINK", "example.org", { ok: false, error: "A link starts with http:// or https://." }],
  ] as const)("%s %j", (type, raw, expected) => {
    expect(parseInput(type, raw)).toEqual(expected);
  });
});

describe("displayValue", () => {
  it.each([
    ["TEXT", null, undefined, ""],
    ["BOOLEAN", true, undefined, "Yes"],
    ["BOOLEAN", false, undefined, "No"],
    ["NUMBER", 29000, undefined, "29,000"],
    ["DATE", "2027-10-06", undefined, "6 Oct 2027"],
    ["MULTI_SELECT", ["a", "b"], undefined, "a, b"],
    ["RELATION", "0b0e…", "Genetec", "Genetec"],
  ] as const)("%s %j", (type, value, label, expected) => {
    expect(displayValue(type, value, label)).toBe(expected);
  });
  it("date and time says UTC", () => {
    expect(formatDateTime("2026-12-17T05:42:10.123+00:00")).toBe("17 Dec 2026, 05:42 UTC");
  });
});

describe("fieldNameFromLabel", () => {
  it.each([
    ["Booth price (EUR)", "booth_price_eur"],
    ["Écart type", "ecart_type"],
    ["2027 dates", "f_2027_dates"],
    ["???", null],
  ] as const)("%s", (label, expected) => {
    expect(fieldNameFromLabel(label)).toBe(expected);
  });
});
