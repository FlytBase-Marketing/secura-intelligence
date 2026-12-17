import { z } from "zod";
import { FIELD_TYPES } from "../rules/fields";

// Shapes returned by the events database's functions (events-work-2026-12-17/db/migrations). Parsed at the boundary.

export const fieldSchema = z.object({
  name: z.string(),
  label: z.string(),
  type: z.enum(FIELD_TYPES),
  description: z.string().nullable(),
  options: z.array(z.object({ value: z.string(), label: z.string().nullish(), color: z.string().nullish() })),
  relation_object: z.string().nullable(),
  is_system: z.boolean(),
});

export const viewSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  fields: z.array(z.object({ name: z.string(), width: z.number(), visible: z.boolean() })),
  filters: z.array(z.object({ field: z.string(), operator: z.string(), value: z.unknown() })),
  sorts: z.array(z.object({ field: z.string(), direction: z.string() })),
});

export const objectSchema = z.object({
  name: z.string(),
  label_singular: z.string(),
  label_plural: z.string(),
  description: z.string().nullable(),
  records: z.number(),
  fields: z.array(fieldSchema),
  views: z.array(viewSchema),
});

export const describedSchema = z.object({ objects: z.array(objectSchema) });

export const suggestionMarkSchema = z.object({
  id: z.string(),
  proposed: z.unknown(),
  reason: z.string().nullish(),
  by: z.string().nullish(),
  source: z.string().nullish(),
});

/** A record: its columns by name, plus `_labels` (relation names) and `_suggestions` (open ones, by field). */
export const recordSchema = z
  .object({
    id: z.string(),
    name: z.string().nullable(),
    version: z.number(),
    _labels: z.record(z.string(), z.string().nullable()).default({}),
    _suggestions: z.record(z.string(), suggestionMarkSchema).default({}),
  })
  .loose();

export const listSchema = z.object({ total: z.number(), rows: z.array(recordSchema) });

export const activitySchema = z.object({
  id: z.number(),
  name: z.string(),
  happened_at: z.string(),
  actor_source: z.string(),
  actor_name: z.string(),
  diff: z.record(z.string(), z.object({ before: z.unknown().optional(), after: z.unknown().optional(), proposed: z.unknown().optional() })),
  note: z.string().nullable(),
});

export const suggestionSchema = z.object({
  id: z.string(),
  field: z.string(),
  proposed: z.unknown(),
  reason: z.string().nullable(),
  actor_source: z.string(),
  actor_name: z.string(),
  status: z.enum(["open", "accepted", "dismissed"]),
  created_at: z.string(),
  reviewed_by: z.string().nullable(),
  reviewed_at: z.string().nullable(),
  review_note: z.string().nullable(),
});

export const recordPageSchema = z.object({
  record: recordSchema,
  related: z.array(z.object({ object: z.string(), label: z.string(), field: z.string(), count: z.number() })),
  suggestions: z.array(suggestionSchema),
  activity: z.array(activitySchema),
});

export type ObjectDef = z.infer<typeof objectSchema>;
export type ViewDef = z.infer<typeof viewSchema>;
export type RecordRow = z.infer<typeof recordSchema>;
export type SuggestionMark = z.infer<typeof suggestionMarkSchema>;
export type RecordPage = z.infer<typeof recordPageSchema>;
export type ActivityRow = z.infer<typeof activitySchema>;

export type EventResearchResult = { ok: true; id?: string } | { ok: false; error: string };
