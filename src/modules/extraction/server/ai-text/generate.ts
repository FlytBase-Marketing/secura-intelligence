import "server-only";
import type { Json } from "@/shared/db/types";
import { citedFieldsJsonSchema, citedFieldsSchema, DROP_REASON_WORDS, textFieldNames, validateText, type AiTextStep, type ValidatedText } from "../../rules/ai-text";
import type { Db } from "../db";
import { livePrompt } from "../prompts";
import { aiProviderConfig, chatJson, modelFor, type AiProviderConfig } from "../provider";
import { beginRun, finishRun, type DroppedRow } from "../runs";
import { loadAiBudget, loadAiUsage } from "../worker";
import { accountBriefInput, contactInput, countryInput, editionInput, eventSynopsisInput, signalInput, type TextInput } from "./inputs";

/**
 * One AI text field, written (V7-10, S-local-43): a single strict-JSON model
 * call (no tools), every sentence validated against the inputs it was given
 * (`validateText`), saved as a cache through an audited RPC. Gated on the
 * provider, the switches (all → step), the monthly budget and the per-run
 * budget. With no citable input nothing is called: an empty row is stored
 * with the input hash, and the screen shows "Not written yet".
 */
export type WriteTextResult =
  | { status: "written"; kept: number; dropped: number; costUsd: number; runId: string }
  | { status: "empty"; costUsd: 0 }
  | { status: "unchanged"; costUsd: 0 }
  | { status: "off" | "missing" | "budget" | "failed"; message: string; costUsd: number };

export type WriteOpts = { trigger: "job" | "ui" | "eval"; config?: AiProviderConfig; force?: boolean; checkBudget?: boolean };

export async function buildInput(db: Db, step: AiTextStep, key: string): Promise<TextInput | null> {
  switch (step) {
    case "account_brief":
      return accountBriefInput(db, key);
    case "signal_summary":
      return signalInput(db, key);
    case "contact_summary":
      return contactInput(db, key);
    case "country_summary":
      return countryInput(db, key);
    case "event_why_go":
      return editionInput(db, key);
    case "event_synopsis":
      return eventSynopsisInput(db, key);
  }
}

/** The stored hash for a key (null when nothing is cached). */
export async function storedHash(db: Db, step: AiTextStep, key: string): Promise<string | null> {
  switch (step) {
    case "account_brief":
      return (await db.from("account_brief").select("input_hash").eq("account_id", key).maybeSingle()).data?.input_hash ?? null;
    case "signal_summary":
      return (await db.from("signal_summary").select("input_hash").eq("signal_key", key).maybeSingle()).data?.input_hash ?? null;
    case "contact_summary":
      return (await db.from("contact_summary").select("input_hash").eq("person_id", key).maybeSingle()).data?.input_hash ?? null;
    case "country_summary":
      return (await db.from("country_summary").select("input_hash").eq("country", key).maybeSingle()).data?.input_hash ?? null;
    case "event_why_go":
      return (await db.from("event_why_go").select("input_hash").eq("edition_id", key).maybeSingle()).data?.input_hash ?? null;
    case "event_synopsis": {
      const { data, error } = await db.from("event_synopsis").select("input_hash").eq("edition_id", key).maybeSingle();
      if (error) throw new Error(`event synopsis: ${error.message}`);
      return data?.input_hash ?? null;
    }
  }
}

/** Calls the model once on a built input and validates the answer. Shared by the writer and the eval. */
export async function callTextModel(config: AiProviderConfig, model: string, system: string, input: TextInput) {
  const fields = textFieldNames(input.step);
  const parse = citedFieldsSchema(fields);
  const res = await chatJson(config, { model, system, user: input.user, schemaName: input.step, schema: citedFieldsJsonSchema(fields), maxTokens: 1500, timeoutMs: 120_000 }, (raw) => parse.parse(raw));
  const validated = validateText(input.step, res.json as Record<string, { text: string; cites: string[] }[]>, input.inputs);
  return { res, validated };
}

const droppedRows = (v: ValidatedText): DroppedRow[] => v.dropped.map((d) => ({ question: "text", field: d.field, value: d.text.slice(0, 300), reason: d.reason, detail: DROP_REASON_WORDS[d.reason] }));

