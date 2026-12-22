"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { savePastedPage } from "@/modules/collectors/server";
import { addEventFromSource, saveFileSource, saveTextSource, type SaveSourceResult } from "@/modules/evidence/server";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { PEOPLE_DONE_WORDS, PUBLISHER_CHOICES } from "@/shared/ui/words";
import { editionDate, editionTitle, placeAndDate } from "../rules/format";
import { APPEARANCE_ROLES, COMMUNITY_TYPES, COMMUNITY_TYPE_WORDS } from "../rules/vocab";
import { plainEventsError } from "./errors";
import { englishNames } from "./v7-queries";
import type { CommunityOption, EditionOption, EventsActionResult } from "./types";

// Server actions for events and communities on the person page (P6a). Each
// checks the session, Zod-parses its input and calls an audited RPC with the
// user's client. Event editions are created only from a name in a saved
// source (a web page, pasted text, a file or a team note; S-local-11), through
// the evidence module's addEventFromSource.

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : undefined));

function done(message: string): EventsActionResult {
  revalidatePath("/people/[id]", "page");
  return { ok: true, message };
}

/** Characters that break PostgREST `or=(…)` / `ilike` syntax. */
const sanitize = (q: string) => q.replace(/[%_,()*\\:"'.]/g, " ").replace(/\s+/g, " ").trim();
const searchSchema = z.object({ q: z.string().max(100) });

/** Event editions whose series name or edition label matches (≤ 30, newest first). */
export async function searchEditionsAction(input: z.input<typeof searchSchema>): Promise<EditionOption[]> {
  await requireUser();
  const parsed = searchSchema.safeParse(input);
  if (!parsed.success) return [];
  const q = sanitize(parsed.data.q);
  if (q.length < 2) return [];
  const supabase = await createClient();

  const { data: seriesRows, error: seriesError } = await supabase
    .from("event_series")
    .select("id")
    .ilike("name", `%${q}%`)
    .limit(30);
  if (seriesError) throw new Error("The search did not work. Try again.");
  const seriesIds = z.array(z.object({ id: z.uuid() })).parse(seriesRows).map((s) => s.id);
  const ors = [`edition_label.ilike.%${q}%`];
  if (seriesIds.length > 0) ors.push(`series_id.in.(${seriesIds.join(",")})`);

  const { data, error } = await supabase
    .from("event_edition")
    .select("id, edition_label, city, start_date, date_precision, year, event_series(name)")
    .or(ors.join(","))
    .order("year", { ascending: false, nullsFirst: false })
    .order("start_date", { ascending: false, nullsFirst: false })
    .limit(30);
  if (error) throw new Error("The search did not work. Try again.");
  const rows = z
    .array(
      z.object({
        id: z.uuid(),
        edition_label: z.string(),
        city: z.string().nullable(),
        start_date: z.string().nullable(),
        date_precision: z.string().nullable(),
        year: z.number().int().nullable(),
        event_series: z.object({ name: z.string() }),
      }),
    )
    .parse(data);
  const en = await englishNames(rows.map((e) => e.event_series.name));
  return rows
    .map((e) => ({
      id: e.id,
      name: editionTitle(en.get(e.event_series.name) ?? e.event_series.name, e.edition_label, e.event_series.name),
      detail: placeAndDate(e.city, editionDate(e.start_date, e.date_precision, e.year)),
    }));
}

/** Communities by name (≤ 20). */
export async function searchCommunitiesAction(input: z.input<typeof searchSchema>): Promise<CommunityOption[]> {
  await requireUser();
  const parsed = searchSchema.safeParse(input);
  if (!parsed.success) return [];
  const q = sanitize(parsed.data.q);
  if (q.length < 2) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("community")
    .select("id, name, community_type, platform")
    .ilike("name", `%${q}%`)
    .order("name")
    .limit(20);
  if (error) throw new Error("The search did not work. Try again.");
  return z
    .array(
      z.object({
        id: z.uuid(),
        name: z.string(),
        community_type: z.enum(COMMUNITY_TYPES).nullable().catch(null),
        platform: z.string().nullable(),
      }),
    )
    .parse(data)
    .map((c) => ({
      id: c.id,
      name: c.name,
      detail: [c.community_type ? COMMUNITY_TYPE_WORDS[c.community_type] : null, c.platform].filter(Boolean).join(" · ") || null,
    }));
}

const appearanceSchema = z.object({
  personId: z.uuid(),
  editionId: z.uuid(),
  role: z.enum(APPEARANCE_ROLES),
  topic: optionalText(500),
  proofClaimId: z.uuid().nullish().transform((v) => v ?? undefined),
});

/** "Add event": this person at an existing event edition, optionally backed by one of their facts. */
export async function addAppearanceAction(input: z.input<typeof appearanceSchema>): Promise<EventsActionResult> {
  await requireUser();
  const parsed = appearanceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Pick an event and their role there." };
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_appearance", {
    p_person_id: d.personId,
    p_edition_id: d.editionId,
    p_role: d.role,
    p_topic: d.topic,
    p_evidence_claim_id: d.proofClaimId,
  });
  if (error) return { ok: false, message: plainEventsError(error) };
  return done(PEOPLE_DONE_WORDS.appearanceAdded);
}

