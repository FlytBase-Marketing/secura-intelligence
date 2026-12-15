"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/shared/kit";
import { requireUser } from "@/shared/auth/session";
import { plainRpcError } from "@/shared/db-errors";
import { createClient } from "@/shared/supabase/server";
import { OUTREACH_WORDS as W } from "@/shared/ui/words-outreach";
import { CLOSE_REASONS, ROUTE_TYPES, TOUCH_CHANNELS, TOUCH_OUTCOMES } from "../rules/vocab";

/**
 * Outreach writes (S-local-121): session → Zod → one RPC (outreach.write, audited, source 'ui'). Every action returns
 * an ActionResult; nothing throws a raw database error at the screen.
 */
type Db = Awaited<ReturnType<typeof createClient>>;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optText = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null));
const optUuid = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : null))
  .pipe(z.uuid().nullable());

function str(fd: FormData, key: string): string | undefined {
  const v = fd.get(key);
  return typeof v === "string" ? v : undefined;
}

function revalidate(accountIds: string[]) {
  revalidatePath("/outreach", "layout");
  revalidatePath("/leads", "layout");
  for (const id of accountIds) revalidatePath(`/accounts/${id}`, "layout");
}

async function run(
  what: string,
  accountIds: string[],
  call: (db: Db) => PromiseLike<{ error: { message: string; code?: string } | null }>,
  message: string,
): Promise<ActionResult> {
  try {
    await requireUser();
    const db = await createClient();
    const { error } = await call(db);
    if (error) return { ok: false, error: plainRpcError(error, `Could not ${what}. Try again.`) };
    revalidate(accountIds);
    return { ok: true, message };
  } catch (err) {
    unstable_rethrow(err);
    console.error(`outreach: ${what} failed`, err);
    return { ok: false, error: `Could not ${what}. Try again.` };
  }
}

const bad = (what: string): ActionResult => ({ ok: false, error: `Could not read the ${what}. Reload the page and try again.` });

// --- Accounts -------------------------------------------------------------------------------------------------

const addSchema = z.object({ accountIds: z.array(z.uuid()).min(1).max(200), qualifiedOn: day.optional() });

/** Add to outreach: one account (record header) or many (Accounts bulk bar). */
export async function addToOutreachAction(fd: FormData): Promise<ActionResult> {
  const ids = fd.getAll("accountId").flatMap((v) => (typeof v === "string" ? v.split(",") : [])).map((v) => v.trim()).filter(Boolean);
  const parsed = addSchema.safeParse({ accountIds: ids, qualifiedOn: str(fd, "qualifiedOn") || undefined });
  if (!parsed.success) return bad("accounts");
  return run(
    "add the accounts to outreach",
    parsed.data.accountIds,
    (db) => db.rpc("outreach_add_accounts", { p_account_ids: parsed.data.accountIds, p_qualified_on: parsed.data.qualifiedOn, p_source: "ui" }),
    W.dialogs.add.done,
  );
}

const closeSchema = z.object({ accountId: z.uuid(), reason: z.enum(CLOSE_REASONS), note: optText(500) });

export async function closeOutreachAccountAction(fd: FormData): Promise<ActionResult> {
  const p = closeSchema.safeParse({ accountId: str(fd, "accountId"), reason: str(fd, "reason"), note: str(fd, "note") });
  if (!p.success) return bad("close reason");
  if (p.data.reason === "other" && !p.data.note) return { ok: false, error: "Add a note when the reason is Other." };
  return run(
    "close the account",
    [p.data.accountId],
    (db) => db.rpc("outreach_close_account", { p_account_id: p.data.accountId, p_reason: p.data.reason, p_note: p.data.note ?? undefined, p_source: "ui" }),
    W.dialogs.close.done,
  );
}

export async function reopenOutreachAccountAction(fd: FormData): Promise<ActionResult> {
  const p = z.uuid().safeParse(str(fd, "accountId"));
  if (!p.success) return bad("account");
  return run("reopen the account", [p.data], (db) => db.rpc("outreach_reopen_account", { p_account_id: p.data, p_source: "ui" }), "Reopened");
}

const removeSchema = z.object({ accountId: z.uuid(), reason: z.string().trim().min(1).max(500) });

