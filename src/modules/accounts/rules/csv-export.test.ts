import { describe, expect, it } from "vitest";
import { csvCell, exportHref, toCsv } from "./csv-export";

describe("csvCell", () => {
  it.each([
    ["plain text", "Dubai Police", "Dubai Police"],
    ["comma is quoted", "Police, local", '"Police, local"'],
    ["quote is doubled", 'Say "hi"', '"Say ""hi"""'],
    ["line break is quoted", "a\nb", '"a\nb"'],
    ["formula is defused", "=HYPERLINK(1)", "'=HYPERLINK(1)"],
    ["leading minus text is defused", "-1+2", "'-1+2"],
    ["at sign is defused", "@SUM(A1)", "'@SUM(A1)"],
    ["non-Latin kept", "志摩市", "志摩市"],
  ])("%s", (_name, input, out) => expect(csvCell(input)).toBe(out));

  it("numbers stay numbers, negatives too", () => {
    expect(csvCell(42)).toBe("42");
    expect(csvCell(-3)).toBe("-3");
  });
  it("booleans read Yes / No, empty values are blank", () => {
    expect(csvCell(true)).toBe("Yes");
    expect(csvCell(false)).toBe("No");
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });
});

describe("toCsv", () => {
  it("starts with a byte order mark and ends every line with CRLF", () => {
    expect(toCsv(["A", "B"], [["x", 1]])).toBe("﻿A,B\r\nx,1\r\n");
  });
});

describe("exportHref", () => {
  it.each([
    ["no filters", {}, "/accounts/export"],
    ["filters, quick view and tab kept", { view: "tier1", country: "BE", seg: "dfr", q: "police" }, "/accounts/export?view=tier1&country=BE&seg=dfr&q=police"],
    ["page, open row and popup dropped", { page: "3", open: "x", account: "y", closed: "a,b", pageSize: "50", stage: "pilot" }, "/accounts/export?stage=pilot"],
    ["empty values dropped", { country: "", owner: "none" }, "/accounts/export?owner=none"],
    ["repeated values kept", { tag: ["a", "b"] }, "/accounts/export?tag=a&tag=b"],
    ["SSP filters kept", { seg: "ssp", status: "qualified", evidence: "dji" }, "/accounts/export?seg=ssp&status=qualified&evidence=dji"],
  ])("%s", (_name, sp, out) => expect(exportHref(sp as Record<string, string | string[]>)).toBe(out));
});
