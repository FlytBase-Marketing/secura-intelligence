import "server-only";
import { cache } from "react";
import { z } from "zod";
import { listAppUsers } from "@/modules/admin/server";
import { requireUser } from "@/shared/auth/session";
import { inChunks, selectAll } from "@/shared/paging";
import { loadRuleParams } from "@/shared/rule-params";
import { parseSegment } from "@/shared/segment";
import { createClient } from "@/shared/supabase/server";
import { outreachAccountType } from "../rules/account-type";
import {
  DEFAULT_OUTREACH_PARAMS,
  derive,
  nextStep,
  type AccountState,
  type NextStep,
  type OAccount,
  type OContact,
  type ONextStep,
  type ORoute,
  type OTouch,
  type OutreachData,
  type OutreachParams,
  type TouchChannel,
  type TouchDirection,
  type TouchOutcome,
} from "../rules/status";
import { TOUCH_CHANNELS, TOUCH_OUTCOMES } from "../rules/vocab";
import { BOARD_STAGES, type BoardStage } from "../rules/board-stage";

/**
 * Outreach reads (S-local-121). Accounts in outreach are a short list (the old tracker had about 60), so one read
 * loads every tracked account with its activities, steps, routes and contacts (each read paged, ≤ 1,000 rows a
 * request) and the pure rules (rules/status.ts) work out status and next step. Nothing derived is stored.
 */
type Db = Awaited<ReturnType<typeof createClient>>;
/** The Auto-accept job's user (S-local-51 auto_accept_email()); never an owner. */
const AUTO_ACCEPT_EMAIL = "auto-accept@flytbase.com";

const paramsSchema = z.object({
  slaDays: z.number().int().min(0),
  cadenceDays: z.array(z.number().int().min(1)).min(1),
  recycleDays: z.number().int().min(1),
  timeZone: z.string().default("Asia/Kolkata"),
});
type Params = OutreachParams & { timeZone: string };

/** Today in the team's time zone (rule_version 'outreach'.timeZone), as YYYY-MM-DD. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export type TrackedAccount = OAccount & {
  name: string;
  countryCode: string | null;
  segment: "dfr" | "ssp" | null;
  ownerUserId: string | null;
  notes: string | null;
  closeNote: string | null;
  closedAt: string | null;
  /** The Outreach board column (S-local-125). */
  stage: BoardStage;
  stageReason: string | null;
  meetingOn: string | null;
  stageSetAt: string;
};

export type TouchView = OTouch & {
  status: "logged";
  eventName: string | null;
  notes: string | null;
  doneByUserId: string | null;
  loggedBy: string | null;
  source: string;
  edited: boolean;
};

export type OutreachBoard = {
  params: Params;
  today: string;
  accounts: TrackedAccount[];
  data: OutreachData;
  touches: TouchView[];
  states: Record<string, AccountState>;
  steps: Record<string, NextStep | null>;
  /** Names of every account referenced (tracked, routes, via, also counts for). */
  accountNames: Map<string, string>;
  /** Contacts by person id (name, title, email, LinkedIn, phone). */
  contacts: Map<string, OContact>;
  /** Display names of app users. */
  userNames: Map<string, string>;
  /** Active people (never the Auto-accept user), for owner pickers and filters. */
  owners: Array<{ value: string; label: string }>;
};

const accountRow = z.object({
  account_id: z.uuid(),
  qualified_on: z.string(),
  notes: z.string().nullable(),
  closed_reason: z.string().nullable(),
  close_note: z.string().nullable(),
  closed_at: z.string().nullable(),
  stage: z.enum(BOARD_STAGES),
  stage_reason: z.string().nullable(),
  meeting_on: z.string().nullable(),
  stage_set_at: z.string(),
  account: z.object({
    canonical_name: z.string(),
    country_code: z.string().nullable(),
    kind: z.string(),
    segment: z.string().nullable(),
    owner_user_id: z.uuid().nullable(),
    merged_into_id: z.uuid().nullable(),
  }),
});

const touchRow = z.object({
  id: z.uuid(),
  account_id: z.uuid(),
  person_id: z.uuid().nullable(),
  about_account_ids: z.array(z.uuid()),
  touched_on: z.string(),
  channel: z.enum(TOUCH_CHANNELS),
  direction: z.enum(["out", "in"]),
  outcome: z.enum(TOUCH_OUTCOMES),
  event_name: z.string().nullable(),
  next_followup: z.string().nullable(),
  notes: z.string().nullable(),
  actioned: z.boolean(),
  via_account_id: z.uuid().nullable(),
  done_by_user_id: z.uuid().nullable(),
  done_by_name: z.string().nullable(),
  gmail_thread_id: z.string().nullable(),
  from_name: z.string().nullable(),
  source: z.string(),
  edited: z.boolean(),
  logged_by: z.uuid().nullable(),
  created_at: z.string(),
});
const TOUCH_SELECT =
  "id, account_id, person_id, about_account_ids, touched_on, channel, direction, outcome, event_name, next_followup, notes, actioned, via_account_id, done_by_user_id, done_by_name, gmail_thread_id, from_name, source, edited, logged_by, created_at";

