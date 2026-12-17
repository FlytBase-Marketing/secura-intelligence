import "server-only";
import { cache } from "react";
import { eventsDb } from "./client";
import { describedSchema, listSchema, recordPageSchema, type ObjectDef, type RecordPage, type RecordRow } from "./types";

// Reads from the events database. Callers check the session first (`requireUser()`), inside a <Suspense>.

function fail(what: string, message: string | undefined): never {
  throw new Error(`${what}: ${message ?? "the events database did not answer"}`);
}

/** Every object with its fields and saved views. One call per request. */
export const describeEventsDb = cache(async (): Promise<ObjectDef[]> => {
  const { data, error } = await eventsDb().rpc("describe");
  if (error) fail("Could not read the data model", error.message);
  return describedSchema.parse(data).objects;
});

export type ListFilter = { field: string; operator: string; value?: unknown };
export type ListSort = { field: string; direction: "asc" | "desc" };

export async function listRecords(input: {
  object: string;
  view?: string | null;
  filters?: ListFilter[];
  sorts?: ListSort[];
  search?: string | null;
  limit: number;
  offset: number;
}): Promise<{ total: number; rows: RecordRow[] }> {
  const { data, error } = await eventsDb().rpc("list_records", {
    p_object: input.object,
    p_view: input.view ?? null,
    p_filters: input.filters ?? [],
    p_sorts: input.sorts ?? [],
    p_search: input.search ?? null,
    p_limit: input.limit,
    p_offset: input.offset,
  });
  if (error) fail("Could not read the list", error.message);
  return listSchema.parse(data);
}

/** One record with its related lists, suggestions and activity; null when it does not exist. */
export async function getRecordPage(object: string, id: string): Promise<RecordPage | null> {
  const { data, error } = await eventsDb().rpc("get_record", { p_object: object, p_id: id });
  if (error) {
    if (error.code === "P0002" || error.code === "42P01" || error.code === "22P02") return null;
    fail("Could not read the record", error.message);
  }
  return recordPageSchema.parse(data);
}
