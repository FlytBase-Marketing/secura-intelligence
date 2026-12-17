"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/shared/auth/session";
import { FIELD_TYPES, OPTION_COLORS, fieldNameFromLabel } from "../rules/fields";
import { DECISIONS, INDUSTRIES, decisionChange, priorityChange } from "../rules/groups";
import { eventsDb, eventsDbConfigured } from "./client";
import type { EventResearchResult } from "./types";

// Server Actions for the Event research section. Each one: session → Zod → a function of the events database,
// with the signed-in person as the actor (source MANUAL). The database logs every change in the record's activity.

const ident = z.string().regex(/^[a-z][a-z0-9_]{0,40}$/);
const uuid = z.uuid();
const cellValue = z.union([z.string().max(20_000), z.number(), z.boolean(), z.null(), z.array(z.string().max(200)).max(50)]);

async function actor(): Promise<string> {
  const user = await requireUser();
  return user.email ?? user.id;
}

type RpcError = { code?: string | null; message?: string | null };
/** The database's own messages are written for people; codes without one get plain words here. */
function plain(e: RpcError): string {
  if (e.code === "23505") return "That name is already taken.";
  if (e.code === "23514") return "This row needs where it came from: a source, or who recorded it and a note.";
  if (e.code === "22P02") return "That value does not fit this field.";
  return e.message?.trim() || "The change was not saved. Try again.";
}

async function run(what: () => Promise<{ data: unknown; error: RpcError | null }>): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  if (!eventsDbConfigured()) return { ok: false, error: "The events database is not set up." };
  try {
    const { data, error } = await what();
    if (error) return { ok: false, error: plain(error) };
    revalidatePath("/event-research", "layout");
    return { ok: true, data };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: "The events database did not answer. Try again." };
  }
}

export async function updateFieldAction(input: { object: string; id: string; field: string; value: unknown }): Promise<EventResearchResult> {
  const p = z.object({ object: ident, id: uuid, field: ident, value: cellValue }).safeParse(input);
  if (!p.success) return { ok: false, error: "That value does not fit this field." };
  const name = await actor();
  const res = await run(async () =>
    eventsDb().rpc("update_record", { p_object: p.data.object, p_id: p.data.id, p_values: { [p.data.field]: p.data.value }, p_source: "MANUAL", p_actor: name }),
  );
  return res.ok ? { ok: true } : res;
}

export async function createRecordAction(input: { object: string; name: string }): Promise<EventResearchResult> {
  const p = z.object({ object: ident, name: z.string().trim().min(1).max(300) }).safeParse(input);
  if (!p.success) return { ok: false, error: "Give it a name." };
  const name = await actor();
  const res = await run(async () =>
    eventsDb().rpc("create_record", { p_object: p.data.object, p_values: { name: p.data.name }, p_source: "MANUAL", p_actor: name }),
  );
  if (!res.ok) return res;
  return { ok: true, id: typeof res.data === "string" ? res.data : undefined };
}

export async function deleteRecordAction(input: { object: string; id: string }): Promise<EventResearchResult> {
  const p = z.object({ object: ident, id: uuid }).safeParse(input);
  if (!p.success) return { ok: false, error: "It was not found. Reload the page." };
  const name = await actor();
  const res = await run(async () => eventsDb().rpc("delete_record", { p_object: p.data.object, p_id: p.data.id, p_source: "MANUAL", p_actor: name }));
  return res.ok ? { ok: true } : res;
}

export async function restoreRecordAction(input: { object: string; id: string }): Promise<EventResearchResult> {
  const p = z.object({ object: ident, id: uuid }).safeParse(input);
  if (!p.success) return { ok: false, error: "It was not found. Reload the page." };
  const name = await actor();
  const res = await run(async () => eventsDb().rpc("restore_record", { p_object: p.data.object, p_id: p.data.id, p_source: "MANUAL", p_actor: name }));
  return res.ok ? { ok: true } : res;
}

