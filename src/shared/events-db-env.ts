import "server-only";
import { z } from "zod";

/**
 * The events database (Supabase project secura-events-work, events-work-2026-12-17/db): read and written only by
 * the Event research section (src/modules/event-research). Both keys unset = the section is hidden and nothing
 * else in the app changes. Kept apart from server-env.ts so the app's own database settings stay untouched.
 */
const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const schema = z.object({
  EVENTS_DB_URL: z.preprocess(blank, z.url().optional()),
  EVENTS_DB_KEY: z.preprocess(blank, z.string().min(20).optional()),
});

const parsed = schema.parse({ EVENTS_DB_URL: process.env.EVENTS_DB_URL, EVENTS_DB_KEY: process.env.EVENTS_DB_KEY });

export const eventsDbEnv: { url: string; key: string } | null =
  parsed.EVENTS_DB_URL && parsed.EVENTS_DB_KEY ? { url: parsed.EVENTS_DB_URL, key: parsed.EVENTS_DB_KEY } : null;
