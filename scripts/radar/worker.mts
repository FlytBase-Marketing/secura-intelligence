/**
 * The radar worker (owner decision 20, 12 Nov 2026): keeps every source running on its schedule.
 *
 *   npm run radar                                   all lanes, all countries, until Ctrl-C
 *   npm run radar -- --country BE                    one country
 *   npm run radar -- --lanes news,reading            some lanes (news · web · registers · reading · accepting · indexing · scoring · crm · crmcalls · checks · changes · aitext · aiquality · aidrift · gmail)
 *   npm run radar -- --once --lanes news --limit 5   run the first 5 due feeds of each lane once, then stop
 *   npm run radar -- --no-upkeep                     skip creating / refreshing watches at start
 *   npm run radar -- --upkeep-now                    run upkeep at start even if it ran in the last 24 h
 *
 * Lanes run side by side, one feed at a time each:
 *   news       account watches (Google News), country news searches, newsroom feeds
 *   web        per-account web searches (Firecrawl)
 *   registers  TED, OCDS and FAA
 *   reading    the AI page reader over new pages (runExtractJob), so fetching never waits on the AI
 *   accepting  Auto-accept (owner decision 23, S-local-51): checked AI suggestions, names and MQLs accepted as the
 *              Auto-accept user every 10 minutes (runAutoAcceptJob; its switches and job lock apply), Keep / Undo per account
 *   indexing   the Researcher's search index (owner decision 22): new facts, accounts, contacts… every 10 minutes (saved pages only on request, owner 18 Nov 2026)
 *   crmcalls   FlytForce calls, meetings and deal notes (never emails) saved as Primary sources once a day, job
 *              "crm_calls" (owner decision 19 Nov 2026, S-local-82); the reading lane then reads them like pages
 *   checks     the nightly data checks (S-local-65): once per 24 h, job "data_checks"; results in the Review queue › Data quality
 *   changes    detect_changes (stage-move signals, account History, notifications, stored priority): right after each
 *              account_scoring run, else every `jobCadenceHours.detectChanges` (24) h
 *   translating text_translate (S-local-70: English for contact titles, country facts, proofs, suggestions): hourly
 *   aitext     ai_text (AI summary lines whose accepted facts changed): every `jobCadenceHours.aiText` (6) h
 *   aiquality  ai_quality (70% acceptance and undo-rate auto-pause, FR-AIC-10): every `jobCadenceHours.aiQuality` (24) h
 *   aidrift    ai_drift (the live reader prompt re-runs the test set, PRD 15.2): every `jobCadenceHours.aiDrift` (720) h
 * Switches (remediation plan Phase 2): the 'radar' job switch pauses every lane; 'feeds' pauses the feed lanes and
 * 'feed_<lane>' skips that lane's feeds without a run row; a scheduled job's own switch is read before job_begin, and
 * job_begin (through withJob, @/shared/jobs) runs the work only on outcome 'started'. A paused lane naps 5 minutes.
 * Which feeds are due, in what order and how many searches each runs come from collectors/server/radar.ts and
 * `rule_version 'radar'`. Every run goes through runFeed: switches, cooldown, lock, budgets and back-off apply.
 * Upkeep (watches for new accounts, refreshed template searches, TED feeds) runs at start and every 24 h.
 * A heartbeat row (job_run, job "radar") is written every 5 minutes. Ctrl-C finishes the current runs and stops.
 */
import { selectAll } from "@/shared/paging";
import { jobDb } from "@/modules/collectors/server/db";
import { applyRadarPace, laneWaitMs, loadRadarParams, radarDueLists, radarHeartbeat, runRadarFeed, type DueFeed, type RadarLane } from "@/modules/collectors/server/radar";
import { ensureAccountWatches, ensureCountryNewsFeeds, ensureRegisterFeeds, ensureSiteWatches } from "@/modules/collectors/server/watches";
import { TED_COUNTRIES } from "@/modules/collectors/rules/geography";
import { runAutoAcceptJob, runExtractJob } from "@/modules/extraction/server";
import { runSearchIndex } from "@/modules/search/server";
import { scoreAllAccountsJob } from "@/modules/accounts/server";
import { CRM_CALLS_JOB, listCrmSystems, runCrmRecordsSync, runCrmSync } from "@/modules/crm/server";
import { jobFor } from "@/modules/crm";
import { DATA_CHECKS_JOB, runDataChecksJob } from "@/modules/checks/server";
import type { RadarParams } from "@/modules/collectors/rules/radar";
import { postSlackAlert } from "@/shared/slack";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/shared/db/types";
import { publicEnv } from "@/shared/env";
import { serverEnv } from "@/shared/server-env";
import { AUTO_ACCEPT_EMAIL, readSnapshot } from "@/modules/extraction/server";
import { runEventsRadar, type EventsRadarTools } from "@/modules/events/server";
import { firecrawlConfig, webSearch } from "@/modules/collectors/server/firecrawl";
import { openAndSave, type SaveContext } from "@/modules/collectors/server/save";
import { sleep } from "@/modules/collectors/server/db";
import { activeRunIds, finishActiveRuns, jobsSwitchedOff, lastSucceededAt, withJob } from "@/shared/jobs";
import { scheduledJobDue } from "@/modules/collectors/rules/radar";
import { DETECT_CHANGES_JOB, runDetectChangesJob } from "@/modules/recommendations/server";
import { GMAIL_SYNC_JOB, runGmailSync } from "@/modules/outreach/server";
import { AI_DRIFT_JOB, AI_QUALITY_JOB, AI_TEXT_JOB, TEXT_TRANSLATE_JOB, runAiQualityJob, runAiTextJob, runDriftJob, runTextTranslateJob } from "@/modules/extraction/server";

