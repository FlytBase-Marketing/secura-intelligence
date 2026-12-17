// Signed-in render smoke test against a running dev server (as seed-bot): every main page must return 200 with no error markers,
// then (P6d) an overflow pass in a real browser: no page may scroll sideways and no text may leave its box, at 1440 and 390 px wide.
// Usage: npm run smoke:render (SMOKE_BASE=http://localhost:3001). SMOKE_SKIP_OVERFLOW=1 skips the browser pass.
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { SEED_PASSWORD } from "../seed/lib";

const BASE = process.env.SMOKE_BASE ?? "http://localhost:3001";
const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split(".")[0];

async function main() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  // seed-bot, else (after a dev data reset) the DB-test approver (tests/db/helpers.ts).
  let { data, error } = await db.auth.signInWithPassword({ email: "seed-bot@flytbase.com", password: SEED_PASSWORD });
  if (error || !data.session) {
    const password = `${createHash("sha256").update("secura-p3-db-tests:approver").digest("hex").slice(0, 24)}Aa1!`;
    ({ data, error } = await db.auth.signInWithPassword({ email: "p3-test-approver@flytbase.com", password }));
    if (!error) console.log("signed in as p3-test-approver (no seed-bot)");
  }
  if (error || !data.session) throw error ?? new Error("no session");
  // @supabase/ssr cookie format: "base64-" + base64url(JSON session), chunked at 3180 chars.
  const value = "base64-" + Buffer.from(JSON.stringify(data.session)).toString("base64url");
  const name = `sb-${ref}-auth-token`;
  const chunks = value.match(/.{1,3180}/g) ?? [];
  const cookie = chunks.length === 1 ? `${name}=${chunks[0]}` : chunks.map((c, i) => `${name}.${i}=${c}`).join("; ");

  const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const acct = (await svc.from("account").select("id").ilike("canonical_name", "Hampshire & Isle of Wight%").limit(1).single()).data?.id;
  const claim = (await svc.from("claim").select("id").eq("claim_type", "stage").limit(1).single()).data?.id;
  const person = (await svc.from("person").select("id").eq("full_name", "Chris Stagg").is("merged_into_id", null).limit(1).single()).data?.id;
  const item = (await svc.from("source_item").select("id").ilike("title", "Drones strengthening city centre policing%").limit(1).single()).data?.id;
  // V7-6 Events: an edition with the most people recorded, and its series.
  const edition = (await svc.from("event_appearance").select("edition_id").limit(1).single()).data?.edition_id ?? (await svc.from("event_edition").select("id").limit(1).single()).data?.id;
  const series = edition ? (await svc.from("event_edition").select("series_id").eq("id", edition).single()).data?.series_id : undefined;

  let bad = 0;
  const paths = ["/dashboard", "/todo", "/todo?show=match", "/todo?show=check", "/pages", "/accounts", "/accounts?view=all", "/accounts?view=flytforce", "/accounts?view=tier1&stage=pilot", `/accounts/${acct}`, `/accounts/${acct}/contacts`, `/accounts/${acct}/activity`, `/accounts/${acct}/activity?type=stage`, `/accounts/${acct}/procurement`, `/accounts/${acct}/sources`, `/accounts/${acct}/history`, `/accounts/${acct}/kundli`, `/accounts/${acct}/review`, `/claims/${claim}`, `/pages/${item}`, "/leads", "/champions", "/champions?status=lost", `/people/${person}`, "/contacts", "/contacts?view=champions&status=none", `/contacts/${person}`, `/contacts/${person}/activity`, `/contacts/${person}/history`, "/blocked", "/blocked?strength=never", "/todo?show=came-back", "/todo?show=all", "/todo?show=new-agencies", "/todo?show=unassigned", "/accounts?showBlocked=1", "/accounts?crm=flytforce", "/champions?showCrm=1", "/todo?showCrm=1", "/imports/research", "/imports/universe", "/briefs", "/leads?show=all", "/leads?view=board", "/leads?view=one_step_away", "/leads?view=disqualified&tier=1", "/research", "/research?show=watches", "/research?show=hidden", "/research?show=runs", "/research?show=ask", "/inbox", "/researcher", "/accounts?view=new&sort=added", "/tenders", "/tenders?lane=awarded", "/tenders?tab=bids", "/events", "/events/communities", `/events/series/${series}`, `/events/${edition}`, `/events/${edition}/programme`, `/events/${edition}/exhibitors`, `/events/${edition}/attendees`, `/events/${edition}/attendees?view=champions`, `/events/${edition}/meetings`, `/events/${edition}/outcome`, "/waivers", "/waivers?filter=expiring", "/settings/profile", "/settings/members", "/settings/imports", "/settings/data-sources", "/settings/scoring", "/settings/rank-lists", "/settings/ai", "/settings/ai/logs", "/settings/ai/prompts", "/settings/ai/skills", "/settings/ai/monitoring", "/settings/audit", "/settings/jobs", "/settings/rules", "/reports", "/reports?tab=quality", "/reports?tab=ai", "/inbox?origin=ai", `/accounts/${acct}/review?origin=ai`, "/settings/integrations", "/settings/compliance", "/signals", "/signals?view=priority", "/signals?view=money", "/signals?view=bids", "/signals?review=pending_review", "/review", "/review?tab=match", "/review?tab=errors", "/review?tab=came-back", "/review?tab=by-hand", "/review?tab=auto", "/review?tab=events", "/review?tab=checks", "/review?tab=checks&check=dock_maker_unknown", "/add-page", "/settings/sources", "/settings/sources/new", "/settings/ai/features", "/partners", "/partners?type=reseller&region=Europe", "/partners?source=both", /* S-local-107: All | DFR | SSP tabs */ "/dashboard?seg=dfr", "/dashboard?seg=ssp", "/accounts?seg=ssp", "/accounts?seg=dfr&view=all", "/leads?seg=ssp", "/leads?view=board&seg=ssp", "/contacts?seg=ssp", "/signals?seg=ssp", "/signals?seg=dfr&view=priority", "/markets", "/markets?seg=ssp", "/events?seg=ssp", "/events?seg=dfr"];
  // Outreach tracker (owner decision 32, O1 step 4).
  paths.push("/settings/email", "/outreach", "/outreach?type=public_safety", "/outreach/tasks", "/outreach/activity", "/outreach/activity?days=90&view=touches", "/outreach/map", "/outreach/accounts", "/outreach/accounts?status=not_contacted", `/accounts/${acct}/outreach`);
  // V7-5 Markets and Countries.
  paths.push("/markets", "/markets?view=all", "/markets/reports", "/countries/BE", "/countries/BE/procurement", "/countries/BE/flight-rules", "/countries/BE/market", "/countries/BE/sources", "/countries/NO", "/countries/NO/market", "/countries/AD");
  // S-local-58 Partners: one partner record.
  const partner = (await svc.from("partner").select("id").order("created_at").limit(1).maybeSingle()).data?.id;
  if (partner) paths.push(`/partners/${partner}`);
  paths.push("/social", "/social?view=calendar", "/social?view=calendar&month=2027-01"); // Social Calendar (S-local-124)
  // Event research: only where the events database keys are set (the section is hidden otherwise).
  if (process.env.EVENTS_DB_URL && process.env.EVENTS_DB_KEY) paths.push("/event-research", "/event-research?tab=calendar", "/event-research?tab=security-drone", "/event-research?tab=table", "/event-research?object=org&sort=type&dir=asc", "/event-research?object=attendance&q=police", "/event-research?object=dock_user&page=2");
  // SMOKE_ONLY=/settings,/accounts?x=1 limits the run to those paths (debugging one page).
  const only = (process.env.SMOKE_ONLY ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  // The Researcher with its panel open, and a stored conversation rendered (audit 1 Nov 2026).
  const thread = (await svc.from("chat_thread").select("id").order("last_message_at", { ascending: false }).limit(1).maybeSingle()).data?.id;
  paths.push("/inbox#researcher-panel");
  if (thread) paths.push(`/researcher?c=${thread}`);
  // SMOKE_EXTRA=/accounts/<id>,/x adds pages that are not in the list (one-off checks of a record).
  for (const extra of (process.env.SMOKE_EXTRA ?? "").split(",").map((x) => x.trim()).filter(Boolean)) paths.push(extra);
  const selected = only.length ? paths.filter((p) => only.some((o) => p.startsWith(o))) : paths;
  // Old queue routes must redirect into the To do inbox.
  for (const [from, to] of [["/resolve", "/todo"], ["/settings", "/settings/ai"], ["/settings/ladders", "/settings/rank-lists"], ["/settings/registers", "/settings/data-sources"], ["/pending-review", "/review?tab=auto"]] as const) {
    const r = await fetch(BASE + from, { headers: { cookie }, redirect: "manual" });
    const loc = r.headers.get("location") ?? "";
    let ok = r.status >= 300 && r.status < 400 && loc.includes(to);
    // A redirect that happens while the page streams (it reads the query) is sent in the body.
    let via = loc;
    if (!ok && r.status === 200) {
      const body = await r.text();
      const m = body.match(/NEXT_REDIRECT;[a-z]+;([^;"\\]+)/) ?? body.match(/http-equiv="refresh" content="\d+;url=([^"]+)"/);
      if (m?.[1]?.includes(to)) { ok = true; via = `${m[1]} (streamed)`; }
    }
    if (!ok) bad++;
    console.log(`${ok ? "OK  " : "FAIL"} ${r.status} ${from} → ${via || "(no redirect)"}`);
  }
  for (const p of selected) {
    // After a dev data reset the seeded records are gone: those pages are skipped, not failed.
    if (p.includes("undefined")) {
      console.log(`SKIP ${p} (seed record missing)`);
      continue;
    }
    const res = await fetch(BASE + p, { headers: { cookie }, redirect: "manual" });
    const html = await res.text();
    const markers = ["Blade:", "Unhandled Runtime Error", "Application error", "__next_error__", "Something went wrong", "This page couldn’t load", "Could not load"].filter((m) => html.includes(m));
    const ok = res.status === 200 && markers.length === 0;
    if (!ok) bad++;
    console.log(`${ok ? "OK  " : "FAIL"} ${res.status} ${p}${markers.length ? "  markers: " + markers.join(", ") : ""}`);
  }
  if (claim) {
    const probe = await (await fetch(BASE + `/claims/${claim}`, { headers: { cookie } })).text();
    console.log("fact page content:", ["What would make this proven", "Agrees", "Follow-up"].map((t) => `${t}=${probe.includes(t)}`).join(" "));
  }
  if (acct) {
    const acctHtml = await (await fetch(BASE + `/accounts/${acct}`, { headers: { cookie } })).text();
    console.log("account page content:", ["Hampshire &amp; Isle of Wight", "Chris Stagg", "Score"].map((t) => `${t}=${acctHtml.includes(t)}`).join(" "));
  }
  const todoHtml = await (await fetch(BASE + "/todo?show=all", { headers: { cookie } })).text();
  console.log("to do page content:", ["Agencies with changes", "New agencies", "Unassigned pages", "All items", "Read new pages"].map((t) => `${t}=${todoHtml.includes(t)}`).join(" "));
  if (process.env.SMOKE_SKIP_OVERFLOW !== "1") bad += await overflowPass(selected.filter((p) => !p.includes("undefined")), cookie);
  process.exit(bad ? 1 : 0);
}

// ---------------------------------------------------------------------------
// Overflow guard (P6d): text must never leave its component.
// ---------------------------------------------------------------------------

const WIDTHS = [1440, 390] as const;

/** The bits of Playwright this pass uses (loaded at run time, so a missing install fails with a clear message). */
type PwPage = {
  goto(url: string, opts: { waitUntil: "networkidle" | "load"; timeout: number }): Promise<unknown>;
  setViewportSize(size: { width: number; height: number }): Promise<void>;
  waitForTimeout(ms: number): Promise<void>;
  evaluate(expression: string): Promise<unknown>;
  keyboard: { press(key: string): Promise<void> };
  close(): Promise<void>;
};
type PwContext = {
  addCookies(cookies: { name: string; value: string; url: string }[]): Promise<void>;
  newPage(): Promise<PwPage>;
};
type PwBrowser = { newContext(opts: { viewport: { width: number; height: number } }): Promise<PwContext>; close(): Promise<void> };
type PwChromium = { launch(opts: { headless: boolean }): Promise<PwBrowser> };

async function loadChromium(): Promise<PwChromium | null> {
  for (const name of ["playwright", "@playwright/test"]) {
    try {
      const mod = (await import(/* @vite-ignore */ name)) as { chromium?: PwChromium; default?: { chromium?: PwChromium } };
      const chromium = mod.chromium ?? mod.default?.chromium;
      if (chromium) return chromium;
    } catch {
      // try the next package name
    }
  }
  return null;
}

type Offender = { tag: string; text: string; where: string };
type OverflowResult = { pageScroll: number; viewport: number; offenders: Offender[] };

/**
 * Runs in the page (kept as plain JS text: tsx's name helpers do not exist in
 * the browser). Horizontal page scroll, plus every element whose content is
 * wider than its box while overflow-x is visible (so it spills). Skips
 * scroll/clip containers and everything inside them, <pre>, tables inside a
 * scroll container, icons (svg), textless parts inside aria-hidden decoration
 * (a checked Switch thumb) and elements that are not drawn. Reports only
 * the innermost spilling elements (a parent spills because its child does).
 */
const MEASURE_OVERFLOW = `(() => {
  const skip = new Set(["PRE","SCRIPT","STYLE","NOSCRIPT","TEMPLATE","IMG","VIDEO","CANVAS","IFRAME"]);
  const clips = (v) => v === "auto" || v === "scroll" || v === "hidden" || v === "clip";
  const insideClip = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (p.tagName === "PRE" || clips(getComputedStyle(p).overflowX)) return true;
    }
    return false;
  };
  const found = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (!(el instanceof HTMLElement)) continue;
    if (skip.has(el.tagName) || el.closest("svg, pre")) continue;
    if (el.clientWidth === 0 && el.clientHeight === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || clips(cs.overflowX)) continue;
    if (el.scrollWidth <= el.clientWidth + 1) continue;
    if (insideClip(el)) continue;
    // Decorative parts hidden from assistive tech with no words in them (e.g. a
    // checked Blade Switch thumb sliding inside its track) cannot cut text off.
    if (!(el.innerText || el.textContent || "").trim() && el.closest('[aria-hidden="true"]')) continue;
    found.push(el);
  }
  const innermost = found.filter((el) => !found.some((o) => o !== el && el.contains(o)));
  return {
    pageScroll: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    offenders: innermost.map((el) => ({
      tag: el.tagName.toLowerCase(),
      text: (el.innerText || el.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 60),
      // The opening tag and the nearest ancestor with an accessible name, so the spill can be found.
      where: el.outerHTML.slice(0, el.outerHTML.indexOf(">") + 1).slice(0, 160)
        + " in " + ((el.closest("[aria-label],[role],section,table,form") || el.parentElement)?.outerHTML.slice(0, 120) ?? ""),
    })),
  };
})()`;

async function overflowPass(paths: string[], cookieHeader: string): Promise<number> {
  const chromium = await loadChromium();
  if (!chromium) {
    console.log("FAIL overflow pass: Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium");
    return 1;
  }
  let browser: PwBrowser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch (e) {
    console.log(`FAIL overflow pass: could not start Chromium (${e instanceof Error ? e.message.split("\n")[0] : String(e)}). Run: npx playwright install chromium`);
    return 1;
  }
  let bad = 0;
  try {
    const context = await browser.newContext({ viewport: { width: WIDTHS[0], height: 900 } });
    await context.addCookies(
      cookieHeader.split("; ").map((pair) => {
        const i = pair.indexOf("=");
        return { name: pair.slice(0, i), value: pair.slice(i + 1), url: BASE };
      }),
    );
    const page = await context.newPage();
    for (const p of paths) {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        try {
          await page.goto(BASE + p, { waitUntil: "networkidle", timeout: 45_000 });
        } catch {
          await page.waitForTimeout(500); // streaming pages can keep a connection open; measure what is there
        }
        await page.waitForTimeout(300); // let Blade finish layout
        // "#researcher-panel": open the Researcher side panel (Ctrl+J) and measure with it open.
        if (p.endsWith("#researcher-panel")) {
          await page.keyboard.press("Control+j");
          await page.waitForTimeout(900);
        }
        const r = (await page.evaluate(MEASURE_OVERFLOW)) as OverflowResult;
        // P12: a section that fails in the browser shows its error boundary ("Could not load …") only after hydration,
        // so the server HTML check above cannot see it. Read the rendered text too.
        const shown = String(await page.evaluate("document.body.innerText"));
        const broken = ["Could not load", "This page could not load", "Something went wrong"].filter((m) => shown.includes(m));
        if (broken.length) console.log(`FAIL rendered ${width}px ${p}  shows: ${broken.join(", ")}`);
        const scrolls = r.pageScroll > r.viewport + 1;
        const ok = !scrolls && r.offenders.length === 0 && broken.length === 0;
        if (!ok) bad++;
        const detail = [
          scrolls ? `page scrolls sideways (${r.pageScroll} > ${r.viewport})` : null,
          r.offenders.length ? `${r.offenders.length} element(s) spill: ${r.offenders.slice(0, 5).map((o) => `<${o.tag}> "${o.text}" at ${o.where}`).join(" | ")}` : null,
        ].filter(Boolean).join("; ");
        console.log(`${ok ? "OK  " : "FAIL"} overflow ${width}px ${p}${detail ? "  " + detail : ""}`);
      }
    }
    await page.close();
  } finally {
    await browser.close();
  }
  return bad;
}
main().catch((e) => { console.error(e); process.exit(1); });