const stepRow = z.object({
  id: z.uuid(),
  account_id: z.uuid(),
  action: z.string(),
  due_on: z.string(),
  owner_user_id: z.uuid().nullable(),
  owner_name: z.string().nullable(),
  moved: z.number(),
  done_at: z.string().nullable(),
  cleared_at: z.string().nullable(),
  created_at: z.string(),
});

const employmentRow = z.object({
  person_id: z.uuid(),
  account_id: z.uuid(),
  title: z.string().nullable(),
  person: z.object({ full_name: z.string(), linkedin_url: z.string().nullable(), merged_into_id: z.uuid().nullable() }),
});

const toTouch = (r: z.infer<typeof touchRow>): TouchView => ({
  id: r.id,
  accountId: r.account_id,
  personId: r.person_id,
  aboutAccountIds: r.about_account_ids,
  touchedOn: r.touched_on,
  channel: r.channel as TouchChannel,
  direction: r.direction as TouchDirection,
  outcome: r.outcome as TouchOutcome,
  nextFollowup: r.next_followup,
  actioned: r.actioned,
  viaAccountId: r.via_account_id,
  doneByName: r.done_by_name,
  gmailThreadId: r.gmail_thread_id,
  fromName: r.from_name,
  createdAt: r.created_at,
  status: "logged",
  eventName: r.event_name,
  notes: r.notes,
  doneByUserId: r.done_by_user_id,
  loggedBy: r.logged_by,
  source: r.source,
  edited: r.edited,
});

async function loadParams(db: Db): Promise<Params> {
  const loaded = await loadRuleParams(db, "outreach", paramsSchema, { defaults: { ...DEFAULT_OUTREACH_PARAMS, timeZone: "Asia/Kolkata" } });
  return loaded.params;
}

async function readTracked(db: Db, only?: string[]): Promise<z.infer<typeof accountRow>[]> {
  const select =
    "account_id, qualified_on, notes, closed_reason, close_note, closed_at, stage, stage_reason, meeting_on, stage_set_at, account:account!outreach_account_account_id_fkey(canonical_name, country_code, kind, segment, owner_user_id, merged_into_id)";
  const rows = only
    ? await inChunks(only, async (chunk) => {
        const { data, error } = await db.from("outreach_account").select(select).is("removed_at", null).in("account_id", chunk);
        if (error) throw new Error(`Could not load outreach accounts: ${error.message}`);
        return data ?? [];
      })
    : await selectAll((from, to) => db.from("outreach_account").select(select).is("removed_at", null).order("account_id").range(from, to), { what: "outreach accounts" });
  return z.array(accountRow).parse(rows).filter((r) => r.account.merged_into_id === null);
}

async function readTouches(db: Db, ids: string[]): Promise<TouchView[]> {
  if (!ids.length) return [];
  const byId = new Map<string, TouchView>();
  const own = await inChunks(ids, (chunk) =>
    selectAll((from, to) => db.from("outreach_touch").select(TOUCH_SELECT).eq("status", "logged").in("account_id", chunk).order("id").range(from, to), { what: "outreach activities" }),
  );
  const about = await inChunks(ids, (chunk) =>
    selectAll((from, to) => db.from("outreach_touch").select(TOUCH_SELECT).eq("status", "logged").overlaps("about_account_ids", chunk).order("id").range(from, to), { what: "outreach activities (also counts for)" }),
  );
  for (const r of z.array(touchRow).parse([...own, ...about])) byId.set(r.id, toTouch(r));
  return [...byId.values()];
}

async function readSteps(db: Db, ids: string[]): Promise<ONextStep[]> {
  if (!ids.length) return [];
  const rows = await inChunks(ids, (chunk) =>
    selectAll(
      (from, to) => db.from("outreach_next_step").select("id, account_id, action, due_on, owner_user_id, owner_name, moved, done_at, cleared_at, created_at").in("account_id", chunk).order("id").range(from, to),
      { what: "outreach next steps" },
    ),
  );
  return z.array(stepRow).parse(rows).map((s) => ({
    id: s.id,
    accountId: s.account_id,
    action: s.action,
    dueOn: s.due_on,
    ownerUserId: s.owner_user_id,
    ownerName: s.owner_name,
    moved: s.moved,
    doneAt: s.done_at,
    clearedAt: s.cleared_at,
    createdAt: s.created_at,
  }));
}

export type RouteView = ORoute & { id: string; routeType: string; source: string | null };

