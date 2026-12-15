"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/shared/kit";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { EVENTS_V8_WORDS as W } from "@/shared/ui/words-v8-events";
import { EVENT_SEGMENTS, PARTICIPATION_DECISIONS } from "../rules/vocab";
import { plainEventsError } from "./errors";

/**
 * Events redesign writes (S-local-60). Session → Zod → audited RPC with the user's client.
 * Attending on a card (`set_event_attending`) changes only the decision; owner, budget and note stay.
 */

const failed = (err: unknown, what: string): ActionResult => {
  unstable_rethrow(err);
  console.error(`events: ${what} failed`, err);
  return { ok: false, error: `Could not ${what}. Try again.` };
};
const done = (message: string): ActionResult => {
  revalidatePath("/events", "layout");
  return { ok: true, message };
};
const str = (fd: FormData, name: string) => {
  const v = fd.get(name);
  return typeof v === "string" ? v.trim() : "";
};
const firstIssue = (e: z.ZodError, fallback: string) => e.issues[0]?.message ?? fallback;

/* ---------------- Attending (card and edition header) ---------------- */

const attendingSchema = z.object({ editionId: z.uuid(), decision: z.enum(PARTICIPATION_DECISIONS) });

export async function setAttendingAction(input: { editionId: string; decision: string }): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = attendingSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Choose Yes, Maybe, No or Not set." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_event_attending", { p_edition_id: parsed.data.editionId, p_decision: parsed.data.decision });
    if (error) return { ok: false, error: plainEventsError(error, "Could not save Attending. Try again.") };
    return done(W.attendingSaved);
  } catch (err) {
    return failed(err, "save Attending");
  }
}

/* ---------------- Edition details (venue, organiser email, call for speakers) ---------------- */

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Dates are day, month and year.");
const detailsSchema = z.object({
  editionId: z.uuid(),
  venue: z.string().max(200, "The venue is at most 200 characters.").optional(),
  organiserEmail: z.email("The organiser email is not an email address.").max(254).optional(),
  cfsDeadline: isoDay.optional(),
  cfsUrl: z.url({ protocol: /^https?$/, error: "The call for speakers page starts with http:// or https://." }).optional(),
});
const optional = (v: string) => (v === "" ? undefined : v);

/** S-local-122 (owner, 10 Dec 2026): the edition's website, dates, city and country, and the event's name (S-local-113). */
const infoSchema = z
  .object({
    editionId: z.uuid(),
    name: z.string().min(2, "Give the event's name.").max(300, "The name is at most 300 characters."),
    website: z.url({ protocol: /^https?$/, error: "The website starts with http:// or https://." }).max(2000).optional(),
    start: isoDay.optional(),
    end: isoDay.optional(),
    city: z.string().max(120, "The city is at most 120 characters.").optional(),
    country: z.string().regex(/^[A-Z]{2}$/, "Choose a country.").optional(),
  })
  .refine((v) => !v.end || !!v.start, { message: "Give the start date too.", path: ["start"] })
  .refine((v) => !v.end || !v.start || v.end >= v.start, { message: "The end date is before the start date.", path: ["end"] });

export async function setEditionDetailsAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = detailsSchema.safeParse({
      editionId: str(fd, "editionId"),
      venue: optional(str(fd, "venue")),
      organiserEmail: optional(str(fd, "organiserEmail")),
      cfsDeadline: optional(str(fd, "cfsDeadline")),
      cfsUrl: optional(str(fd, "cfsUrl")),
    });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, "Check the form.") };
    const d = parsed.data;
    const supabase = await createClient();
    // S-local-122 first: its checks (website, dates, country) refuse the whole form before anything is saved.
    const info = await saveEditionInfo(supabase, fd);
    if (!info.ok) return info;
    const { error } = await supabase.rpc("set_edition_details", {
      p_edition_id: d.editionId,
      p_venue: d.venue,
      p_organiser_email: d.organiserEmail,
      p_cfs_deadline: d.cfsDeadline,
      p_cfs_url: d.cfsUrl,
    });
    if (error) return { ok: false, error: plainEventsError(error, "Could not save the details. Try again.") };
    const segments = EVENT_SEGMENTS.filter((s) => fd.get(`segment_${s}`) === "on");
    // S-local-106: the boxes open on the shown tags (from the accounts unless set by hand). Only a change is written,
    // so saving the details never turns the accounts' tags into hand-set ones.
    const shown = EVENT_SEGMENTS.filter((s) => str(fd, "segmentsShown").split(",").includes(s));
    const seriesId = str(fd, "seriesId");
    if (z.uuid().safeParse(seriesId).success && segments.join(",") !== shown.join(",")) {
      const r = await supabase.rpc("set_series_segments", { p_series_id: seriesId, p_segments: segments });
      if (r.error) return { ok: false, error: plainEventsError(r.error, "Saved the details, but not the segment. Try again.") };
    }
    return done(W.saved);
  } catch (err) {
    return failed(err, "save the details");
  }
}