type Lane = RadarLane | "reading" | "accepting" | "indexing" | "scoring" | "crm" | "crmcalls" | "checks" | "changes" | "aitext" | "aiquality" | "aidrift" | "translating" | "events" | "gmail";
const ALL_LANES: Lane[] = ["news", "web", "registers", "reading", "accepting", "indexing", "scoring", "crm", "crmcalls", "checks", "changes", "aitext", "aiquality", "aidrift", "events", "gmail"];

function flag(name: string): string | null {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return null;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : "true";
}

const once = flag("once") === "true";
const country = flag("country")?.toUpperCase() ?? null;
const limit = flag("limit") ? Number(flag("limit")) : null;
const lanes = (flag("lanes")?.split(",").map((l) => l.trim()) ?? ALL_LANES).filter((l): l is Lane => (ALL_LANES as string[]).includes(l));
const upkeepOn = flag("no-upkeep") !== "true";
const upkeepNow = flag("upkeep-now") === "true";

const LIST_TTL_MS = 10 * 60_000;
const IDLE_MS = 60_000;
/** A feed lane with nothing due looks again after this long (each look reads the feed list). */
const EMPTY_MS = 5 * 60_000;
const HEARTBEAT_MS = 5 * 60_000;
const UPKEEP_MS = 24 * 60 * 60_000;

const db = jobDb();
let stopping = false;
const stats = Object.fromEntries(ALL_LANES.map((l) => [l, { runs: 0, saved: 0, failed: 0 }])) as Record<Lane, { runs: number; saved: number; failed: number }>;
/** What each lane's "saved" count means in the heartbeat and the last line. */
const SAVED_WORD: Partial<Record<Lane, string>> = { reading: "pages read", accepting: "accepted", indexing: "indexed", scoring: "scored", crm: "CRM records", crmcalls: "calls and notes saved", checks: "issues found", changes: "changes + notifications", aitext: "texts written", aiquality: "paused", aidrift: "drift alerts", translating: "texts translated", events: "event pages saved" };

const stamp = () => new Date().toISOString().slice(11, 19);
const log = (lane: string, msg: string) => console.log(`${stamp()} ${lane.padEnd(9)} ${msg}`);

// ---- Alerts (owner decision 25): the radar runs on one laptop, so a stall must be loud, not silent.
const ALERT_EVERY_MS = 6 * 60 * 60_000;
const STALL_MS = 6 * 60 * 60_000;
const startedAt = Date.now();
const lastAlert = new Map<string, number>();
/** Posts to Slack at most once every 6 hours per key; always logs. */
async function alert(key: string, text: string): Promise<void> {
  log("alert", text);
  const prev = lastAlert.get(key) ?? 0;
  if (Date.now() - prev < ALERT_EVERY_MS) return;
  lastAlert.set(key, Date.now());
  await postSlackAlert(`Radar: ${text}`);
}
let lastSavedAt = startedAt;
let lastReadAt = startedAt;

/** Sleeps, waking early when the worker is stopping. */
async function nap(ms: number): Promise<void> {
  const end = Date.now() + ms;
  while (!stopping && Date.now() < end) await new Promise((r) => setTimeout(r, Math.min(1000, end - Date.now())));
}

// ---- Switches (remediation plan Phase 2): read at most once a minute, shared by the lanes.
const SWITCH_TTL_MS = 60_000;
let switchCache: { at: number; off: Promise<Set<string>> } | null = null;
function switchesOff(): Promise<Set<string>> {
  if (!switchCache || Date.now() - switchCache.at > SWITCH_TTL_MS) {
    const off = jobsSwitchedOff(db).catch((e: unknown) => {
      log("radar", `job switches not read: ${e instanceof Error ? e.message : String(e)}`);
      return new Set<string>();
    });
    switchCache = { at: Date.now(), off };
  }
  return switchCache.off;
}
const pausedSaid = new Map<string, string>();
/** Logs a pause line once per lane until it changes. */
function sayPaused(lane: string, why: string | null): void {
  if (why === null) {
    if (pausedSaid.has(lane)) log(lane, "switched back on");
    pausedSaid.delete(lane);
  } else if (pausedSaid.get(lane) !== why) {
    pausedSaid.set(lane, why);
    log(lane, `paused: ${why}`);
  }
}
/**
 * The 'radar' job switch stops every lane (and 'feeds' the feed lanes). True = paused: the lane has napped
 * (or, with --once, should stop) and must not run anything this turn.
 */
async function lanePaused(lane: Lane): Promise<boolean> {
  const off = await switchesOff();
  const why = off.has("radar") ? "the radar job is switched off" : (lane === "news" || lane === "web" || lane === "registers") && off.has("feeds") ? "all feeds are switched off" : null;
  sayPaused(lane, why);
  if (!why) return false;
  if (!once) await nap(EMPTY_MS);
  return true;
}

