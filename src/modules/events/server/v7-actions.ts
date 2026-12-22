"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { savePastedPage } from "@/modules/collectors/server";
import { addEventFromSource, saveTextSource } from "@/modules/evidence/server";
import type { ActionResult } from "@/shared/kit";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { PUBLISHER_CHOICES, V7_EVENT_WORDS as W } from "@/shared/ui/words";
import { APPEARANCE_ROLES, MEETING_STATUSES, PARTICIPATION_DECISIONS, PARTICIPATION_KINDS } from "../rules/vocab";
import { plainEventsError } from "./errors";

/**
 * V7 Events writes (V7-6, S-local-38). Each action: session → Zod → audited
 * RPC with the user's client → ActionResult in plain words. Event editions
 * are created only from a name in a saved source (mentions before records)
 * or, for a known series, as an Expected edition (FR-EVT-5).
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
const optional = (v: string) => (v === "" ? undefined : v);
const firstIssue = (e: z.ZodError, fallback: string) => e.issues[0]?.message ?? fallback;

/* ---------------- Decide Go/No-Go ---------------- */

const decideSchema = z.object({
  editionId: z.uuid(),
  decision: z.enum(PARTICIPATION_DECISIONS, { error: "Choose Go, Maybe, No-Go or Not decided." }),
  kind: z.enum(PARTICIPATION_KINDS).optional(),
  owner: z.uuid().optional(),
  budget: z.coerce.number().min(0, "The budget can't be negative.").max(1e12).optional(),
  currency: z.string().toUpperCase().regex(/^[A-Z]{3}$/, "Currency is a three-letter code, e.g. EUR.").optional(),
  note: z.string().max(2000).optional(),
});

export async function decideGoNoGoAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = decideSchema.safeParse({
      editionId: str(fd, "editionId"),
      decision: str(fd, "decision"),
      kind: optional(str(fd, "kind")),
      owner: optional(str(fd, "owner")),
      budget: optional(str(fd, "budget")),
      currency: optional(str(fd, "currency")),
      note: optional(str(fd, "note")),
    });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, "Check the form.") };
    const d = parsed.data;
    let kind = d.kind;
    if (d.decision === "no_go") kind = "not_attending";
    if (d.decision === "go" && kind === "not_attending") return { ok: false, error: "Go means we take part. Choose how, or choose No-Go." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_event_participation", {
      p_edition_id: d.editionId,
      p_decision: d.decision,
      p_kind: kind,
      p_owner_user_id: d.owner,
      p_budget: d.budget,
      p_currency: d.budget !== undefined ? (d.currency ?? "EUR") : undefined,
      p_note: d.note,
    });
    if (error) return { ok: false, error: plainEventsError(error, "Could not save the Go/No-Go. Try again.") };
    return done(W.done.decided);
  } catch (err) {
    return failed(err, "save the Go/No-Go");
  }
}

/* ---------------- Meetings ---------------- */

const meetingSchema = z.object({
  editionId: z.uuid(),
  personId: z.uuid({ error: "Choose a contact." }),
  accountId: z.uuid().optional(),
  // <input type="datetime-local"> gives "2028-04-25T10:30"; stored as UTC and shown as written.
  meetAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Give a date and time.")
    .optional(),
  owner: z.uuid().optional(),
  goal: z.string().max(1000).optional(),
});

export async function addMeetingAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = meetingSchema.safeParse({
      editionId: str(fd, "editionId"),
      personId: str(fd, "personId"),
      accountId: optional(str(fd, "accountId")),
      meetAt: optional(str(fd, "meetAt")),
      owner: optional(str(fd, "owner")),
      goal: optional(str(fd, "goal")),
    });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, "Choose a contact.") };
    const d = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase.rpc("add_event_meeting", {
      p_edition_id: d.editionId,
      p_person_id: d.personId,
      p_account_id: d.accountId,
      p_meet_at: d.meetAt ? `${d.meetAt}:00Z` : undefined,
      p_owner_user_id: d.owner,
      p_goal: d.goal,
    });
    if (error) return { ok: false, error: plainEventsError(error, "Could not add the meeting. Try again.") };
    revalidatePath("/accounts", "layout");
    return done(W.done.meeting);
  } catch (err) {
    return failed(err, "add the meeting");
  }
}

