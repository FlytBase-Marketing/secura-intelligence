import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACTIVE_CHANNELS, bufferBlockers, bufferLength, dueAtUtc, mapBufferStatus } from "./buffer";

const ready = { channels: ["linkedin"], postText: "Hello", firstComment: null, media: [] };

describe("Buffer drafts (S-local-126)", () => {
  it("only LinkedIn is active", () => {
    expect(ACTIVE_CHANNELS).toEqual(["linkedin"]);
  });
  it("a post with LinkedIn and text is ready", () => {
    expect(bufferBlockers(ready)).toEqual([]);
  });
  it.each([
    [{ ...ready, channels: ["x"] }, "linkedin_not_selected"],
    [{ ...ready, postText: "  " }, "no_post_text"],
    [{ ...ready, postText: "a".repeat(3001) }, "post_text_too_long"],
    [{ ...ready, firstComment: "a".repeat(1251) }, "first_comment_too_long"],
    [{ ...ready, media: [{ id: "m", fileName: "a.png", fileType: "image/png", sizeBytes: 1000, altText: null }] }, "image_needs_alt_text"],
    [{ ...ready, media: [{ id: "m", fileName: "a.png", fileType: "image/png", sizeBytes: 11 * 1024 * 1024, altText: "x" }] }, "image_too_large"],
  ])("%o is blocked by %s", (input, code) => {
    expect(bufferBlockers(input).map((b) => b.code)).toContain(code);
  });
  it("a video needs no alt text and may be large", () => {
    expect(bufferBlockers({ ...ready, media: [{ id: "v", fileName: "a.mp4", fileType: "video/mp4", sizeBytes: 80 * 1024 * 1024, altText: null }] })).toEqual([]);
  });
  it("URLs count as 24 characters", () => {
    expect(bufferLength("see https://example.com/a/very/long/path/that/goes/on")).toBe(4 + 24);
  });
  it.each([
    ["2026-12-22", "12:00", "2026-12-22T06:30:00.000Z"],
    ["2026-12-22", null, "2026-12-22T04:30:00.000Z"],
    ["2027-01-01", "00:15", "2026-12-31T18:45:00.000Z"],
    [null, "10:00", null],
  ] as const)("India time %s %s → %s UTC", (d, t, want) => {
    expect(dueAtUtc(d, t)).toBe(want);
  });
  it.each([
    ["draft", "draft"],
    ["needs_approval", "draft"],
    ["scheduled", "scheduled"],
    ["sending", "scheduled"],
    ["sent", "sent"],
    ["error", "error"],
    [undefined, "removed"],
  ] as const)("Buffer %s → %s", (s, want) => {
    expect(mapBufferStatus(s)).toBe(want);
  });
  it("our status list equals the SQL CHECK list", () => {
    const sql = readFileSync(join(process.cwd(), "supabase/migrations/20261215120000_s_local_126_social_buffer.sql"), "utf8");
    const m = sql.match(/buffer_status text check \(buffer_status in \(([^)]*)\)\)/);
    expect(m?.[1]?.split(",").map((x) => x.trim().replace(/'/g, ""))).toEqual(["draft", "scheduled", "sent", "error", "removed"]);
  });
});
