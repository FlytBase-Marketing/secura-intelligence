import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { eventsDbEnv } from "@/shared/events-db-env";

/**
 * The events database (Supabase project secura-events-work), a different project from the app's own database.
 * Server-only, with that project's service key: the app's sign-in is the gate (`requireUser()` before every call),
 * and every write names the signed-in person as the actor. Only this module imports this client.
 */
let client: SupabaseClient | null = null;

export function eventsDbConfigured(): boolean {
  return eventsDbEnv !== null;
}

export function eventsDb(): SupabaseClient {
  if (!eventsDbEnv) throw new Error("The events database is not set up (EVENTS_DB_URL and EVENTS_DB_KEY).");
  client ??= createClient(eventsDbEnv.url, eventsDbEnv.key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
