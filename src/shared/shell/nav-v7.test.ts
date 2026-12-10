import { describe, expect, it } from "vitest";
import { isEventPage } from "./nav-v7";

describe("isEventPage", () => {
  it("an event and its tabs", () => {
    expect(isEventPage("/events/280a93c2-87db-4789-8ca3-1f1a7768c457")).toBe(true);
    expect(isEventPage("/events/280a93c2-87db-4789-8ca3-1f1a7768c457/accounts")).toBe(true);
    expect(isEventPage("/events/abc/notes")).toBe(true);
  });
  it("not the events list, a series or communities", () => {
    expect(isEventPage("/events")).toBe(false);
    expect(isEventPage("/events/series/abc")).toBe(false);
    expect(isEventPage("/events/communities")).toBe(false);
    expect(isEventPage("/accounts/abc")).toBe(false);
  });
});