// One due-list build shared by the lanes, at most every 10 minutes (about 25 reads over 23,000 feeds).
let params: RadarParams;
let lists: { at: number; data: Promise<Record<RadarLane, DueFeed[]>> } | null = null;
function dueLists(force = false): Promise<Record<RadarLane, DueFeed[]>> {
  if (force || !lists || Date.now() - lists.at > LIST_TTL_MS) {
    lists = { at: Date.now(), data: (async () => {
      params = await loadRadarParams(db);
      applyRadarPace(params);
      return radarDueLists(params, { country }, db);
    })() };
  }
  return lists.data;
}

async function feedLane(lane: RadarLane): Promise<void> {
  let queue: DueFeed[] = [];
  let builtAt = 0;
  // A feed whose lane switch ('feed_<lane>') is off is left out without a run (before: thousands of 'skipped' rows).
  const runnable = (f: DueFeed, off: Set<string>) => !f.feedLane || !off.has(`feed_${f.feedLane}`);
  while (!stopping) {
    if (await lanePaused(lane)) {
      if (once) break;
      continue;
    }
    if (queue.length === 0 || Date.now() - builtAt > LIST_TTL_MS) {
      if (once && builtAt) break;
      // The first build is shared by the lanes; later ones are fresh, so feeds just run are no longer due.
      let all: Record<RadarLane, DueFeed[]>;
      try {
        all = await dueLists(builtAt > 0);
      } catch (err) {
        // Remediation plan Phase 6: a bad 'radar' rule row now throws instead of running on the defaults in silence.
        lists = null;
        await alert("due-lists", `the ${lane} lane could not build its due list: ${err instanceof Error ? err.message : String(err)}`);
        if (once) break;
        await nap(EMPTY_MS);
        continue;
      }
      const off = await switchesOff();
      const due = all[lane];
      queue = due.filter((f) => runnable(f, off)).slice(0, once && limit ? limit : undefined);
      if (due.length > 0 && queue.length === 0) log(lane, `${due.length} due, but their lane is switched off (${[...new Set(due.map((f) => `feed_${f.feedLane}`))].join(", ")})`);
      builtAt = Date.now();
      if (queue.length === 0) {
        if (once) {
          log(lane, "nothing due");
          break;
        }
        await nap(EMPTY_MS);
        continue;
      }
      log(lane, `${queue.length} due${country ? ` in ${country}` : ""}`);
    }
    // A paused provider (after a 429) would only fail the next runs: wait for it, then carry on with the same queue.
    const wait = laneWaitMs(lane);
    if (wait > 0) {
      log(lane, `provider paused after a block, waiting ${Math.ceil(wait / 1000)} s`);
      await nap(wait);
      continue;
    }
    const item = queue.shift();
    if (!item) continue;
    // A lane switched off while its queue was built: drop that lane's feeds from the queue, run none of them.
    const offNow = await switchesOff();
    if (!runnable(item, offNow)) {
      const before = queue.length + 1;
      queue = queue.filter((f) => runnable(f, offNow));
      log(lane, `feed_${item.feedLane} switched off: ${before - queue.length} feeds left out`);
      continue;
    }
    try {
      const r = await runRadarFeed(item, params, db);
      stats[lane].runs += 1;
      stats[lane].saved += r.saved;
      if (r.saved > 0) lastSavedAt = Date.now();
      if (/no credits/i.test(r.message)) await alert("firecrawl-credits", "Firecrawl has no credits left; web searches are paused for an hour at a time.");
      if (r.status === "failed") stats[lane].failed += 1;
      log(lane, `${item.name} [${item.band}${item.maxQueries ? `, ${item.maxQueries} searches` : ""}] ${r.status === "skipped" ? `skipped: ${r.message}` : r.message}`);
    } catch (err) {
      stats[lane].failed += 1;
      log(lane, `${item.name}: ${err instanceof Error ? err.message : String(err)}`);
      await nap(30_000);
    }
  }
}

async function readingLane(): Promise<void> {
  let failedInARow = 0;
  while (!stopping) {
    if (await lanePaused("reading")) {
      if (once) break;
      continue;
    }
    try {
      const r = await runExtractJob({ trigger: "job" });
      if (r.outcome === "succeeded" || r.outcome === "failed") {
        stats.reading.runs += 1;
        stats.reading.saved += r.pages;
        if (r.outcome === "failed") stats.reading.failed += 1;
        log("reading", r.message);
        if (once) break;
        // A page read, or nothing waiting, both count as healthy.
        if (r.outcome === "succeeded" && (r.pages === 0 || r.pages > r.failures.length)) {
          lastReadAt = Date.now();
          failedInARow = 0;
        }
        // Every page in the job failed (the AI proxy down, the model refusing): wait instead of looping on them.
        if (r.outcome === "failed") {
          failedInARow += 1;
          if (failedInARow >= 3) await alert("reader-failing", `the AI reader failed ${failedInARow} jobs in a row (${r.failures[0] ?? r.message}). Is the AI proxy running?`);
          await nap(5 * IDLE_MS);
          continue;
        }
        if (r.pages === 0) await nap(IDLE_MS);
      } else {
        log("reading", `${r.outcome}: ${r.message}`);
        if (once) break;
        await nap(r.outcome === "already_running" ? IDLE_MS : 5 * IDLE_MS);
      }
    } catch (err) {
      log("reading", err instanceof Error ? err.message : String(err));
      if (once) break;
      await nap(IDLE_MS);
    }
  }
}