const statusSchema = z.object({ meetingId: z.uuid(), status: z.enum(MEETING_STATUSES) });

export async function setMeetingStatusAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = statusSchema.safeParse({ meetingId: str(fd, "meetingId"), status: str(fd, "status") });
    if (!parsed.success) return { ok: false, error: "Unknown meeting." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_event_meeting_status", { p_meeting_id: parsed.data.meetingId, p_status: parsed.data.status });
    if (error) return { ok: false, error: plainEventsError(error, "Could not update the meeting. Try again.") };
    revalidatePath("/accounts", "layout");
    return done(W.done.meetingStatus);
  } catch (err) {
    return failed(err, "update the meeting");
  }
}

/* ---------------- Attendees ---------------- */

const attendeeSchema = z.object({
  editionId: z.uuid(),
  personId: z.uuid({ error: "Choose a contact." }),
  role: z.enum(APPEARANCE_ROLES, { error: "Choose their role at the event." }),
  topic: z.string().max(500).optional(),
});

/** "Add attendees": a contact at this edition, through the existing add_appearance RPC. */
export async function addAttendeeAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = attendeeSchema.safeParse({ editionId: str(fd, "editionId"), personId: str(fd, "personId"), role: str(fd, "role"), topic: optional(str(fd, "topic")) });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, "Choose a contact and their role.") };
    const d = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase.rpc("add_appearance", { p_person_id: d.personId, p_edition_id: d.editionId, p_role: d.role, p_topic: d.topic });
    if (error) return { ok: false, error: plainEventsError(error, "Could not add the attendee. Try again.") };
    return done(W.done.attendee);
  } catch (err) {
    return failed(err, "add the attendee");
  }
}

/* ---------------- Search contacts (pickers) ---------------- */

const sanitize = (q: string) => q.replace(/[%_,()*\\:"'.]/g, " ").replace(/\s+/g, " ").trim();
export type ContactOption = { id: string; name: string; accountId: string | null; accountName: string | null };

export async function searchContactsForEventAction(input: { q: string }): Promise<ContactOption[]> {
  await requireUser();
  const q = sanitize(String(input?.q ?? "").slice(0, 100));
  if (q.length < 2) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("person").select("id, full_name").is("merged_into_id", null).ilike("full_name", `%${q}%`).order("full_name").limit(20);
  if (error) throw new Error("The search did not work. Try again.");
  const ids = (data ?? []).map((p) => p.id);
  const jobs = ids.length
    ? await supabase.from("employment").select("person_id, account_id, account:account_id(canonical_name)").in("person_id", ids).is("end_date", null)
    : { data: [] };
  const job = new Map(
    z
      .array(z.object({ person_id: z.uuid(), account_id: z.uuid(), account: z.object({ canonical_name: z.string() }).nullable() }))
      .catch([])
      .parse(jobs.data ?? [])
      .map((j) => [j.person_id, j]),
  );
  return (data ?? []).map((p) => ({ id: p.id, name: p.full_name, accountId: job.get(p.id)?.account_id ?? null, accountName: job.get(p.id)?.account?.canonical_name ?? null }));
}

/* ---------------- Add edition (series record) ---------------- */

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Dates are day, month and year.");
const editionSchema = z.object({
  seriesId: z.uuid(),
  year: z.coerce.number({ error: "Give the year." }).int().min(1990, "Give the year.").max(2100, "Give the year."),
  start: isoDay.optional(),
  end: isoDay.optional(),
  url: z.url("The event website must be a full address (https://…).").max(2000).optional(),
});

/** Add an edition by year (Expected, FR-EVT-5); with the organiser's dates it is Confirmed (set_edition_dates). */
export async function addEditionAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = editionSchema.safeParse({ seriesId: str(fd, "seriesId"), year: str(fd, "year"), start: optional(str(fd, "start")), end: optional(str(fd, "end")), url: optional(str(fd, "url")) });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, "Check the edition.") };
    const d = parsed.data;
    if (d.end && !d.start) return { ok: false, error: "Give the start date too." };
    if (d.end && d.start && d.end < d.start) return { ok: false, error: "The end date is before the start date." };
    const supabase = await createClient();
    const label = String(d.year);
    const { data: id, error } = await supabase.rpc("create_edition", { p_series_id: d.seriesId, p_edition_label: label, p_year: d.year, p_status: "expected", p_url: d.url });
    if (error) return { ok: false, error: error.code === "23505" ? `The ${label} edition is already there.` : plainEventsError(error, "Could not add the edition. Try again.") };
    if (d.start) {
      const r = await supabase.rpc("set_edition_dates", { p_edition_id: id, p_start: d.start, p_end: d.end });
      if (r.error) return { ok: false, error: `The ${label} edition was added, but its dates were not saved: ${plainEventsError(r.error)}` };
    }
    return done(W.done.edition(label));
  } catch (err) {
    return failed(err, "add the edition");
  }
}

