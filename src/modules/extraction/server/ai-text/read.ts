import "server-only";
import { cache } from "react";
import { z } from "zod";
import { createClient } from "@/shared/supabase/server";
import type { AiTextStep } from "../../rules/ai-text";
import { liveClaimIds } from "./facts";

/**
 * The AI text fields as screens read them (V7-10). Every getter returns
 * null fields when the step (or all AI) is switched off, when nothing is
 * cached, or when a cited fact is gone (archived): the screen then shows
 * "Not written yet" through `AiText`. Never a fact; always shown with the AI
 * mark. RLS applies (the user's client).
 */
const stepOn = cache(async (step: AiTextStep): Promise<boolean> => {
  const db = await createClient();
  const { data, error } = await db.rpc("ai_enabled", { p_step: step });
  return !error && data === true;
});

async function citesLive(ids: string[]): Promise<boolean> {
  if (ids.length === 0) return true;
  const live = await liveClaimIds(await createClient(), ids);
  return ids.every((id) => live.has(id));
}

const str = z.string().nullable().catch(null);

export type AccountBriefText = {
  summary: string | null;
  whyNow: string | null;
  whatToSay: string | null;
  playbook: { id: string; name: string } | null;
  openQuestions: string[];
  builtAt: string | null;
};

const EMPTY_BRIEF: AccountBriefText = { summary: null, whyNow: null, whatToSay: null, playbook: null, openQuestions: [], builtAt: null };

const briefFields = z.object({
  summary: str.optional().default(null),
  why_now: str.optional().default(null),
  what_to_say: str.optional().default(null),
  playbook: z.object({ id: z.uuid(), name: z.string() }).nullable().catch(null).optional().default(null),
  open_questions: z.array(z.string()).catch([]).optional().default([]),
});

export const getAccountBriefText = cache(async (accountId: string): Promise<AccountBriefText> => {
  if (!(await stepOn("account_brief"))) return EMPTY_BRIEF;
  const db = await createClient();
  const { data, error } = await db.from("account_brief").select("fields, cited_claim_ids, built_at").eq("account_id", accountId).maybeSingle();
  if (error || !data) return EMPTY_BRIEF;
  if (!(await citesLive(data.cited_claim_ids))) return EMPTY_BRIEF;
  const f = briefFields.catch(briefFields.parse({})).parse(data.fields);
  return { summary: f.summary, whyNow: f.why_now, whatToSay: f.what_to_say, playbook: f.playbook, openQuestions: f.open_questions, builtAt: data.built_at };
});

/** "Why it matters" per signal key (Signals drawer, Dashboard Priority rows). */
export async function getSignalSummaries(keys: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (keys.length === 0) return out;
  const db = await createClient();
  // S-local-95: the switch check and the read run together (were one after another on the Dashboard's Priority
  // widget and the Signals list); with the step off the rows are simply not used.
  const [on, { data, error }] = await Promise.all([
    stepOn("signal_summary"),
    db.from("signal_summary").select("signal_key, text, cited_claim_ids").in("signal_key", keys.slice(0, 200)),
  ]);
  if (!on || error) return out;
  const all = [...new Set((data ?? []).flatMap((r) => r.cited_claim_ids))];
  const live = await liveClaimIds(db, all);
  for (const r of data ?? []) if (r.text && r.cited_claim_ids.every((id) => live.has(id))) out.set(r.signal_key, r.text);
  return out;
}

export async function getSignalSummaryText(key: string): Promise<string | null> {
  return (await getSignalSummaries([key])).get(key) ?? null;
}

export const getContactSummaryText = cache(async (personId: string): Promise<string | null> => {
  if (!(await stepOn("contact_summary"))) return null;
  const db = await createClient();
  const { data, error } = await db.from("contact_summary").select("text, cited_claim_ids").eq("person_id", personId).maybeSingle();
  if (error || !data?.text) return null;
  return (await citesLive(data.cited_claim_ids)) ? data.text : null;
});

export type CountrySummaryText = { summary: string | null; procurement: string | null };

export const getCountrySummaryText = cache(async (country: string): Promise<CountrySummaryText> => {
  const none = { summary: null, procurement: null };
  if (!(await stepOn("country_summary"))) return none;
  const db = await createClient();
  const { data, error } = await db.from("country_summary").select("fields, cited_country_fact_ids").eq("country", country.toUpperCase()).maybeSingle();
  if (error || !data) return none;
  if (data.cited_country_fact_ids.length) {
    const { data: rows } = await db.from("country_fact").select("id").in("id", data.cited_country_fact_ids).eq("status", "accepted");
    if ((rows ?? []).length !== data.cited_country_fact_ids.length) return none;
  }
  const f = z.object({ summary: str.optional().default(null), procurement: str.optional().default(null) }).catch(none).parse(data.fields);
  return { summary: f.summary, procurement: f.procurement };
});

/** "Why go" per edition (Events list, Edition Overview). */
export async function getEventWhyGo(editionIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (editionIds.length === 0 || !(await stepOn("event_why_go"))) return out;
  const db = await createClient();
  const { data, error } = await db.from("event_why_go").select("edition_id, text").in("edition_id", editionIds.slice(0, 200));
  if (error) return out;
  for (const r of data ?? []) if (r.text) out.set(r.edition_id, r.text);
  return out;
}

/** The event page Synopsis per edition (S-local-91): text and when it was written. Empty when the step is off or nothing is cached. */
export type EventSynopsisText = { text: string; builtAt: string };
export async function getEventSynopses(editionIds: string[]): Promise<Map<string, EventSynopsisText>> {
  const out = new Map<string, EventSynopsisText>();
  if (editionIds.length === 0 || !(await stepOn("event_synopsis"))) return out;
  const db = await createClient();
  const { data, error } = await db.from("event_synopsis").select("edition_id, text, built_at").in("edition_id", editionIds.slice(0, 200));
  if (error) return out;
  for (const r of data ?? []) if (r.text) out.set(r.edition_id, { text: r.text, builtAt: r.built_at });
  return out;
}
