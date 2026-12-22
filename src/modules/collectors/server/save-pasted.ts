import "server-only";
import { readability } from "@/modules/evidence";
import { saveRenderedWebSource, saveWebSource, type SaveWebSourceResult } from "@/modules/evidence/server";
import { createClient } from "@/shared/supabase/server";
import type { Db } from "./db";
import { firecrawlConfig, PDF_MAX_PAGES, scrapePage, type FirecrawlConfig, type FirecrawlScrape } from "./firecrawl";
import { waybackCopy, type WaybackCopy } from "./wayback";

type PastedPageInput = {
  url: string;
  tier: "primary" | "strong" | "weak";
  isPrimaryPublisher: boolean;
  /** A job passes the service-role client; a person's action leaves it out. */
  db?: Db;
};

/** The pieces this path calls, swappable in tests. */
export type PastedPageDeps = {
  saveWeb: typeof saveWebSource;
  saveRendered: typeof saveRenderedWebSource;
  firecrawl: () => FirecrawlConfig | null;
  firecrawlOn: (db: Db) => Promise<boolean>;
  scrape: (config: FirecrawlConfig, url: string) => Promise<FirecrawlScrape>;
  wayback: (url: string) => Promise<WaybackCopy | null>;
  client: () => Promise<Db>;
};

/** The `firecrawl` off switch (Settings). Unreadable → treated as on, like the radar's fallback; the error is logged. */
async function firecrawlSwitchOn(db: Db): Promise<boolean> {
  const { data, error } = await db.from("job_switch").select("enabled").eq("job", "firecrawl").maybeSingle();
  if (error) console.error("savePastedPage: firecrawl switch unreadable", error.message);
  return data?.enabled !== false;
}

const DEFAULT_DEPS: PastedPageDeps = {
  saveWeb: saveWebSource,
  saveRendered: saveRenderedWebSource,
  firecrawl: firecrawlConfig,
  firecrawlOn: firecrawlSwitchOn,
  scrape: (config, url) => scrapePage(config, url),
  wayback: waybackCopy,
  client: createClient,
};

/**
 * A page address a person pastes (Add event), saved with the radar's fallbacks (openAndSave): our own fetch first;
 * when the site refuses it (403 bot check, JavaScript only, timeout) or its text is unreadable, a Firecrawl render
 * saved at the page's own address; when that fails too, the Wayback Machine's closest copy at its archive address.
 * A malformed, private or blocked address is still refused, and the first error is kept when nothing works.
 */
export async function savePastedPage(input: PastedPageInput, deps: PastedPageDeps = DEFAULT_DEPS): Promise<SaveWebSourceResult> {
  const saved = await deps.saveWeb(input);
  if (saved.ok && readability(saved.text).readable) return saved;
  if (!saved.ok && saved.urlError) return saved;

  const db = input.db ?? (await deps.client());
  const save = { db, tier: input.tier, isPrimaryPublisher: input.isPrimaryPublisher };
  const notes: string[] = [];

  const fc = deps.firecrawl();
  if (fc && (await deps.firecrawlOn(db))) {
    try {
      const page = await deps.scrape(fc, input.url);
      if (page.text.trim().length >= 200) {
        const baseTitle = page.title ?? (saved.ok ? saved.title : null) ?? input.url;
        const title = page.truncatedFromPages ? `${baseTitle} (first ${PDF_MAX_PAGES} of ${page.truncatedFromPages} pages)` : baseTitle;
        const rendered = await deps.saveRendered({ ...save, url: page.url, title, publisher: null, publishDate: page.publishedAt ? page.publishedAt.slice(0, 10) : null, language: page.language, text: page.text });
        if (rendered.ok || rendered.urlError) return rendered;
        notes.push(`Firecrawl: ${rendered.message}`);
      } else notes.push("Firecrawl found too little text");
    } catch (err) {
      notes.push(`Firecrawl: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // Our fetch saved something, only unreadable: keep it rather than an archive copy.
  if (saved.ok) return saved;

  const copy = await deps.wayback(input.url);
  if (copy) {
    const archived = await deps.saveRendered({ ...save, url: copy.viewUrl, title: copy.title, publisher: copy.publisher, publishDate: copy.publishDate, language: copy.language, text: copy.text });
    if (archived.ok || archived.urlError) return archived;
    notes.push(`Wayback copy: ${archived.message}`);
  } else notes.push("no Wayback Machine copy");

  return { ok: false, message: `${saved.message} (${notes.join("; ")})` };
}