/** Auto-accept right after reading (owner decision 23): its own job lock and switches; every 10 minutes. */
async function acceptingLane(): Promise<void> {
  while (!stopping) {
    if (await lanePaused("accepting")) {
      if (once) break;
      continue;
    }
    // Owner, 19 Nov 2026 ("why only every 10 minutes"): while a run still finds work, the next starts after 30 s;
    // the 10-minute wait is only for a run that found nothing (or failed).
    let didWork = false;
    try {
      // Owner, 19 Nov 2026: "go faster": 100 accounts and 200 names per run (was 25 and 50).
      const r = await runAutoAcceptJob({ trigger: "job", country, maxAccounts: 100, maxNames: 200 });
      if (r.outcome === "succeeded" || r.outcome === "failed") {
        stats.accepting.runs += 1;
        const saved = r.totals.facts + r.totals.names + r.totals.contacts + r.totals.jobChecks + r.totals.mqls;
        stats.accepting.saved += saved;
        if (r.outcome === "failed") stats.accepting.failed += 1;
        didWork = r.outcome === "succeeded" && saved > 0;
      }
      log("accepting", `${r.outcome}: ${r.message}`);
    } catch (err) {
      stats.accepting.failed += 1;
      log("accepting", err instanceof Error ? err.message : String(err));
    }
    if (once) break;
    await nap(didWork ? 30_000 : 10 * 60_000);
  }
}

/** Keeps the search index current (incremental; its own job lock, so a manual `npm run index` and this never overlap). */
async function indexingLane(): Promise<void> {
  while (!stopping) {
    if (await lanePaused("indexing")) {
      if (once) break;
      continue;
    }
    try {
      const r = await runSearchIndex({});
      if (r.outcome === "succeeded" || r.outcome === "failed") {
        stats.indexing.runs += 1;
        stats.indexing.saved += r.indexed;
        if (r.outcome === "failed") stats.indexing.failed += 1;
      }
      if (r.outcome !== "succeeded" || r.indexed > 0) log("indexing", `${r.outcome}: ${r.message}`);
    } catch (err) {
      stats.indexing.failed += 1;
      log("indexing", err instanceof Error ? err.message : String(err));
    }
    if (once) break;
    await nap(10 * 60_000);
  }
}

// ---- Scheduled jobs (remediation plan Phase 2). Each looks once an hour: its switch, then whether it is due (last
// succeeded job_run of its job), then runs once. A failure posts to Slack (at most every 6 hours per job).

type JobRun = { outcome: string; message: string; count?: number; failedCount?: number };
type ScheduledJob = {
  lane: Lane;
  job: string;
  /** Hours between runs, read each turn from rule_version 'radar' (jobCadenceHours) or a fixed value. */
  cadenceHours: () => Promise<number>;
  /** Also due as soon as this job's newest success is newer than ours. */
  after?: string;
  run: () => Promise<JobRun>;
  /** What the log says before it starts. */
  starting: string;
};

let jobParams: { at: number; p: Promise<RadarParams> } | null = null;
function radarParamsForJobs(): Promise<RadarParams> {
  if (!jobParams || Date.now() - jobParams.at > LIST_TTL_MS) jobParams = { at: Date.now(), p: loadRadarParams(db) };
  return jobParams.p;
}

