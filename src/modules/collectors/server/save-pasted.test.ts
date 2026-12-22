import { describe, expect, it, vi } from "vitest";
import type { SaveWebSourceResult } from "@/modules/evidence/server";
import type { Db } from "./db";
import type { FirecrawlScrape } from "./firecrawl";
import { savePastedPage, type PastedPageDeps } from "./save-pasted";
import type { WaybackCopy } from "./wayback";

const URL_ = "https://events.example.no/events/unc-2027";
const LONG = "UNC2027 & NES2027 is the largest unmanned systems conference in the Nordics, held in Oslo. ".repeat(20);
const input = { url: URL_, tier: "primary" as const, isPrimaryPublisher: true, db: {} as Db };

const ok = (itemId: string, text = LONG, title: string | null = "Page"): SaveWebSourceResult => ({ ok: true, itemId, created: true, text, title });
const blocked: SaveWebSourceResult = { ok: false, message: "The site answered HTTP 403." };
const scrape = (text: string): FirecrawlScrape => ({ text, title: "UNC2027", language: "en", url: URL_, publishedAt: null, truncatedFromPages: null, credits: 1, costUsd: 0 });
const copy: WaybackCopy = { viewUrl: `https://web.archive.org/web/20261101000000/${URL_}`, capturedOn: "2026-11-01", title: "UNC2027 (Wayback Machine copy of 1 Nov 2026)", publisher: null, publishDate: null, language: "en", text: LONG };

function deps(over: Partial<PastedPageDeps> = {}): PastedPageDeps {
  return {
    saveWeb: vi.fn(async () => blocked),
    saveRendered: vi.fn(async (p: { url: string }) => ok(p.url.includes("web.archive.org") ? "archived" : "rendered")),
    firecrawl: () => ({ baseUrl: "https://fc.test", apiKey: "fc-test", pricePerCredit: 0 }),
    firecrawlOn: async () => true,
    scrape: vi.fn(async () => scrape(LONG)),
    wayback: vi.fn(async () => copy),
    client: async () => ({}) as Db,
    ...over,
  };
}

describe("savePastedPage (Add event: a pasted page with the radar's fallbacks)", () => {
  it("keeps our own fetch when it saved readable text (no Firecrawl, no Wayback)", async () => {
    const d = deps({ saveWeb: vi.fn(async () => ok("own")) });
    expect(await savePastedPage(input, d)).toMatchObject({ ok: true, itemId: "own" });
    expect(d.scrape).not.toHaveBeenCalled();
    expect(d.wayback).not.toHaveBeenCalled();
  });

  it("a refused address (malformed, private, blocked website) stays refused", async () => {
    const d = deps({ saveWeb: vi.fn(async () => ({ ok: false as const, message: "That is not a valid URL.", urlError: true })) });
    expect(await savePastedPage(input, d)).toMatchObject({ ok: false, urlError: true });
    expect(d.scrape).not.toHaveBeenCalled();
  });

  it("a 403 (bot check) is saved from a Firecrawl render at the page's own address", async () => {
    const d = deps();
    expect(await savePastedPage(input, d)).toMatchObject({ ok: true, itemId: "rendered" });
    expect(d.saveRendered).toHaveBeenCalledWith(expect.objectContaining({ url: URL_, title: "UNC2027", tier: "primary", isPrimaryPublisher: true }));
    expect(d.wayback).not.toHaveBeenCalled();
  });

  it("Firecrawl off or failing → the Wayback Machine copy at its archive address", async () => {
    for (const over of [{ firecrawl: () => null }, { firecrawlOn: async () => false }, { scrape: vi.fn(async () => { throw new Error("402 out of credits"); }) }, { scrape: vi.fn(async () => scrape("too short")) }]) {
      const d = deps(over);
      expect(await savePastedPage(input, d)).toMatchObject({ ok: true, itemId: "archived" });
    }
  });

  it("nothing works → our first error, with what was tried", async () => {
    const d = deps({ scrape: vi.fn(async () => { throw new Error("timeout"); }), wayback: vi.fn(async () => null) });
    const res = await savePastedPage(input, d);
    expect(res).toEqual({ ok: false, message: "The site answered HTTP 403. (Firecrawl: timeout; no Wayback Machine copy)" });
  });

  it("our fetch saved only unreadable text and Firecrawl fails → keeps ours, no archive copy", async () => {
    const d = deps({ saveWeb: vi.fn(async () => ok("own", "Please enable JavaScript")), firecrawl: () => null });
    expect(await savePastedPage(input, d)).toMatchObject({ ok: true, itemId: "own" });
    expect(d.wayback).not.toHaveBeenCalled();
  });
});
