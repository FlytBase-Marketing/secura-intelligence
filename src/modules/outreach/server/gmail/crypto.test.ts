import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/server-env", () => ({ serverEnv: { GMAIL_TOKEN_KEY: "test-key-that-is-long-enough-for-gmail-0123456789" } }));

const { connectState, decryptToken, encryptToken, readConnectState } = await import("./crypto");

describe("Gmail token encryption (decision 32)", () => {
  it("round-trips and never stores the plain token", () => {
    const enc = encryptToken("1//refresh-token");
    expect(enc).not.toContain("refresh-token");
    expect(decryptToken(enc)).toBe("1//refresh-token");
  });
  it("two encryptions of the same token differ (random IV)", () => {
    expect(encryptToken("t")).not.toBe(encryptToken("t"));
  });
  it("a tampered token is refused", () => {
    const [v, iv, tag, data] = encryptToken("t").split(".");
    expect(() => decryptToken([v, iv, tag, `${data}x`].join("."))).toThrow();
    expect(() => decryptToken("garbage")).toThrow("connect Gmail again");
  });
});

describe("Gmail connect state", () => {
  const now = Date.UTC(2026, 11, 15, 10);
  it("names the person and lasts 10 minutes", () => {
    const st = connectState("u-1", now);
    expect(readConnectState(st, now + 60_000)).toBe("u-1");
    expect(readConnectState(st, now + 11 * 60_000)).toBeNull();
  });
  it("refuses a forged or edited state", () => {
    const st = connectState("u-1", now);
    expect(readConnectState(st.replace("u-1", "u-2"), now)).toBeNull();
    expect(readConnectState("u-1.123.abc", now)).toBeNull();
  });
});