/** Add a field: a real column in the events database, shown in the view it was added from. */
export async function createFieldAction(input: {
  object: string;
  label: string;
  type: string;
  options?: string;
  relationObject?: string;
  description?: string;
  view?: string;
}): Promise<EventResearchResult> {
  const p = z
    .object({
      object: ident,
      label: z.string().trim().min(1).max(60),
      type: z.enum(FIELD_TYPES),
      options: z.string().max(2000).optional(),
      relationObject: ident.optional(),
      description: z.string().trim().max(300).optional(),
      view: uuid.optional(),
    })
    .safeParse(input);
  if (!p.success) return { ok: false, error: "Give the field a name and a type." };
  await actor();
  const column = fieldNameFromLabel(p.data.label);
  if (!column) return { ok: false, error: "Use letters or digits in the field name." };
  const isSelect = p.data.type === "SELECT" || p.data.type === "MULTI_SELECT";
  const values = [...new Set((p.data.options ?? "").split(",").map((x) => x.trim()).filter(Boolean))];
  if (isSelect && values.length === 0) return { ok: false, error: "List the options, separated by commas." };
  if (p.data.type === "RELATION" && !p.data.relationObject) return { ok: false, error: "Pick what this field links to." };
  const res = await run(async () =>
    eventsDb().rpc("create_field", {
      p_object: p.data.object,
      p_name: column,
      p_label: p.data.label,
      p_type: p.data.type,
      p_options: isSelect ? values.map((value, i) => ({ value, color: OPTION_COLORS[i % OPTION_COLORS.length] })) : [],
      p_relation_object: p.data.type === "RELATION" ? p.data.relationObject : null,
      p_description: p.data.description || null,
      p_view: p.data.view ?? null,
    }),
  );
  return res.ok ? { ok: true } : res;
}

export async function reviewSuggestionAction(input: { id: string; decision: "accept" | "dismiss" }): Promise<EventResearchResult> {
  const p = z.object({ id: uuid, decision: z.enum(["accept", "dismiss"]) }).safeParse(input);
  if (!p.success) return { ok: false, error: "This suggestion is not open any more." };
  const name = await actor();
  const res = await run(async () => eventsDb().rpc(p.data.decision === "accept" ? "accept_suggestion" : "dismiss_suggestion", { p_id: p.data.id, p_actor: name }));
  return res.ok ? { ok: true } : res;
}

/** Records to pick from in a Relation cell. */
export async function searchRecordsAction(input: { object: string; q: string }): Promise<Array<{ id: string; name: string }>> {
  const p = z.object({ object: ident, q: z.string().max(100) }).safeParse(input);
  if (!p.success || !eventsDbConfigured()) return [];
  await actor();
  try {
    const { data, error } = await eventsDb().rpc("list_records", { p_object: p.data.object, p_search: p.data.q.trim() || null, p_limit: 12, p_offset: 0 });
    if (error) return [];
    const rows = z.object({ rows: z.array(z.object({ id: z.string(), name: z.string().nullable() })) }).safeParse(data);
    return rows.success ? rows.data.rows.map((r) => ({ id: r.id, name: r.name ?? "No name" })) : [];
  } catch (err) {
    unstable_rethrow(err);
    return [];
  }
}

// ───────── the main page and the event page ─────────

/** Priority / Not priority. Not priority also saves Decision = Skip, in the same change (the user's rule, 17 Dec 2026). */
export async function setPriorityAction(input: { id: string; priority: boolean }): Promise<EventResearchResult> {
  const p = z.object({ id: uuid, priority: z.boolean() }).safeParse(input);
  if (!p.success) return { ok: false, error: "It was not found. Reload the page." };
  const name = await actor();
  const res = await run(async () => {
    const cur = await eventsDb().rpc("get_record", { p_object: "event", p_id: p.data.id });
    if (cur.error) return cur;
    const decision = z.object({ record: z.object({ decision: z.string().nullable() }) }).safeParse(cur.data);
    const values = priorityChange(p.data.priority, decision.success ? decision.data.record.decision : null);
    return eventsDb().rpc("update_record", { p_object: "event", p_id: p.data.id, p_values: values, p_source: "MANUAL", p_actor: name });
  });
  return res.ok ? { ok: true } : res;
}