export async function removeFromOutreachAction(fd: FormData): Promise<ActionResult> {
  const p = removeSchema.safeParse({ accountId: str(fd, "accountId"), reason: str(fd, "reason") });
  if (!p.success) return { ok: false, error: "Give a reason." };
  return run(
    "remove the account from outreach",
    [p.data.accountId],
    (db) => db.rpc("outreach_remove_account", { p_account_id: p.data.accountId, p_reason: p.data.reason, p_source: "ui" }),
    W.dialogs.remove.done,
  );
}

// --- Activities -----------------------------------------------------------------------------------------------

const logSchema = z.object({
  accountId: z.uuid(),
  touchedOn: day,
  channel: z.enum(TOUCH_CHANNELS),
  direction: z.enum(["out", "in"]),
  outcome: z.enum(TOUCH_OUTCOMES),
  personId: optUuid,
  eventName: optText(200),
  nextFollowup: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null))
    .pipe(day.nullable()),
  notes: optText(2000),
  doneByName: optText(80),
  viaAccountId: optUuid,
  aboutAccountIds: z.array(z.uuid()).max(50),
});

/** Log activity (the tracker's Log touch). */
export async function logActivityAction(fd: FormData): Promise<ActionResult> {
  const p = logSchema.safeParse({
    accountId: str(fd, "accountId"),
    touchedOn: str(fd, "touchedOn"),
    channel: str(fd, "channel"),
    direction: str(fd, "direction") ?? "out",
    outcome: str(fd, "outcome") ?? "no_reply",
    personId: str(fd, "personId"),
    eventName: str(fd, "eventName"),
    nextFollowup: str(fd, "nextFollowup"),
    notes: str(fd, "notes"),
    doneByName: str(fd, "doneByName"),
    viaAccountId: str(fd, "viaAccountId"),
    aboutAccountIds: fd.getAll("aboutAccountId").filter((v): v is string => typeof v === "string" && v.length > 0),
  });
  if (!p.success) return { ok: false, error: "Check the date, channel and outcome, then try again." };
  const d = p.data;
  const fields = {
    account_id: d.accountId,
    person_id: d.personId,
    touched_on: d.touchedOn,
    channel: d.channel,
    direction: d.direction,
    outcome: d.outcome,
    event_name: d.channel === "event" ? d.eventName : null,
    next_followup: d.direction === "out" ? d.nextFollowup : null,
    notes: d.notes,
    done_by_name: d.doneByName,
    via_account_id: d.viaAccountId,
    about_account_ids: d.aboutAccountIds,
  };
  return run(
    "log the activity",
    [d.accountId, ...d.aboutAccountIds],
    (db) => db.rpc("outreach_save_touch", { p_id: null as unknown as string, p_fields: fields, p_source: "ui" }),
    W.dialogs.log.done,
  );
}

const voidSchema = z.object({ touchId: z.uuid(), accountId: z.uuid(), reason: z.string().trim().min(1).max(500) });

export async function voidActivityAction(fd: FormData): Promise<ActionResult> {
  const p = voidSchema.safeParse({ touchId: str(fd, "touchId"), accountId: str(fd, "accountId"), reason: str(fd, "reason") });
  if (!p.success) return { ok: false, error: "Give a reason." };
  return run("void the activity", [p.data.accountId], (db) => db.rpc("outreach_void_touch", { p_id: p.data.touchId, p_reason: p.data.reason, p_source: "ui" }), W.dialogs.void.done);
}

/** Mark as done: every waiting reply of the account is handled. */
export async function markRepliesDoneAction(fd: FormData): Promise<ActionResult> {
  const p = z.uuid().safeParse(str(fd, "accountId"));
  if (!p.success) return bad("account");
  return run("mark the reply as done", [p.data], (db) => db.rpc("outreach_mark_handled", { p_account_id: p.data, p_source: "ui" }), "Marked as done");
}

// --- Next steps -----------------------------------------------------------------------------------------------

const stepSchema = z.object({ accountId: z.uuid(), action: z.string().trim().min(1).max(300), dueOn: day, ownerUserId: optUuid });