async function readRoutes(db: Db, ids: string[]): Promise<RouteView[]> {
  if (!ids.length) return [];
  const rows = await inChunks(ids, async (chunk) => {
    const { data, error } = await db.from("outreach_route").select("id, from_account_id, to_account_id, route_type, source").is("ended_at", null).in("to_account_id", chunk).order("id").limit(1000);
    if (error) throw new Error(`Could not load partner routes: ${error.message}`);
    return data ?? [];
  });
  return rows.map((r) => ({ id: r.id, fromAccountId: r.from_account_id, toAccountId: r.to_account_id, routeType: r.route_type, source: r.source }));
}

async function readContacts(db: Db, ids: string[]): Promise<OContact[]> {
  if (!ids.length) return [];
  const jobs = await inChunks(ids, (chunk) =>
    selectAll(
      (from, to) =>
        db
          .from("employment")
          .select("id, person_id, account_id, title, person:person!employment_person_id_fkey(full_name, linkedin_url, merged_into_id)")
          .in("account_id", chunk)
          .is("end_date", null)
          .order("id")
          .range(from, to),
      { what: "contacts at outreach accounts" },
    ),
  );
  const people = z.array(employmentRow).parse(jobs).filter((j) => j.person.merged_into_id === null);
  const personIds = [...new Set(people.map((p) => p.person_id))];
  const emails = await inChunks(personIds, async (chunk) => {
    const { data, error } = await db.from("person_email").select("person_id, email, status").in("person_id", chunk).order("id").limit(1000);
    if (error) throw new Error(`Could not load contact emails: ${error.message}`);
    return data ?? [];
  });
  const extra = await inChunks(personIds, async (chunk) => {
    const { data, error } = await db.from("outreach_contact").select("person_id, work_phone").in("person_id", chunk).limit(1000);
    if (error) throw new Error(`Could not load contact details: ${error.message}`);
    return data ?? [];
  });
  const emailOf = new Map<string, string>();
  for (const e of emails) if (e.status !== "bounced" && e.status !== "opted_out" && !emailOf.has(e.person_id)) emailOf.set(e.person_id, e.email);
  const phoneOf = new Map(extra.map((x) => [x.person_id, x.work_phone] as const));
  const seen = new Set<string>();
  const out: OContact[] = [];
  for (const j of people) {
    const key = `${j.person_id}:${j.account_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: j.person_id,
      accountId: j.account_id,
      name: j.person.full_name,
      title: j.title,
      email: emailOf.get(j.person_id) ?? null,
      linkedin: j.person.linkedin_url,
      phone: phoneOf.get(j.person_id) ?? null,
    });
  }
  return out;
}

async function readAccountNames(db: Db, ids: string[]): Promise<Map<string, string>> {
  const rows = await inChunks([...new Set(ids)], async (chunk) => {
    const { data, error } = await db.from("account").select("id, canonical_name").in("id", chunk).limit(1000);
    if (error) throw new Error(`Could not load account names: ${error.message}`);
    return data ?? [];
  });
  return new Map(rows.map((r) => [r.id, r.canonical_name]));
}

async function readPartnerIds(db: Db, ids: string[]): Promise<Set<string>> {
  const rows = await inChunks(ids, async (chunk) => {
    const { data, error } = await db.from("partner").select("account_id").in("account_id", chunk).limit(1000);
    if (error) throw new Error(`Could not load partners: ${error.message}`);
    return data ?? [];
  });
  return new Set(rows.map((r) => r.account_id));
}

/** Every tracked account (or only `only`) with status and next step. */
async function loadBoard(only?: string[]): Promise<OutreachBoard> {
  await requireUser();
  const db = await createClient();
  const [params, tracked, users] = await Promise.all([loadParams(db), readTracked(db, only), listAppUsers()]);
  const ids = tracked.map((t) => t.account_id);
  const [touches, steps, routes, contacts, partners] = await Promise.all([
    readTouches(db, ids),
    readSteps(db, ids),
    readRoutes(db, ids),
    readContacts(db, ids),
    readPartnerIds(db, ids),
  ]);
  const accounts: TrackedAccount[] = tracked.map((t) => {
    const segment = parseSegment(t.account.segment);
    return {
      id: t.account_id,
      type: outreachAccountType({ kind: t.account.kind, segment, isPartner: partners.has(t.account_id) }),
      qualifiedOn: t.qualified_on,
      closedReason: t.closed_reason,
      name: t.account.canonical_name,
      countryCode: t.account.country_code,
      segment,
      ownerUserId: t.account.owner_user_id,
      notes: t.notes,
      closeNote: t.close_note,
      closedAt: t.closed_at,
      stage: t.stage,
      stageReason: t.stage_reason,
      meetingOn: t.meeting_on,
      stageSetAt: t.stage_set_at,
    };
  });
  const data: OutreachData = { accounts, touches, nextSteps: steps, routes, contacts };
  const today = todayIn(params.timeZone);
  const states = derive(data, params, today);
  const nextSteps: Record<string, NextStep | null> = {};
  for (const a of accounts) {
    const s = states[a.id];
    nextSteps[a.id] = s ? nextStep(a, s, data, params, today) : null;
  }
  const refIds = [
    ...routes.map((r) => r.fromAccountId),
    ...touches.flatMap((t) => [t.accountId, t.viaAccountId, ...t.aboutAccountIds].filter((x): x is string => !!x)),
  ].filter((x) => !ids.includes(x));
  const accountNames = new Map(accounts.map((a) => [a.id, a.name]));
  for (const [k, v] of await readAccountNames(db, refIds)) accountNames.set(k, v);
  return {
    params,
    today,
    accounts,
    data,
    touches,
    states,
    steps: nextSteps,
    accountNames,
    contacts: new Map(contacts.map((c) => [c.id, c])),
    userNames: new Map(users.map((u) => [u.id, u.display_name ?? u.email])),
    owners: users
      .filter((u) => u.active && u.email.toLowerCase() !== AUTO_ACCEPT_EMAIL)
      .map((u) => ({ value: u.id, label: u.display_name ?? u.email }))
      .sort((p, q) => p.label.localeCompare(q.label)),
  };
}

/** Every account in outreach (Tasks, Accounts). Cached per request. */
export const getOutreachBoard = cache(() => loadBoard());

/** One account's outreach (the account record's Outreach tab), or null when it is not in outreach. */
export async function getAccountOutreach(accountId: string): Promise<{ board: OutreachBoard; account: TrackedAccount; routes: RouteView[]; allTouches: TouchView[] } | null> {
  const board = await loadBoard([accountId]);
  const account = board.accounts[0];
  if (!account) return null;
  const db = await createClient();
  const routes = await readRoutes(db, [accountId]);
  return { board, account, routes, allTouches: board.touches.filter((t) => t.accountId === accountId || t.aboutAccountIds.includes(accountId)) };
}

/** Is this account in outreach (not removed)? For the account header. */
export async function isInOutreach(accountId: string): Promise<boolean> {
  await requireUser();
  const db = await createClient();
  const { data, error } = await db.from("outreach_account").select("account_id").eq("account_id", accountId).is("removed_at", null).maybeSingle();
  if (error) throw new Error(`Could not read outreach: ${error.message}`);
  return data !== null;
}

/** Accounts that can be a partner or vendor route (Partner kinds and the partner list), for the route picker. */
export async function listRouteCandidates(): Promise<Array<{ value: string; label: string }>> {
  await requireUser();
  const db = await createClient();
  const { data, error } = await db
    .from("account")
    .select("id, canonical_name")
    .in("kind", ["vendor", "si", "dsp", "other"])
    .is("merged_into_id", null)
    .order("canonical_name")
    .limit(1000);
  if (error) throw new Error(`Could not load partners and vendors: ${error.message}`);
  return (data ?? []).map((r) => ({ value: r.id, label: r.canonical_name }));
}

export type GmailStatus = { configured: boolean; connected: { email: string; autoPickup: boolean; lastSyncAt: string | null; lastError: string | null; connectedAt: string } | null };

/** The signed-in person's own Gmail connection (never the token: column grant). */
export async function getGmailStatus(configured: boolean): Promise<GmailStatus> {
  const user = await requireUser();
  const db = await createClient();
  const { data, error } = await db.from("gmail_connection").select("email, auto_pickup, last_sync_at, last_error, connected_at, disconnected_at").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(`Could not read your Gmail connection: ${error.message}`);
  return {
    configured,
    connected: data && !data.disconnected_at ? { email: data.email, autoPickup: data.auto_pickup, lastSyncAt: data.last_sync_at, lastError: data.last_error, connectedAt: data.connected_at } : null,
  };
}

export type ThreadRow = { id: string; userId: string; mine: boolean; mailbox: string; subject: string | null; auto: boolean; lastSyncedAt: string | null; personId: string | null };

/** Linked Gmail threads of an account (any person's mailbox; only the owner of a mailbox can open its thread). */
export async function getAccountThreads(accountId: string, names: Map<string, string>): Promise<ThreadRow[]> {
  const user = await requireUser();
  const db = await createClient();
  const { data, error } = await db.from("gmail_thread").select("id, user_id, subject, auto, last_synced_at, person_id").eq("account_id", accountId).eq("status", "linked").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(`Could not load email threads: ${error.message}`);
  return (data ?? []).map((t) => ({ id: t.id, userId: t.user_id, mine: t.user_id === user.id, mailbox: names.get(t.user_id) ?? "A colleague", subject: t.subject, auto: t.auto, lastSyncedAt: t.last_synced_at, personId: t.person_id }));
}
