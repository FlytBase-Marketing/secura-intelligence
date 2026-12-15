import { describe, expect, it } from "vitest";
import { detectMedia, isVideoType } from "./media";

const bytes = (...parts: Array<number[] | string>) => new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));

describe("creative files are recognised from their first bytes (S-local-124)", () => {
  it.each([
    ["jpeg", bytes([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"],
    ["png", bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png"],
    ["gif", bytes("GIF89a"), "image/gif"],
    ["webp", bytes("RIFF", [0, 0, 0, 0], "WEBP"), "image/webp"],
    ["mp4", bytes([0, 0, 0, 0x18], "ftypisom"), "video/mp4"],
    ["mov", bytes([0, 0, 0, 0x14], "ftypqt  "), "video/quicktime"],
    ["heic", bytes([0, 0, 0, 0x18], "ftypheic"), "image/heic"],
    ["webm", bytes([0x1a, 0x45, 0xdf, 0xa3]), "video/webm"],
  ] as const)("%s", (_n, b, mime) => {
    expect(detectMedia(b)?.mime).toBe(mime);
  });

  it("refuses anything else (PDF, text)", () => {
    expect(detectMedia(bytes("%PDF-1.7"))).toBeNull();
    expect(detectMedia(bytes("hello"))).toBeNull();
  });

  it("video types", () => {
    expect(isVideoType("video/mp4")).toBe(true);
    expect(isVideoType("image/png")).toBe(false);
  });
});
