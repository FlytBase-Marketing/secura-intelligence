import "server-only";
import { z } from "zod";
import type { SummaryRow } from "../rules/groups";
import { eventsDb } from "./client";
import { getRecordPage, listRecords } from "./queries";
import type { RecordPage, RecordRow } from "./types";

// Reads for the main page (Priority events, Calendar) and the event page. All from the events database.

const summarySchema = z.array(
  z.object({ event: z.string(), org: z.string(), name: z.string(), type: z.string().nullable(), dji: z.boolean(), kp: z.boolean(), in27: z.boolean(), past: z.boolean() }),
);

const attendanceSchema = z.array(
  z.object({
    id: z.string(),
    org: z.string(),
    name: z.string(),
    type: z.string().nullable(),
    dji: z.boolean(),
    /** any dock fact (DJI dock Yes or No); missing before migration 009 */
    dock: z.boolean().default(false),
    dock_brand: z.string().nullable(),
    revenue: z.string().nullish(),
    revenue_period: z.string().nullish(),
    kp: z.boolean(),
    year: z.string().nullable(),
    status: z.string().nullable(),
    role: z.string().nullable(),
    person: z.string().nullable(),
    dock_note: z.string().nullable(),
    link: z.string().nullable(),
  }),
);
export type AttendanceRow = z.infer<typeof attendanceSchema>[number];

/** Every event with who is there, grouped by event id. Two calls, whatever the number of events. */
export async function getEventOverview(): Promise<{ events: RecordRow[]; byEvent: Map<string, SummaryRow[]> }> {
  const [list, summary] = await Promise.all([
    listRecords({ object: "event", limit: 1000, offset: 0 }),
    eventsDb().rpc("event_attendance_summary"),
  ]);
  if (summary.error) throw new Error(`Could not read who attends: ${summary.error.message}`);
  const byEvent = new Map<string, SummaryRow[]>();
  for (const r of summarySchema.parse(summary.data)) {
    const rows = byEvent.get(r.event);
    if (rows) rows.push(r);
    else byEvent.set(r.event, [r]);
  }
  return { events: list.rows, byEvent };
}

export type DeckView = { id: string; name: string; size: number | null; url: string | null };
export type EventPageData = {
  page: RecordPage;
  attendance: AttendanceRow[];
  signals: RecordRow[];
  notes: RecordRow[];
  sources: RecordRow[];
  decks: DeckView[];
};

export const DECK_BUCKET = "event-decks";

/** One event with its attendance, key signals, team notes, sources and decks (each deck with a 1-hour link). */
export async function getEventPageData(id: string): Promise<EventPageData | null> {
  const page = await getRecordPage("event", id);
  if (!page) return null;
  const children = (object: string, newestFirst: boolean) =>
    listRecords({ object, filters: [{ field: "event", operator: "eq", value: id }], sorts: [{ field: "created_at", direction: newestFirst ? "desc" : "asc" }], limit: 200, offset: 0 });
  const [att, signals, notes, sources, decks] = await Promise.all([
    eventsDb().rpc("event_attendance", { p_event: id }),
    children("key_signal", false),
    children("team_note", true),
    children("event_source", false),
    children("deck", true),
  ]);
  if (att.error) throw new Error(`Could not read the attendance: ${att.error.message}`);
  const deckViews = await Promise.all(
    decks.rows.map(async (d): Promise<DeckView> => {
      const path = (d as Record<string, unknown>).file_path;
      const size = (d as Record<string, unknown>).size;
      const signed = typeof path === "string" ? await eventsDb().storage.from(DECK_BUCKET).createSignedUrl(path, 3600) : null;
      return { id: d.id, name: d.name ?? "File", size: typeof size === "number" ? size : null, url: signed?.data?.signedUrl ?? null };
    }),
  );
  return { page, attendance: attendanceSchema.parse(att.data), signals: signals.rows, notes: notes.rows, sources: sources.rows, decks: deckViews };
}