async function scheduledLane(spec: ScheduledJob): Promise<void> {
  const { lane, job } = spec;
  while (!stopping) {
    if (await lanePaused(lane)) {
      if (once) break;
      continue;
    }
    try {
      const off = await switchesOff();
      // Read before job_begin, so a switched-off job writes no 'skipped' row every hour; job_begin checks it again.
      if (off.has(job)) sayPaused(lane, `job ${job} is switched off`);
      else {
        sayPaused(lane, null);
        const [last, after, hours] = await Promise.all([lastSucceededAt(db, job), spec.after ? lastSucceededAt(db, spec.after) : Promise.resolve(0), spec.cadenceHours()]);
        if (scheduledJobDue(last, hours, Date.now(), after)) {
          log(lane, spec.starting);
          const r = await spec.run();
          log(lane, `${r.outcome}: ${r.message}`);
          if (r.outcome === "succeeded" || r.outcome === "failed") {
            stats[lane].runs += 1;
            stats[lane].saved += r.count ?? 0;
            stats[lane].failed += r.failedCount ?? (r.outcome === "failed" ? 1 : 0);
          }
          if (r.outcome === "failed") await alert(job, `${job} failed: ${r.message.slice(0, 500)}`);
        } else if (once) log(lane, `not due (last success ${last ? new Date(last).toISOString() : "never"}, every ${hours} h)`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      stats[lane].failed += 1;
      log(lane, msg);
      await alert(job, `${job} failed: ${msg.slice(0, 500)}`);
    }
    if (once) break;
    await nap(60 * 60_000);
  }
}

/**
 * Owner decision 25: every account is re-scored (Fit + Intent) once a day, so new facts count and Intent fades as
 * signals age. Its own job lock (`account_scoring`); a person's "Re-check all scores" does the same.
 */
const scoringLane = () =>
  scheduledLane({
    lane: "scoring",
    job: "account_scoring",
    cadenceHours: async () => 24,
    starting: "scoring every account…",
    run: async () => {
      const r = await withJob(db, "account_scoring", () => scoreAllAccountsJob(db), {
        staleMinutes: 180,
        summary: (v) => ({ rowsIn: v.checked, rowsOut: v.tierChanged, failed: v.failed > 0 && v.failed === v.checked, note: `${v.checked} scored, ${v.tierChanged} changed tier, ${v.failed} failed${v.failures.length ? ` (${v.failures.join(" | ")})` : ""}` }),
      });
      return { outcome: r.outcome, message: r.message, count: "value" in r ? r.value?.checked : 0, failedCount: "value" in r ? r.value?.failed : undefined };
    },
  });

/**
 * Remediation plan Phase 1 (S-local-61): each configured CRM syncs once a day, read-only, so
 * customers and open deals stay suppressed (suppression rows expire after 90 days without a
 * sync). runCrmSync takes the CRM's own switch, lock and job_run; a failure alerts on Slack.
 */
/**
 * Owner decision 32: every connected Gmail syncs every 10 minutes (linked threads, then auto-pickup). Its own job
 * (`gmail_sync`: switch, lock, job_run); Gmail not set up = the lane sleeps. Same function as /api/jobs/gmail-sync.
 */
async function gmailLane(): Promise<void> {
  while (!stopping) {
    if (await lanePaused("gmail")) {
      if (once) break;
      continue;
    }
    try {
      if ((await switchesOff()).has(GMAIL_SYNC_JOB)) sayPaused("gmail", `job ${GMAIL_SYNC_JOB} is switched off`);
      else {
        sayPaused("gmail", null);
        const r = await runGmailSync();
        if (r.outcome !== "disabled") log("gmail", `${r.outcome}: ${r.message}`);
        if (r.outcome === "succeeded" || r.outcome === "failed") {
          stats.gmail.runs += 1;
          stats.gmail.saved += "value" in r && r.value ? r.value.added + r.value.picked : 0;
          stats.gmail.failed += r.outcome === "failed" ? 1 : 0;
        }
        if (r.outcome === "failed") await alert(GMAIL_SYNC_JOB, `Gmail sync failed: ${r.message.slice(0, 500)}`);
      }
    } catch (err) {
      stats.gmail.failed += 1;
      log("gmail", err instanceof Error ? err.message : String(err));
    }
    if (once) break;
    await nap(10 * 60_000);
  }
}

async function crmLane(): Promise<void> {
  while (!stopping) {
    if (await lanePaused("crm")) {
      if (once) break;
      continue;
    }
    for (const cfg of listCrmSystems()) {
      if (stopping || cfg.mode === "off") continue;
      try {
        const { data } = await db.from("job_run").select("finished_at").eq("job", jobFor(cfg.system)).eq("status", "succeeded").order("finished_at", { ascending: false }).limit(1).maybeSingle();
        const last = data?.finished_at ? new Date(data.finished_at).getTime() : 0;
        if (Date.now() - last < UPKEEP_MS) continue;
        log("crm", `${cfg.label}: syncing…`);
        const r = await runCrmSync({ system: cfg.system, trigger: "job" });
        log("crm", r.message);
        if (r.outcome === "succeeded") {
          stats.crm.runs += 1;
          stats.crm.saved += (r.counts?.companies ?? 0) + (r.counts?.contacts ?? 0);
        } else if (r.outcome === "failed") {
          stats.crm.failed += 1;
          await alert(`crm-${cfg.system}`, r.message);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        stats.crm.failed += 1;
        log("crm", `${cfg.label}: ${msg}`);
        await alert(`crm-${cfg.system}`, `${cfg.label} sync failed: ${msg}`);
      }
    }
    if (once) break;
    await nap(60 * 60_000);
  }
}

/**
 * Owner decision 19 Nov 2026 (S-local-82): FlytForce calls, meetings and deal notes of companies linked to agencies,
 * read-only, once a day under the 'crm_calls' job (its own switch, on by default). Emails are never read.
 */
const crmCallsLane = () =>
  scheduledLane({
    lane: "crmcalls",
    job: CRM_CALLS_JOB,
    cadenceHours: async () => 24,
    starting: "saving FlytForce calls and notes…",
    run: async () => {
      const r = await runCrmRecordsSync({ trigger: "job", db });
      if (r.outcome === "off") return { outcome: "skipped", message: r.message, count: 0 };
      const c = "counts" in r ? r.counts : undefined;
      return { outcome: r.outcome, message: r.message, count: c?.saved ?? 0, failedCount: c?.failed };
    },
  });

/**
 * Remediation plan Phase 2 (S-local-65): the 20 data checks run once a day under the 'data_checks' job lock. Each
 * check stores what it found on its data_check row (Review queue › Data quality).
 */
const checksLane = () =>
  scheduledLane({
    lane: "checks",
    job: DATA_CHECKS_JOB,
    cadenceHours: async () => 24,
    starting: "running the data checks…",
    run: async () => {
      const r = await withJob(db, DATA_CHECKS_JOB, () => runDataChecksJob(db), {
        staleMinutes: 60,
        summary: (v) => {
          const found = Object.values(v.counts).reduce<number>((n, c) => n + (c ?? 0), 0);
          const with_ = Object.entries(v.counts).filter(([, c]) => (c ?? 0) > 0).length;
          return { rowsIn: v.checked, rowsOut: found, failed: v.failed > 0 && v.failed === v.checked, note: `${v.checked} checks, ${with_} found rows (${found} rows), ${v.failed} failed${v.failures.length ? ` (${v.failures.join(" | ")})` : ""}` };
        },
      });
      const v = "value" in r ? r.value : undefined;
      if (v && v.failed > 0 && r.outcome === "succeeded") await alert("checks", `${v.failed} data checks failed: ${v.failures.join(" | ").slice(0, 500)}`);
      return { outcome: r.outcome, message: r.message, count: v ? Object.values(v.counts).reduce<number>((n, c) => n + (c ?? 0), 0) : 0, failedCount: v?.failed };
    },
  });

/**
 * S-local-98 (owner, 19 Nov 2026): the events radar, weekly (`jobCadenceHours.eventsRadar`), job `events_radar`.
 * High and Medium events: missing data searched and saved; next editions created as Expected from the event's official
 * website only. Writes as the Auto-accept user (the job identity, decision 23); pages are saved under feed
 * research:xx:events-radar and wait for a reader. Summary to Slack.
 */
const EVENTS_RADAR_JOB = "events_radar";
async function eventsBot() {
  const password = serverEnv.AUTO_ACCEPT_PASSWORD;
  if (!password) throw new Error("AUTO_ACCEPT_PASSWORD is not set (scripts/dev/create-auto-accept-user.ts)");
  const bot = createSupabaseClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await bot.auth.signInWithPassword({ email: AUTO_ACCEPT_EMAIL, password });
  if (error) throw new Error(`sign-in as ${AUTO_ACCEPT_EMAIL} failed: ${error.message}`);
  return bot;
}
async function eventsFeedId(): Promise<string> {
  const FEED_URL = "research:xx:events-radar";
  const { data, error } = await db.from("feed").select("id").eq("source_url", FEED_URL).maybeSingle();
  if (error) throw new Error(`events radar feed: ${error.message}`);
  if (data) return data.id;
  const made = await db.rpc("create_feed", {
    p_kind: "topic", p_lane: "news", p_name: "Events radar", p_country: "XX", p_enabled: true, p_source_url: FEED_URL,
    p_cadence_days: 7, p_budget_run: 400, p_budget_month: 2000, p_note: "S-local-98: pages the weekly events radar saved (missing event data, next editions). [tier:strong]",
  });
  if (made.error || !made.data) throw new Error(`create_feed: ${made.error?.message ?? "no id"}`);
  return made.data as string;
}
const eventsLane = () =>
  scheduledLane({
    lane: "events",
    job: EVENTS_RADAR_JOB,
    cadenceHours: async () => (await radarParamsForJobs()).jobCadenceHours.eventsRadar,
    starting: "events radar: High and Medium events…",
    run: async () => {
      const fc = firecrawlConfig();
      if (!fc) return { outcome: "failed", message: "FIRECRAWL_API_KEY is not set" };
      const r = await withJob(
        db,
        EVENTS_RADAR_JOB,
        async (runId) => {
          const bot = await eventsBot();
          const feedId = await eventsFeedId();
          const tools: EventsRadarTools = {
            search: async (query, o) => (await webSearch(fc, { query, country: o.country, lang: o.lang, limit: o.limit })).results.map((x) => ({ url: x.url, title: x.title ?? null })),
            save: async (url, o) => {
              const ctx: SaveContext = { db, feedId, runId, accountHintId: null, accountHintName: null, language: o.language, country: o.country, tier: "strong", isPrimaryPublisher: false, judge: false, autoRead: false };
              const out = await openAndSave(ctx, url).catch((e) => ({ kind: "failed" as const, reason: String(e) }));
              await sleep(800);
              return "itemId" in out ? { itemId: out.itemId } : { itemId: null, reason: out.reason };
            },
            pageText: async (itemId) => {
              const { data, error } = await db.from("source_item").select("url, snapshot_path").eq("id", itemId).maybeSingle();
              if (error || !data) return null;
              const text = await readSnapshot(db as never, data.snapshot_path ?? null);
              return text ? { text, url: data.url } : null;
            },
          };
          return runEventsRadar(bot, tools, { dry: false, maxEvents: 80, searchesPerEvent: 3, pagesPerSearch: 2 });
        },
        {
          staleMinutes: 180,
          summary: (v) => ({
            rowsIn: v.events,
            rowsOut: v.pagesSaved,
            failed: false,
            note: `${v.events} events, ${v.searches} searches, ${v.pagesSaved} pages saved, ${v.nextEditions.filter((n) => n.outcome === "created").length} next editions created${v.failures.length ? `, ${v.failures.length} failures` : ""}`,
          }),
        },
      );
      const v = "value" in r ? r.value : undefined;
      if (v) {
        const made = v.nextEditions.filter((n) => n.outcome === "created");
        await postSlackAlert(
          `Events radar: ${v.events} High/Medium events, ${v.pagesSaved} pages saved, ${made.length} next editions created${made.length ? ` (${made.map((n) => `${n.series} ${n.year}`).join(", ")})` : ""}.`,
        ).catch(() => undefined);
      }
      return { outcome: r.outcome, message: r.message, count: v?.pagesSaved ?? 0, failedCount: v?.failures.length };
    },
  });

/** detect_changes right after the nightly scoring (its stage moves and tier changes become signals), else daily. */
const changesLane = () =>
  scheduledLane({
    lane: "changes",
    job: DETECT_CHANGES_JOB,
    after: "account_scoring",
    cadenceHours: async () => (await radarParamsForJobs()).jobCadenceHours.detectChanges,
    starting: "detecting account changes…",
    run: async () => {
      const r = await runDetectChangesJob();
      return { outcome: r.outcome, message: r.message, count: r.changes + r.notifications };
    },
  });

/** AI summary lines (S-local-43): each run writes at most ai_budget.pagesPerJob texts. */
const aiTextLane = () =>
  scheduledLane({
    lane: "aitext",
    job: AI_TEXT_JOB,
    cadenceHours: async () => (await radarParamsForJobs()).jobCadenceHours.aiText,
    starting: "writing AI text fields…",
    run: async () => {
      const r = await runAiTextJob({ trigger: "job" });
      return { outcome: r.outcome, message: r.message, count: "written" in r ? r.written : 0 };
    },
  });

/** Retired by owner decision 29 (translation runs in Chrome); left out of ALL_LANES, the job answers "off". */
const translatingLane = () =>
  scheduledLane({
    lane: "translating",
    job: TEXT_TRANSLATE_JOB,
    cadenceHours: async () => 1,
    starting: "translating texts into English…",
    run: async () => {
      const r = await runTextTranslateJob({ trigger: "job" });
      return { outcome: r.outcome, message: r.message, count: "saved" in r ? r.saved : 0 };
    },
  });

/** The AI quality loop (FR-AIC-10, owner decision 23): acceptance and undo-rate auto-pause. */
const aiQualityLane = () =>
  scheduledLane({
    lane: "aiquality",
    job: AI_QUALITY_JOB,
    cadenceHours: async () => (await radarParamsForJobs()).jobCadenceHours.aiQuality,
    starting: "checking AI acceptance and undo rates…",
    run: async () => {
      const r = await runAiQualityJob();
      return { outcome: r.outcome, message: r.message, count: r.paused.length };
    },
  });

/** The drift check (PRD 15.2): the live reader prompt re-runs the test set. */
const aiDriftLane = () =>
  scheduledLane({
    lane: "aidrift",
    job: AI_DRIFT_JOB,
    cadenceHours: async () => (await radarParamsForJobs()).jobCadenceHours.aiDrift,
    starting: "re-running the reader test set…",
    run: async () => {
      const r = await runDriftJob();
      return { outcome: r.outcome, message: r.message, count: r.outcome === "succeeded" && r.message.startsWith("Drift") ? 1 : 0 };
    },
  });

async function upkeep(): Promise<void> {
  if ((await switchesOff()).has("radar")) {
    log("upkeep", "not started (the radar job is switched off)");
    return;
  }
  const r = await withJob(
    db,
    "radar_upkeep",
    async () => {
      log("upkeep", "creating and refreshing watches…");
      const news = await ensureAccountWatches({ country });
      log("upkeep", `news watches: ${news.created} new, ${news.refreshed} refreshed, ${news.failed} failed (${news.agencies} accounts)`);
      const cn = await ensureCountryNewsFeeds({ country });
      log("upkeep", `country news: ${cn.feeds} country/language sets, ${cn.created} new, ${cn.failed} failed`);
      // Owner decision 25: a failure here is no longer swallowed. It is logged on the upkeep run and alerted.
      let webError: string | null = null;
      const web = await ensureSiteWatches({ country }).catch(async (e: unknown) => {
        webError = e instanceof Error ? e.message : String(e);
        await alert("web-watches", `web watches could not be created: ${webError}`);
        return { created: 0, refreshed: 0, failed: 0, agencies: 0 };
      });
      log("upkeep", `web watches: ${web.created} new, ${web.refreshed} refreshed, ${web.failed} failed`);
      const accounts = await selectAll((from, to) => db.from("account").select("country_code").is("merged_into_id", null).order("id").range(from, to), { what: "accounts" });
      const countries = [...new Set(accounts.map((a) => a.country_code).filter((c): c is string => !!c && TED_COUNTRIES.has(c)))].filter((c) => !country || c === country);
      const ted = await ensureRegisterFeeds(countries);
      log("upkeep", `TED feeds: ${ted} new (${countries.length} countries covered)`);
      return { news, web, ted, webError: webError as string | null };
    },
    {
      staleMinutes: 180,
      summary: ({ news, web, ted, webError }) => ({ rowsIn: news.agencies, rowsOut: news.created + web.created + ted, note: `news ${news.created} new/${news.failed} failed · web ${web.created} new/${web.failed} failed${webError ? ` (error: ${webError})` : ""} · TED ${ted} new` }),
    },
  );
  if (r.outcome === "succeeded") lists = null;
  else log("upkeep", r.outcome === "failed" ? `failed: ${r.message}` : `not started (${r.outcome})`);
}

async function upkeepIfDue(): Promise<void> {
  if (Date.now() - (await lastSucceededAt(db, "radar_upkeep")) >= UPKEEP_MS) await upkeep();
}

async function upkeepLoop(): Promise<void> {
  while (!stopping) {
    await nap(60 * 60_000);
    if (!stopping) await upkeepIfDue().catch((e) => log("upkeep", e instanceof Error ? e.message : String(e)));
  }
}

async function heartbeatLoop(): Promise<void> {
  let prev = { runs: 0, saved: 0 };
  while (!stopping) {
    await nap(HEARTBEAT_MS);
    // Switched off: no beat (job_begin would only add a 'skipped' row every 5 minutes); the lanes are paused too.
    if ((await switchesOff()).has("radar")) continue;
    const runs = Object.values(stats).reduce((n, s) => n + s.runs, 0);
    const saved = Object.values(stats).reduce((n, s) => n + s.saved, 0);
    const note = (Object.keys(stats) as Lane[]).filter((l) => lanes.includes(l)).map((l) => `${l} ${stats[l].runs} runs/${stats[l].saved} ${SAVED_WORD[l] ?? "saved"}/${stats[l].failed} failed`).join(" · ");
    await radarHeartbeat({ runs: runs - prev.runs, saved: saved - prev.saved, note: `${country ? `${country} · ` : ""}${note}` }, db).catch((e) => log("radar", `heartbeat failed: ${e instanceof Error ? e.message : String(e)}`));
    prev = { runs, saved };
    const hours = (t: number) => Math.round((Date.now() - t) / 3_600_000);
    const collecting = lanes.some((l) => l === "news" || l === "web" || l === "registers");
    if (collecting && Date.now() - lastSavedAt > STALL_MS) await alert("no-pages-saved", `no page saved for ${hours(lastSavedAt)} hours.`);
    if (lanes.includes("reading") && Date.now() - lastReadAt > STALL_MS) await alert("no-pages-read", `no page read by the AI for ${hours(lastReadAt)} hours.`);
  }
}

// Remediation plan Phase 6 (S-local-83): launchd restarts the worker with SIGTERM. Before, the runs in flight stayed
// 'running' (an ai_extract row blocked reading for 60 minutes after each restart). Now the worker closes every run it
// has open (withJob / beginJob / feed runs), aborts the work in flight (`jobsStopping`) and exits within seconds.
// job_begin also fails a run whose heartbeat stopped (a kill -9, a crash), so no restart blocks a lane.
let closing = false;
async function stopNow(why: string, code = 0): Promise<void> {
  if (closing) return;
  closing = true;
  stopping = true;
  const open = activeRunIds();
  log("radar", `${why}: closing ${open.length} open run${open.length === 1 ? "" : "s"}${open.length ? ` (${open.map((r) => r.job).join(", ")})` : ""} and stopping`);
  const n = await finishActiveRuns(`stopped: the radar worker ${why}; the next run picks the work up`);
  log("radar", `${n} run${n === 1 ? "" : "s"} closed`);
  process.exit(code);
}
process.on("SIGTERM", () => void stopNow("got SIGTERM (restart or stop)"));
process.on("SIGINT", () => {
  if (stopping) return void stopNow("got Ctrl-C twice");
  stopping = true;
  console.log(`\n${stamp()} stopping after the current runs (Ctrl-C again to close the open runs and quit now)…`);
});
process.on("uncaughtException", (err) => {
  console.error(err);
  void stopNow(`crashed (${err instanceof Error ? err.message : String(err)})`, 1);
});
process.on("unhandledRejection", (err) => {
  console.error(err);
  void stopNow(`crashed (${err instanceof Error ? err.message : String(err)})`, 1);
});

log("radar", `lanes ${lanes.join(", ")}${country ? ` · ${country}` : " · all countries"}${once ? " · once" : ""}`);
if (!(await switchesOff()).has("radar")) await radarHeartbeat({ runs: 0, saved: 0, note: `started: ${lanes.join(", ")}${country ? ` · ${country}` : ""}` }, db).catch(() => undefined);
else log("radar", "the radar job is switched off: every lane waits until it is switched back on");
if (upkeepOn) await (upkeepNow ? upkeep() : upkeepIfDue()).catch((e) => log("upkeep", e instanceof Error ? e.message : String(e)));
const work: Promise<void>[] = lanes.map((l) =>
  l === "reading" ? readingLane() : l === "accepting" ? acceptingLane() : l === "indexing" ? indexingLane() : l === "scoring" ? scoringLane() : l === "crm" ? crmLane() : l === "crmcalls" ? crmCallsLane() : l === "checks" ? checksLane() : l === "changes" ? changesLane() : l === "aitext" ? aiTextLane() : l === "aiquality" ? aiQualityLane() : l === "aidrift" ? aiDriftLane() : l === "translating" ? translatingLane() : l === "events" ? eventsLane() : l === "gmail" ? gmailLane() : feedLane(l),
);
if (!once) {
  work.push(heartbeatLoop());
  if (upkeepOn) work.push(upkeepLoop());
}
if (once) {
  await Promise.all(work);
  stopping = true;
} else {
  // The feed and reading lanes end only when stopping; then the heartbeat and upkeep loops wake and end too.
  await Promise.all(work);
}
const total = (Object.keys(stats) as Lane[]).filter((l) => lanes.includes(l)).map((l) => `${l}: ${stats[l].runs} runs, ${stats[l].saved} ${SAVED_WORD[l] ?? "pages saved"}, ${stats[l].failed} failed`).join(" · ");
if (!(await switchesOff()).has("radar")) await radarHeartbeat({ runs: 0, saved: 0, note: `stopped · ${total}` }, db).catch(() => undefined);
log("radar", `stopped · ${total}`);
process.exit(0);