/** What is saved for each step (stored ids: claims, country facts or presence/appearance; never gaps). */
function payload(input: TextInput, v: ValidatedText | null): { fields: Record<string, unknown>; cited: string[] } {
  const factIds = new Set(input.inputs.filter((f) => f.kind === "fact").map((f) => f.id));
  const cited = v ? v.cited.filter((id) => factIds.has(id)) : [];
  const f = v?.fields ?? {};
  const text = (name: string) => f[name]?.text ?? null;
  switch (input.step) {
    case "account_brief": {
      return {
        fields: {
          summary: text("summary"),
          why_now: text("why_now"),
          what_to_say: text("what_to_say"),
          // The messaging matrix that picked a playbook was removed (decision 32).
          playbook: null,
          open_questions: f.open_questions?.sentences ?? [],
        },
        cited,
      };
    }
    case "country_summary":
      return { fields: { summary: text("summary"), procurement: text("procurement") }, cited };
    default:
      return { fields: { text: text("text") }, cited };
  }
}

async function save(db: Db, input: TextInput, v: ValidatedText | null, runId: string | null, promptId: string | null): Promise<void> {
  const { fields, cited } = payload(input, v);
  const { error } = await db.rpc("save_ai_text", {
    p_kind: input.step,
    p_key: input.key,
    p_fields: fields as Json,
    p_cited: cited,
    p_input_hash: input.hash,
    // The generated types want strings; the SQL accepts null (an empty row with no model call).
    p_ai_run_id: runId ?? (null as unknown as string),
    p_prompt_version_id: promptId ?? undefined,
  });
  if (error) throw new Error(`save_ai_text: ${error.message}`);
}

export async function writeAiText(db: Db, step: AiTextStep, key: string, opts: WriteOpts): Promise<WriteTextResult> {
  const provider = opts.config ? { config: opts.config } : aiProviderConfig();
  if (!provider.config) return { status: "off", message: "reason" in provider ? provider.reason : "AI is off.", costUsd: 0 };
  const on = await db.rpc("ai_enabled", { p_step: step });
  if (on.error) return { status: "failed", message: on.error.message, costUsd: 0 };
  if (!on.data) return { status: "off", message: "This AI feature is switched off in Settings › AI agent.", costUsd: 0 };

  const input = await buildInput(db, step, key);
  if (!input) return { status: "missing", message: "Not found, or nothing reviewed to write from.", costUsd: 0 };
  if (!opts.force && (await storedHash(db, step, key)) === input.hash) return { status: "unchanged", costUsd: 0 };
  if (!input.inputs.some((f) => f.kind === "fact")) {
    await save(db, input, null, null, null);
    return { status: "empty", costUsd: 0 };
  }

  const [budget, usage] = await Promise.all([loadAiBudget(db), opts.checkBudget === false ? Promise.resolve(null) : loadAiUsage(db)]);
  if (usage && usage.monthUsd >= budget.monthlyUsd) return { status: "budget", message: `This month's AI budget is used up (${usage.monthUsd.toFixed(2)} of ${budget.monthlyUsd} USD).`, costUsd: 0 };

  const prompt = await livePrompt(db, step);
  const model = modelFor(provider.config, step, prompt.model);
  if (!model) return { status: "off", message: "AI is not set up for this step. An admin sets it in Settings \u203a AI features.", costUsd: 0 };
  const runId = await beginRun(db, { step, promptVersionId: prompt.id, model, accountId: input.accountId, trigger: opts.trigger, goal: `${step}:${key}`.slice(0, 200) });
  try {
    const { res, validated } = await callTextModel(provider.config, model, prompt.body, input);
    await save(db, input, validated, runId, prompt.id);
    await finishRun(db, runId, { status: "succeeded", tokensIn: res.tokensIn, tokensOut: res.tokensOut, costUsd: res.costUsd, proposals: 0, dropped: droppedRows(validated) });
    return { status: "written", kept: validated.kept, dropped: validated.dropped.length, costUsd: res.costUsd, runId };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await finishRun(db, runId, { status: "failed", error: message.slice(0, 500) });
    return { status: "failed", message, costUsd: 0 };
  }
}
