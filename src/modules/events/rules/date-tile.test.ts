import { describe, expect, it } from "vitest";
import { dateTile } from "./date-tile";

describe("dateTile", () => {
  it("two days in one month", () => {
    expect(dateTile("2027-10-26", "2027-10-27")).toEqual({ month: "Oct 2027", days: "26–27", weekdays: "Tue–Wed", length: 2 });
  });
  it("one day when there is no end", () => {
    expect(dateTile("2027-01-12", null)).toEqual({ month: "Jan 2027", days: "12", weekdays: "Tue", length: 1 });
  });
  it("across two months", () => {
    expect(dateTile("2027-03-30", "2027-04-02")).toEqual({ month: "Mar–Apr 2027", days: "30–2", weekdays: "Tue–Fri", length: 4 });
  });
  it("across a new year", () => {
    expect(dateTile("2026-12-31", "2027-01-01")?.month).toBe("Dec 2026–Jan 2027");
  });
  it("an end before the start counts as one day", () => {
    expect(dateTile("2027-05-10", "2027-05-01")?.length).toBe(1);
  });
  it("a bad date gives nothing", () => {
    expect(dateTile("soon", null)).toBeNull();
  });
});