export async function saveNextStepAction(fd: FormData): Promise<ActionResult> {
  const p = stepSchema.safeParse({ accountId: str(fd, "accountId"), action: str(fd, "action"), dueOn: str(fd, "dueOn"), ownerUserId: str(fd, "ownerUserId") });
  if (!p.success) return { ok: false, error: "The step needs an action (at most 300 characters) and a due date." };
  return run(
    "save the next step",
    [p.data.accountId],
    (db) =>
      db.rpc("outreach_save_next_step", {
        p_account_id: p.data.accountId,
        p_action: p.data.action,
        p_due_on: p.data.dueOn,
        p_owner_user_id: p.data.ownerUserId ?? undefined,
        p_source: "ui",
      }),
    W.dialogs.step.done,
  );
}

const finishSchema = z.object({ accountId: z.uuid(), mode: z.enum(["done", "clear"]) });

export async function finishNextStepAction(fd: FormData): Promise<ActionResult> {
  const p = finishSchema.safeParse({ accountId: str(fd, "accountId"), mode: str(fd, "mode") });
  if (!p.success) return bad("next step");
  return run(
    p.data.mode === "done" ? "mark the step as done" : "clear the step",
    [p.data.accountId],
    (db) => db.rpc("outreach_finish_next_step", { p_account_id: p.data.accountId, p_mode: p.data.mode, p_source: "ui" }),
    p.data.mode === "done" ? "Step done" : "Step cleared",
  );
}

// --- Routes ---------------------------------------------------------------------------------------------------

const routeSchema = z.object({ toAccountId: z.uuid(), fromAccountId: z.uuid(), routeType: z.enum(ROUTE_TYPES), note: optText(500) });

export async function saveRouteAction(fd: FormData): Promise<ActionResult> {
  const p = routeSchema.safeParse({ toAccountId: str(fd, "toAccountId"), fromAccountId: str(fd, "fromAccountId"), routeType: str(fd, "routeType"), note: str(fd, "note") });
  if (!p.success) return { ok: false, error: "Choose a partner or vendor and a type." };
  return run(
    "add the partner",
    [p.data.toAccountId, p.data.fromAccountId],
    (db) =>
      db.rpc("outreach_save_route", {
        p_from_account_id: p.data.fromAccountId,
        p_to_account_id: p.data.toAccountId,
        p_route_type: p.data.routeType,
        p_note: p.data.note ?? undefined,
        p_source: "ui",
      }),
    W.dialogs.route.done,
  );
}

const endRouteSchema = z.object({ routeId: z.uuid(), accountId: z.uuid(), reason: z.string().trim().min(1).max(500) });

export async function endRouteAction(fd: FormData): Promise<ActionResult> {
  const p = endRouteSchema.safeParse({ routeId: str(fd, "routeId"), accountId: str(fd, "accountId"), reason: str(fd, "reason") });
  if (!p.success) return { ok: false, error: "Give a reason." };
  return run("end the route", [p.data.accountId], (db) => db.rpc("outreach_end_route", { p_id: p.data.routeId, p_reason: p.data.reason, p_source: "ui" }), "Route ended");
}

// --- Board ----------------------------------------------------------------------------------------------------

const stageSchema = z.object({
  accountId: z.uuid(),
  stage: z.enum(["target", "sent", "replied", "meeting", "converted"]),
  reason: optText(500),
  meetingOn: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null))
    .pipe(day.nullable()),
});

/** Move a card on the Outreach board (S-local-125). Dead goes through Close. */
export async function setBoardStageAction(fd: FormData): Promise<ActionResult> {
  const p = stageSchema.safeParse({ accountId: str(fd, "accountId"), stage: str(fd, "stage"), reason: str(fd, "reason"), meetingOn: str(fd, "meetingOn") });
  if (!p.success) return { ok: false, error: "Could not read the move. Reload the page and try again." };
  return run(
    "move the card",
    [p.data.accountId],
    (db) =>
      db.rpc("outreach_set_stage", {
        p_account_id: p.data.accountId,
        p_stage: p.data.stage,
        p_reason: p.data.reason ?? undefined,
        p_meeting_on: p.data.meetingOn ?? undefined,
        p_source: "ui",
      }),
    W.board.moved(W.board.stage[p.data.stage]),
  );
}