const publisherChoice = z.enum(PUBLISHER_CHOICES.map((c) => c.value) as [string, ...string[]]);
const publisherTier = (v: string) => {
  const c = PUBLISHER_CHOICES.find((x) => x.value === v);
  return { tier: c?.tier ?? "strong", isPrimaryPublisher: c?.isPrimaryPublisher ?? false } as const;
};

const newEventFields = {
  personId: z.uuid(),
  role: z.enum(APPEARANCE_ROLES),
  topic: optionalText(500),
  proofClaimId: z.uuid().nullish().transform((v) => v ?? undefined),
  eventName: z.string().trim().min(2, "Give the event name.").max(300),
  year: z.coerce.number().int().min(1990).max(2100).nullish().transform((v) => v ?? undefined),
  city: optionalText(200),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Country is a two-letter code, e.g. US.")
    .nullish()
    .or(z.literal("").transform(() => undefined))
    .transform((v) => v ?? undefined),
};

const fromSourceSchema = z.object({
  ...newEventFields,
  source: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("page"), url: z.string().trim().min(1, "Paste the page address.").max(2048), publisher: publisherChoice }),
    z.object({
      kind: z.literal("pasted_text"),
      text: z.string().trim().min(10, "Paste the text that names the event.").max(200_000),
      capturedFrom: z.string().trim().min(2, "Say where the text is from.").max(300),
      publisher: publisherChoice,
    }),
    z.object({
      kind: z.literal("team_note"),
      howWeKnow: z.string().trim().min(5, "Say how you know, e.g. \u201cMet her at booth 12\u201d.").max(2000),
    }),
  ]),
});
export type AddAppearanceFromSourceInput = z.input<typeof fromSourceSchema>;

/**
 * "Add event" when the event is not saved yet: save the source (web page,
 * pasted text or a team note), create or match the event from its name in
 * that text, then add this person's appearance. One write path, all audited.
 */
export async function addAppearanceFromSourceAction(input: AddAppearanceFromSourceInput): Promise<EventsActionResult> {
  await requireUser();
  const parsed = fromSourceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the event details." };
  const d = parsed.data;
  const src = d.source;

  const saved =
    src.kind === "page"
      ? await savePastedPage({ url: src.url, ...publisherTier(src.publisher) })
      : src.kind === "pasted_text"
        ? await saveTextSource({
            kind: "pasted_text",
            text: src.text,
            capturedFrom: src.capturedFrom,
            title: `Pasted text: ${d.eventName}`,
            ...publisherTier(src.publisher),
          })
        : await saveTextSource({
            kind: "team_note",
            // The note names the event in the author's own words, so the event comes from this text.
            text: [`${d.eventName}${d.city ? `, ${d.city}` : ""}${d.year && !d.eventName.includes(String(d.year)) ? ` (${d.year})` : ""}`, src.howWeKnow].join("\n\n"),
            capturedFrom: "Seen by our team",
            title: `Team note: ${d.eventName}`,
            tier: "primary", // S-local-81
            isPrimaryPublisher: false,
          });
  const where = src.kind === "page" ? "The page is in Saved pages." : src.kind === "pasted_text" ? "The text is in Saved pages." : "Your note is saved with your name.";
  return eventAndAppearance(saved, d, where);
}

type NewEventFields = z.output<z.ZodObject<typeof newEventFields>>;

