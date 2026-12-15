"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { normalizeUrl } from "@/modules/evidence";
import { checkQuote } from "@/modules/extraction";
import { readSnapshot } from "@/modules/extraction/server";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { COUNTRY_PRIORITIES } from "../rules/country-priority";
import { COUNTRY_FACT_SECTIONS, FACT_REJECT_REASONS, RULE_LEVELS } from "../rules/vocab";

// Server Actions for Markets and the country record (V7-5, S-local-31/40).
// Each validates with Zod, checks the session and calls an audited RPC. Quotes
// are checked against the page's saved text first (extraction `checkQuote`,
// the same check as claim evidence), because SQL cannot read snapshots.

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const cc = z.string().regex(/^[A-Z]{2}$/);
const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const optText = z.preprocess(blankToNull, z.string().trim().max(2000).nullable().optional());

const friendly = (message: string): string => {
  if (/Not allowed/i.test(message)) return "You do not have permission to do this. Ask an approver.";
  if (/reason/i.test(message)) return "A reason is needed.";
  return "The change could not be saved. Try again.";
};

async function pageQuote(itemId: string, quote: string): Promise<{ ok: true; quote: string } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data: item } = await supabase.from("source_item").select("id, snapshot_path").eq("id", itemId).maybeSingle();
  if (!item) return { ok: false, error: "That saved page was not found. Save it first with Add page, then paste its web address." };
  const text = await readSnapshot(supabase, item.snapshot_path);
  if (text === null) return { ok: false, error: "The saved text of this page could not be read, so the quote cannot be checked." };
  const r = checkQuote({ pageText: text, quote });
  if (!r.found) return { ok: false, error: "These words are not on the saved page. Copy them from the page text." };
  return { ok: true, quote: text.slice(r.start, r.end) };
}

/**
 * The saved page a person pasted: its web address (the newest saved copy), or a Pages link (/pages/<id>).
 * Remediation plan Phase 5 item 6: the form never asks for an id.
 */
async function pageIdOf(raw: string): Promise<string | null> {
  const fromLink = raw.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0]?.toLowerCase();
  if (fromLink) return fromLink;
  if (!/^https?:\/\//i.test(raw.trim())) return null;
  let normalized: string;
  try {
    normalized = normalizeUrl(raw);
  } catch {
    return null;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("source_item").select("id").eq("normalized_url", normalized).order("fetched_at", { ascending: false }).limit(1);
  return data?.[0]?.id ?? null;
}

const factInput = z.object({
  country: cc,
  section: z.enum(COUNTRY_FACT_SECTIONS),
  label: z.string().trim().min(1, "Add a label.").max(200),
  fact: z.string().trim().min(1, "Write the fact.").max(2000),
  meansForUs: optText,
  whoDecides: optText,
  ruleLevel: z.preprocess(blankToNull, z.enum(RULE_LEVELS).nullable().optional()),
  coversPoliceFire: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  page: z.string().trim().min(1, "Add the saved page."),
  quote: z.string().trim().min(1, "Add the quote from the page.").max(2000),
});

export async function proposeCountryFactAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = factInput.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
    const v = parsed.data;
    const itemId = await pageIdOf(v.page);
    if (!itemId) return { ok: false, error: "No saved page has that address. Save it first with Add page, then paste its web address." };
    const q = await pageQuote(itemId, v.quote);
    if (!q.ok) return q;
    const supabase = await createClient();
    const { error } = await supabase.rpc("propose_country_fact", {
      p_country: v.country,
      p_section: v.section,
      p_label: v.label,
      p_fact: v.fact,
      p_means_for_us: v.meansForUs ?? "",
      p_source_item_id: itemId,
      p_quote: q.quote,
      p_who_decides: v.whoDecides ?? undefined,
      p_rule_level: v.ruleLevel ?? undefined,
      p_covers_police_fire: v.ruleLevel ? v.coversPoliceFire : undefined,
      p_captured_via: "manual",
    });
    if (error) return { ok: false, error: friendly(error.message) };
    revalidatePath(`/countries/${v.country}`, "layout");
    return { ok: true, message: "Fact added. It shows as Pending review until an approver accepts it." };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: "The fact could not be added. Try again." };
  }
}