/**
 * S-local-122: website, city and country are written as the form shows them (empty clears). Dates are sent only when
 * a person changed them, so saving other fields never turns an Expected month into confirmed day dates. The name is
 * renamed (S-local-113, old name kept as an alias) only when it changed.
 */
async function saveEditionInfo(supabase: Awaited<ReturnType<typeof createClient>>, fd: FormData): Promise<ActionResult> {
  // The website and country boxes open on what the page shows, which may come from the series or from research; left
  // unchanged, the edition keeps its own value (`…Own`), so a research value is never copied in by saving the form.
  const ownUnlessChanged = (name: string) => (str(fd, name) === str(fd, `${name}Shown`) ? str(fd, `${name}Own`) : str(fd, name));
  const parsed = infoSchema.safeParse({
    editionId: str(fd, "editionId"),
    name: str(fd, "name"),
    website: optional(ownUnlessChanged("website")),
    start: optional(str(fd, "start")),
    end: optional(str(fd, "end")),
    city: optional(str(fd, "city")),
    country: optional(ownUnlessChanged("country")),
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, "Check the form.") };
  const d = parsed.data;
  const datesChanged = `${d.start ?? ""}|${d.end ?? ""}` !== str(fd, "datesShown");
  if (datesChanged && !d.start) return { ok: false, error: "Give the start date." };
  const { error } = await supabase.rpc("set_edition_info", {
    p_edition_id: d.editionId,
    p_url: d.website,
    p_city: d.city,
    p_country_code: d.country,
    ...(datesChanged ? { p_start: d.start, p_end: d.end } : {}),
  });
  if (error) return { ok: false, error: plainEventsError(error, "Could not save the details. Try again.") };
  const seriesId = str(fd, "seriesId");
  if (d.name !== str(fd, "nameShown") && z.uuid().safeParse(seriesId).success) {
    const r = await supabase.rpc("rename_event_series", { p_series_id: seriesId, p_name: d.name, p_reason: "Changed in Edit details" });
    if (r.error) return { ok: false, error: plainEventsError(r.error, "Saved the details, but not the name. Try again.") };
  }
  return { ok: true };
}

/* ---------------- Segment (DFR / SSP) toggles on a card ---------------- */

/** S-local-106: `segments: null` = Reset (back to the accounts present); an array = set by hand. */
const segmentsSchema = z.object({ seriesId: z.uuid(), segments: z.array(z.enum(EVENT_SEGMENTS)).max(2).nullable() });

export async function setSeriesSegmentsAction(input: { seriesId: string; segments: string[] | null }): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = segmentsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Choose DFR, SSP or both." };
    const supabase = await createClient();
    const { seriesId, segments } = parsed.data;
    const { error } = segments === null ? await supabase.rpc("reset_series_segments", { p_series_id: seriesId }) : await supabase.rpc("set_series_segments", { p_series_id: seriesId, p_segments: segments });
    if (error) return { ok: false, error: plainEventsError(error, "Could not save the segment. Try again.") };
    return done(parsed.data.segments === null ? W.segmentsReset : W.segmentsSaved);
  } catch (err) {
    return failed(err, "save the segment");
  }
}