/** Shared tail: event from the saved source's text, then this person's appearance there. */
async function eventAndAppearance(saved: SaveSourceResult, d: NewEventFields, where: string): Promise<EventsActionResult> {
  if (!saved.ok) return { ok: false, message: saved.message };

  const event = await addEventFromSource({
    itemId: saved.itemId,
    text: saved.text,
    eventName: d.eventName,
    year: d.year,
    city: d.city,
    country: d.country,
  });
  if (!event.ok) {
    // The source is saved either way; say so, so nobody uploads it twice.
    return { ok: false, message: `${event.message} What you added is already saved, so fix the event name and try again.` };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_appearance", {
    p_person_id: d.personId,
    p_edition_id: event.editionId,
    p_role: d.role,
    p_topic: d.topic,
    p_evidence_claim_id: d.proofClaimId,
  });
  if (error) return { ok: false, message: plainEventsError(error) };
  return done(`${event.created ? "Added" : "Found"} ${event.editionLabel} and their role there. ${where}`);
}

const fromFileSchema = z.object({
  ...newEventFields,
  file: z.instanceof(File, { error: "Choose a file." }).refine((f) => f.size > 0, "Choose a file."),
  capturedFrom: z.string().trim().min(2, "Say where the file is from.").max(300),
  publisher: publisherChoice,
});

/** FormData field → string, or undefined when absent or not text. */
const field = (formData: FormData, name: string) => {
  const v = formData.get(name);
  return typeof v === "string" ? v : undefined;
};

/**
 * "Add event" from an uploaded file (PDF, Word or plain text): save the file
 * (its text must be readable, no AI yet), create or match the event from its
 * name in that text, then add this person's appearance. Files can't travel as
 * plain JSON, so this action takes FormData.
 */
export async function addAppearanceFromFileAction(formData: FormData): Promise<EventsActionResult> {
  await requireUser();
  const parsed = fromFileSchema.safeParse({
    personId: field(formData, "personId"),
    role: field(formData, "role"),
    topic: field(formData, "topic"),
    proofClaimId: field(formData, "proofClaimId") || undefined,
    eventName: field(formData, "eventName"),
    year: field(formData, "year") || undefined,
    city: field(formData, "city"),
    country: field(formData, "country") ?? "",
    file: formData.get("file"),
    capturedFrom: field(formData, "capturedFrom"),
    publisher: field(formData, "publisher"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the event details." };
  const d = parsed.data;
  const saved = await saveFileSource({ file: d.file, capturedFrom: d.capturedFrom, ...publisherTier(d.publisher) });
  return eventAndAppearance(saved, d, "The file is in Saved pages.");
}

const membershipSchema = z
  .object({
    personId: z.uuid(),
    communityId: z.uuid().nullish(),
    newCommunity: z
      .object({
        name: z.string().trim().min(2).max(200),
        type: z.enum(COMMUNITY_TYPES).nullish(),
        url: z.url().max(500).nullish().or(z.literal("")),
      })
      .nullish(),
    role: optionalText(200),
    since: z.iso.date().nullish().transform((v) => v ?? undefined),
    proofClaimId: z.uuid().nullish().transform((v) => v ?? undefined),
  })
  .refine((v) => Boolean(v.communityId) !== Boolean(v.newCommunity), { message: "Pick one community, or name a new one." });

/** "Add community": join an existing community, or create it first and then join. */
export async function addMembershipAction(input: z.input<typeof membershipSchema>): Promise<EventsActionResult> {
  await requireUser();
  const parsed = membershipSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Pick a community, or give a new one a name (at least 2 characters)." };
  const d = parsed.data;
  const supabase = await createClient();

  let communityId = d.communityId ?? null;
  if (!communityId && d.newCommunity) {
    const { data, error } = await supabase.rpc("create_community", {
      p_name: d.newCommunity.name,
      p_type: d.newCommunity.type ?? undefined,
      p_url: d.newCommunity.url || undefined,
    });
    if (error) return { ok: false, message: plainEventsError(error) };
    const created = z.uuid().safeParse(data);
    if (!created.success) return { ok: false, message: "The community was not saved. Try again." };
    communityId = created.data;
  }
  if (!communityId) return { ok: false, message: "Pick a community." };

  const { error } = await supabase.rpc("add_membership", {
    p_person_id: d.personId,
    p_community_id: communityId,
    p_role: d.role,
    p_since: d.since,
    p_evidence_claim_id: d.proofClaimId,
  });
  if (error) {
    const base = plainEventsError(error);
    return {
      ok: false,
      message: d.newCommunity ? `The community was created, but they were not added to it: ${base}` : base,
    };
  }
  return done(PEOPLE_DONE_WORDS.membershipAdded);
}