/* ---------------- Add event (events list) ---------------- */

const publisher = z.enum(PUBLISHER_CHOICES.map((c) => c.value) as [string, ...string[]], { error: "Say who published it." });
const publisherTier = (v: string) => {
  const c = PUBLISHER_CHOICES.find((x) => x.value === v);
  return { tier: c?.tier ?? "strong", isPrimaryPublisher: c?.isPrimaryPublisher ?? false } as const;
};
const addEventSchema = z.object({
  eventName: z.string().min(2, "Give the event name.").max(300),
  year: z.coerce.number().int().min(1990).max(2100).optional(),
  city: z.string().max(200).optional(),
  country: z.string().toUpperCase().regex(/^[A-Z]{2}$/, "Country is a two-letter code, e.g. BE.").optional(),
  source: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("page"), url: z.string().min(1, "Paste the page address.").max(2048), publisher }),
    z.object({ kind: z.literal("pasted_text"), text: z.string().min(10, "Paste the text that names the event.").max(200_000), capturedFrom: z.string().min(2, "Say where the text is from.").max(300), publisher }),
    z.object({ kind: z.literal("team_note"), howWeKnow: z.string().min(5, "Say how you know.").max(2000) }),
  ]),
});

/**
 * "Add event": save the source first (web page, pasted text or a team note),
 * then the evidence module turns the event name in its text into a mention →
 * series and edition (addEventFromSource, the same path as the contact page).
 */
export async function addEventAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const kind = str(fd, "sourceKind");
    const parsed = addEventSchema.safeParse({
      eventName: str(fd, "eventName"),
      year: optional(str(fd, "year")),
      city: optional(str(fd, "city")),
      country: optional(str(fd, "country")),
      source:
        kind === "page"
          ? { kind, url: str(fd, "url"), publisher: str(fd, "publisher") }
          : kind === "pasted_text"
            ? { kind, text: str(fd, "text"), capturedFrom: str(fd, "capturedFrom"), publisher: str(fd, "publisher") }
            : { kind: "team_note", howWeKnow: str(fd, "howWeKnow") },
    });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, "Check the event details.") };
    const d = parsed.data;
    const src = d.source;
    const saved =
      src.kind === "page"
        ? await savePastedPage({ url: src.url, ...publisherTier(src.publisher) })
        : src.kind === "pasted_text"
          ? await saveTextSource({ kind: "pasted_text", text: src.text, capturedFrom: src.capturedFrom, title: `Pasted text: ${d.eventName}`, ...publisherTier(src.publisher) })
          : await saveTextSource({
              kind: "team_note",
              text: [`${d.eventName}${d.city ? `, ${d.city}` : ""}${d.year && !d.eventName.includes(String(d.year)) ? ` (${d.year})` : ""}`, src.howWeKnow].join("\n\n"),
              capturedFrom: "Seen by our team",
              title: `Team note: ${d.eventName}`,
              tier: "primary", // S-local-81
              isPrimaryPublisher: false,
            });
    if (!saved.ok) return { ok: false, error: saved.message };
    const event = await addEventFromSource({ itemId: saved.itemId, text: saved.text, eventName: d.eventName, year: d.year, city: d.city, country: d.country });
    if (!event.ok) return { ok: false, error: `${event.message} What you added is already saved, so fix the event name and try again.` };
    return done(`${event.created ? "Added" : "Found"} ${event.editionLabel}.`);
  } catch (err) {
    return failed(err, "add the event");
  }
}