/** Pick how we go. A way of going makes the event a priority; Skip or No-go makes it not a priority. */
export async function setDecisionAction(input: { id: string; decision: string | null }): Promise<EventResearchResult> {
  const p = z.object({ id: uuid, decision: z.enum(DECISIONS).nullable() }).safeParse(input);
  if (!p.success) return { ok: false, error: "Pick one of the listed decisions." };
  const name = await actor();
  const res = await run(async () =>
    eventsDb().rpc("update_record", { p_object: "event", p_id: p.data.id, p_values: decisionChange(p.data.decision), p_source: "MANUAL", p_actor: name }),
  );
  return res.ok ? { ok: true } : res;
}

const CHILD = { team_note: "Write the note first.", key_signal: "Write the signal first.", event_source: "Give the source a title and a link." } as const;

/** Add a team note, a key signal or a source to an event. */
export async function addToEventAction(input: { object: keyof typeof CHILD; event: string; name: string; kind?: string; link?: string }): Promise<EventResearchResult> {
  const p = z
    .object({
      object: z.enum(["team_note", "key_signal", "event_source"]),
      event: uuid,
      name: z.string().trim().min(1).max(2000),
      kind: z.enum(["For", "Against", "Open question"]).optional(),
      link: z.string().trim().regex(/^https?:\/\/\S+$/i).optional(),
    })
    .safeParse(input);
  if (!p.success) return { ok: false, error: CHILD[input.object] ?? "Check the fields and try again." };
  if (p.data.object === "event_source" && !p.data.link) return { ok: false, error: CHILD.event_source };
  const name = await actor();
  const values: Record<string, unknown> = { name: p.data.name, event: p.data.event };
  if (p.data.object === "key_signal") values.kind = p.data.kind ?? "For";
  if (p.data.object === "event_source") values.link = p.data.link;
  const res = await run(async () => eventsDb().rpc("create_record", { p_object: p.data.object, p_values: values, p_source: "MANUAL", p_actor: name }));
  return res.ok ? { ok: true } : res;
}

const DECK_EXT = /\.(pdf|ppt|pptx|key)$/i;
const DECK_MAX = 15 * 1024 * 1024;

/** Upload a deck (PDF, PowerPoint or Keynote, up to 15 MB) to the events project's private bucket. */
export async function uploadDeckAction(form: FormData): Promise<EventResearchResult> {
  const event = uuid.safeParse(form.get("event"));
  const file = form.get("file");
  if (!event.success || !(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a file first." };
  if (!DECK_EXT.test(file.name)) return { ok: false, error: "Upload a PDF, PowerPoint or Keynote file." };
  if (file.size > DECK_MAX) return { ok: false, error: "This file is over 15 MB. Add it as a link in Sources." };
  const name = await actor();
  const safe = file.name.normalize("NFKD").replace(/[^\w.\- ]+/g, "").trim().slice(-120) || "deck";
  const path = `${event.data}/${crypto.randomUUID()}-${safe}`;
  const res = await run(async () => {
    const up = await eventsDb().storage.from("event-decks").upload(path, file, { contentType: file.type || "application/octet-stream" });
    if (up.error) return { data: null, error: { message: "The file could not be uploaded. Try again." } };
    return eventsDb().rpc("create_record", { p_object: "deck", p_values: { name: file.name.slice(0, 200), event: event.data, file_path: path, size: file.size }, p_source: "MANUAL", p_actor: name });
  });
  return res.ok ? { ok: true } : res;
}

/** Set an event's Industry by hand (Security, Both or Drone), or clear it so it is worked out from who attends again. */
export async function setIndustryAction(input: { id: string; industry: string | null }): Promise<EventResearchResult> {
  const p = z.object({ id: uuid, industry: z.enum(INDUSTRIES).nullable() }).safeParse(input);
  if (!p.success) return { ok: false, error: "Pick Security, Both or Drone." };
  const name = await actor();
  const res = await run(async () =>
    eventsDb().rpc("update_record", { p_object: "event", p_id: p.data.id, p_values: { industry: p.data.industry }, p_source: "MANUAL", p_actor: name }),
  );
  return res.ok ? { ok: true } : res;
}
