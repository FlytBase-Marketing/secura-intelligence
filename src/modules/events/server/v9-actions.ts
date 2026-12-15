"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/shared/kit";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { EVENTS_V9_WORDS as W } from "@/shared/ui/words-v8-events";
import { ATTENDANCE_VALUES } from "../rules/attendance";
import { getSavedPage, getSnapshotText } from "@/modules/evidence/server";
import { checkQuote } from "@/modules/extraction";
import { plainEventsError } from "./errors";

/** S-local-91 writes: attendance (decision + level) and the team notes. Session → Zod → audited RPC. */

const failed = (err: unknown, what: string): ActionResult => {
  unstable_rethrow(err);
  console.error(`events: ${what} failed`, err);
  return { ok: false, error: `Could not ${what}. Try again.` };
};

const attendanceSchema = z.object({ editionId: z.uuid(), value: z.enum(ATTENDANCE_VALUES) });

export async function setEventAttendanceAction(input: { editionId: string; value: string }): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = attendanceSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Choose Not set, Going, Not going, L1, L2 or L3." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_event_attendance", { p_edition_id: parsed.data.editionId, p_value: parsed.data.value });
    if (error) return { ok: false, error: plainEventsError(error, "Could not save Attendance. Try again.") };
    revalidatePath("/events", "layout");
    return { ok: true, message: W.attendanceSaved };
  } catch (err) {
    return failed(err, "save Attendance");
  }
}

const notesSchema = z.object({ editionId: z.uuid(), notes: z.string().max(20000, "Notes are limited to 20,000 characters.") });

export async function setEventNotesAction(input: { editionId: string; notes: string }): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = notesSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Could not read the notes." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_event_notes", { p_edition_id: parsed.data.editionId, p_notes: parsed.data.notes });
    if (error) return { ok: false, error: plainEventsError(error, "Could not save the notes. Try again.") };
    revalidatePath(`/events/${parsed.data.editionId}`);
    return { ok: true, message: W.page.notesSaved };
  } catch (err) {
    return failed(err, "save the notes");
  }
}

/**
 * S-local-94 (owner, 19 Nov 2026): mark an event series Closed to companies (no private company can attend), with the
 * saved page and the words that show it (quote-checked here), or open it again. Hidden from the Events lists while closed.
 */
const closedSchema = z.object({
  seriesId: z.uuid(),
  closed: z.boolean(),
  sourceItemId: z.uuid().optional(),
  words: z.string().trim().max(1000).optional(),
});

export async function setSeriesClosedAction(input: z.input<typeof closedSchema>): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = closedSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Choose the event." };
    const { seriesId, closed, sourceItemId, words } = parsed.data;
    if (closed) {
      if (!sourceItemId || !words || words.length < 3) return { ok: false, error: "Give the saved page and the words that show no company can attend." };
      const lookup = await getSavedPage(sourceItemId);
      if (lookup.status !== "ok") return { ok: false, error: "That page is not in Saved pages yet." };
      const snap = await getSnapshotText(lookup.page);
      if (snap.status !== "ok") return { ok: false, error: snap.message };
      if (!checkQuote({ quote: words, pageText: snap.text }).found) return { ok: false, error: "Those words are not on the saved page. Copy them exactly from the page." };
    }
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_series_closed", {
      p_series_id: seriesId,
      p_closed: closed,
      p_source_item_id: closed ? sourceItemId : undefined,
      p_words: closed ? words : undefined,
    });
    if (error) return { ok: false, error: plainEventsError(error, "Could not save. Try again.") };
    revalidatePath("/events", "layout");
    return { ok: true, message: closed ? W.closed.marked : W.closed.reopened };
  } catch (err) {
    return failed(err, "save this");
  }
}

/**
 * S-local-116 (owner, 10 Dec 2026): delete an event the agent found that is not relevant, so it leaves every Events
 * list instead of sitting under Not going. The whole series goes (its next edition stays out too); `removed: false`
 * is Undo. Kept and audited in the database.
 */
/** S-local-123 (owner, 15 Dec 2026): an edition's booth rates, typed on the event page; empty clears them. */
const boothSchema = z.object({ editionId: z.uuid(), boothRates: z.string().trim().max(500, W.page.booth.tooLong) });

export async function setBoothRatesAction(input: z.input<typeof boothSchema>): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = boothSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Could not read the booth rates." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_edition_booth_rates", { p_edition_id: parsed.data.editionId, p_booth_rates: parsed.data.boothRates });
    if (error) return { ok: false, error: plainEventsError(error, "Could not save the booth rates. Try again.") };
    revalidatePath(`/events/${parsed.data.editionId}`, "layout");
    return { ok: true, message: parsed.data.boothRates ? W.page.booth.saved : W.page.booth.cleared };
  } catch (err) {
    return failed(err, "save the booth rates");
  }
}

const removedSchema = z.object({ seriesId: z.uuid(), removed: z.boolean() });

export async function setSeriesRemovedAction(input: z.input<typeof removedSchema>): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = removedSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Choose the event." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_series_removed", { p_series_id: parsed.data.seriesId, p_removed: parsed.data.removed });
    if (error) return { ok: false, error: plainEventsError(error, parsed.data.removed ? "Could not delete the event. Try again." : "Could not undo. Try again.") };
    revalidatePath("/events", "layout");
    return { ok: true, message: parsed.data.removed ? W.overview.deleted : W.overview.restored };
  } catch (err) {
    return failed(err, input.removed === false ? "undo" : "delete the event");
  }
}