const decideInput = z.object({
  id: z.uuid(),
  country: cc,
  decision: z.enum(["accepted", "rejected"]),
  reason: z.preprocess(blankToNull, z.enum(FACT_REJECT_REASONS).nullable().optional()),
  coversPoliceFire: z.preprocess((v) => (v === undefined || v === null || v === "" ? null : v === "on" || v === "true"), z.boolean().nullable()),
  kind: z.enum(["fact", "framework"]).default("fact"),
});

export async function decideCountryFactAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = decideInput.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { ok: false, error: "Choose a reason." };
    const v = parsed.data;
    if (v.decision === "rejected" && !v.reason) return { ok: false, error: "Choose a reason." };
    const supabase = await createClient();
    const { error } =
      v.kind === "framework"
        ? await supabase.rpc("decide_framework", { p_id: v.id, p_decision: v.decision, p_reason: v.reason ?? undefined })
        : await supabase.rpc("decide_country_fact", {
            p_id: v.id,
            p_decision: v.decision,
            p_reason: v.reason ?? undefined,
            p_covers_police_fire: v.coversPoliceFire ?? undefined,
          });
    if (error) return { ok: false, error: friendly(error.message) };
    revalidatePath(`/countries/${v.country}`, "layout");
    revalidatePath("/markets");
    return { ok: true, message: v.decision === "accepted" ? "Accepted." : "Rejected." };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: "The decision could not be saved. Try again." };
  }
}

const priorityInput = z.object({
  country: cc,
  priority: z.preprocess(blankToNull, z.enum(COUNTRY_PRIORITIES).nullable()),
  reason: z.string().trim().min(1, "A reason is needed.").max(1000),
});

export async function setCountryPriorityAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = priorityInput.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
    const v = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_country_priority", { p_country: v.country, // null clears the hand-set value (SQL accepts null; the generated type has no null).
      p_priority: v.priority as string, p_reason: v.reason });
    if (error) return { ok: false, error: friendly(error.message) };
    revalidatePath("/markets");
    revalidatePath(`/countries/${v.country}`, "layout");
    return { ok: true, message: v.priority ? "Priority set by hand." : "Hand-set priority cleared; the computed one applies." };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: "The priority could not be saved. Try again." };
  }
}

const frameworkInput = z.object({
  country: cc,
  name: z.string().trim().min(1, "Name the framework.").max(300),
  whoCanBuy: optText,
  value: optText,
  term: optText,
  holders: optText,
  page: z.string().trim().min(1, "Add the saved page."),
  quote: z.string().trim().min(1, "Add the quote from the page.").max(2000),
});

export async function addFrameworkAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = frameworkInput.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
    const v = parsed.data;
    const itemId = await pageIdOf(v.page);
    if (!itemId) return { ok: false, error: "No saved page has that address. Save it first with Add page, then paste its web address." };
    const q = await pageQuote(itemId, v.quote);
    if (!q.ok) return q;
    const supabase = await createClient();
    const { error } = await supabase.rpc("add_framework", {
      p_country: v.country,
      p_name: v.name,
      p_who_can_buy: v.whoCanBuy ?? "",
      p_value: v.value ?? "",
      p_term: v.term ?? "",
      p_holders: v.holders ?? "",
      // No holder account from this form; SQL takes null (the generated type has no null).
      p_holder_account_id: null as unknown as string,
      p_source_item_id: itemId,
      p_quote: q.quote,
      p_captured_via: "manual",
    });
    if (error) return { ok: false, error: friendly(error.message) };
    revalidatePath(`/countries/${v.country}`, "layout");
    return { ok: true, message: "Framework added. It shows as Pending review until an approver accepts it." };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: "The framework could not be added. Try again." };
  }
}

const reportInput = z.object({
  name: z.string().trim().min(1, "Name the report.").max(200),
  covers: z.string().trim().min(1, "Say what it covers.").max(200),
});

/**
 * Build report: records a `proposed` version (a request). Nothing heavy runs
 * in the app; the generator (scripts/research/report-eu/run.sh) builds the file
 * and uploads it as a new Ready version.
 */
export async function buildReportAction(fd: FormData): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = reportInput.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("record_market_report", { p_name: parsed.data.name, p_covers: parsed.data.covers, p_status: "proposed" });
    if (error) return { ok: false, error: friendly(error.message) };
    revalidatePath("/markets/reports");
    return { ok: true, message: "Report requested. It shows as Proposed until the generator uploads a version." };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: "The report could not be requested. Try again." };
  }
}
