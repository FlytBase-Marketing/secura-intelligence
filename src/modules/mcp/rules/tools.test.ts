import { describe, expect, it } from "vitest";
import { RADAR_TOOLS, SKILL_WRITE_TOOLS, WRITE_TOOLS } from "@/modules/researcher";
import { absoluteLinks, MCP_NEVER, MCP_OUTREACH_WRITE_TOOLS, MCP_TOOLS } from "./tools";

describe("MCP tools", () => {
  it("offer no radar, skill-write or record-change tool", () => {
    const forbidden = new Set<string>([...RADAR_TOOLS, ...SKILL_WRITE_TOOLS, ...WRITE_TOOLS, "read_page", "translate_page"]);
    for (const name of MCP_TOOLS) expect(forbidden.has(name), name).toBe(false);
  });
  it("the never-list catches every radar, skill-write and record-change tool", () => {
    for (const name of [...RADAR_TOOLS, ...SKILL_WRITE_TOOLS, ...WRITE_TOOLS, "read_page", "translate_page"]) expect(MCP_NEVER.test(name), name).toBe(true);
    for (const name of MCP_TOOLS) expect(MCP_NEVER.test(name), name).toBe(false);
  });
  it("the only writes are the outreach tools (decision 32), all named outreach_*", () => {
    for (const name of MCP_OUTREACH_WRITE_TOOLS) expect(name.startsWith("outreach_"), name).toBe(true);
    expect(MCP_OUTREACH_WRITE_TOOLS).not.toContain("outreach_send_email");
  });
  it("names are unique", () => {
    expect(new Set(MCP_TOOLS).size).toBe(MCP_TOOLS.length);
  });
});

describe("absoluteLinks", () => {
  it("turns app links into full addresses and leaves the rest", () => {
    const out = absoluteLinks(
      { links: [{ label: "Open", href: "/accounts/1" }], rows: [{ href: "/pages/2", url: "https://politie.be/x", name: "/not-a-link" }], href: "//evil" },
      "https://app.example/",
    );
    expect(out).toEqual({
      links: [{ label: "Open", href: "https://app.example/accounts/1" }],
      rows: [{ href: "https://app.example/pages/2", url: "https://politie.be/x", name: "/not-a-link" }],
      href: "//evil",
    });
  });
});
