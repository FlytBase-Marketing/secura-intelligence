import "server-only";
import { z } from "zod";
import { serverEnv } from "@/shared/server-env";

/**
 * One OpenAI-compatible chat client behind one interface (CLAUDE.md › AI
 * rules). Base URL, key and pinned model ids come from env:
 *   AI_BASE_URL (…/v1), AI_API_KEY, AI_MODEL_READER, AI_MODEL_VERIFIER,
 *   AI_PRICE_IN_PER_M, AI_PRICE_OUT_PER_M (USD per million tokens, optional).
 * Missing URL or model → the AI steps are off with a plain note; nothing
 * manual is blocked (FR-AIC-11).
 *
 * Owner decision 30 Oct 2026: production uses a real API key. A developer
 * may point AI_BASE_URL at a local Codex/ChatGPT proxy (scripts/dev/
 * codex-proxy.ts, OpenAI "Sign in with ChatGPT") for prompt iteration only;
 * such base URLs are refused when NODE_ENV=production.
 */
/** Every AI step. Must match the CHECK on ai_run.step / prompt_version.step (latest: migration 20261120020000_s_local_91_events_attendance.sql adds event_synopsis). */
export const AI_RUN_STEPS = ["reader", "verifier", "relevance", "research", "discovery", "ask", "translate", "chat", "kundli", "account_brief", "signal_summary", "contact_summary", "country_summary", "event_why_go", "event_synopsis", "personal_fields", "vision"] as const;
export type AiStep = (typeof AI_RUN_STEPS)[number];

/** Steps drafted in a schema change but not yet applied (none since S-local-53 added `vision`, 18 Nov 2026). */
export const PENDING_AI_STEPS = [] as const;
export type AnyAiStep = AiStep | (typeof PENDING_AI_STEPS)[number];

export type AiProviderConfig = {
  baseUrl: string;
  apiKey: string | null;
  models: Partial<Record<AiStep, string>>;
  priceInPerM: number;
  priceOutPerM: number;
};

export type AiJsonResult<T> = {
  json: T;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  model: string;
  /** Milliseconds the call took. */
  ms: number;
};

export class AiOffError extends Error {}
export class AiCallError extends Error {
  constructor(
    readonly status: number | null,
    message: string,
  ) {
    super(message);
  }
}

const LOCAL = /^(https?:\/\/)?(localhost|127\.0\.0\.1|\[::1\]|::1)(:|\/|$)/i;
const CHATGPT = /(^|\.)chatgpt\.com(:|\/|$)/i;

/** The provider config from env, or null (with the reason) when AI is off. */
export function aiProviderConfig(): { config: AiProviderConfig } | { config: null; reason: string } {
  const baseUrl = serverEnv.AI_BASE_URL;
  if (!baseUrl) return { config: null, reason: "No AI_BASE_URL on the server: AI is off." };
  if (process.env.NODE_ENV === "production" && (LOCAL.test(baseUrl) || CHATGPT.test(baseUrl))) {
    return { config: null, reason: "A local or ChatGPT proxy is not allowed in production (owner decision 30 Oct 2026)." };
  }
  const models: Partial<Record<AiStep, string>> = {};
  if (serverEnv.AI_MODEL_READER) models.reader = serverEnv.AI_MODEL_READER;
  if (serverEnv.AI_MODEL_VERIFIER) models.verifier = serverEnv.AI_MODEL_VERIFIER;
  if (serverEnv.AI_MODEL_AGENT) {
    models.research = serverEnv.AI_MODEL_AGENT;
    models.kundli = serverEnv.AI_MODEL_AGENT;
    models.relevance = serverEnv.AI_MODEL_AGENT;
    // V7-10 text fields (S-local-43): one pinned model for every text step.
    for (const step of ["account_brief", "signal_summary", "contact_summary", "country_summary", "event_why_go", "event_synopsis"] as const) models[step] = serverEnv.AI_MODEL_AGENT;
    models.chat = serverEnv.AI_MODEL_AGENT;
  }
  return {
    config: {
      baseUrl: baseUrl.replace(/\/+$/, ""),
      apiKey: serverEnv.AI_API_KEY ?? null,
      models,
      priceInPerM: serverEnv.AI_PRICE_IN_PER_M ?? 0,
      priceOutPerM: serverEnv.AI_PRICE_OUT_PER_M ?? 0,
    },
  };
}

/** The pinned model for a step (a prompt version may pin its own). */
export function modelFor(config: AiProviderConfig, step: AiStep, override?: string | null): string | null {
  return override ?? config.models[step] ?? config.models.reader ?? null;
}

const completion = z.object({
  model: z.string().optional(),
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable().optional(), refusal: z.string().nullable().optional() }) })).min(1),
  usage: z.object({ prompt_tokens: z.number().optional(), completion_tokens: z.number().optional() }).optional(),
});

/** An image sent with the user turn (a chat `image_url` part with a data URL). */
export type ChatImage = { mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif"; base64: string; detail?: "low" | "high" | "auto" };

export type ChatJsonInput = {
  model: string;
  system: string;
  user: string;
  /** Images for the user turn (vision step, S-local-53); the text goes first. */
  images?: ChatImage[];
  /** A JSON Schema (draft 2020-12 subset OpenAI accepts) for strict output. */
  schemaName: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
  timeoutMs?: number;
};

/** One chat call with strict JSON output (`response_format: json_schema`). Pure I/O; no retries here (the job retries). */
export async function chatJson<T>(config: AiProviderConfig, input: ChatJsonInput, parse: (raw: unknown) => T): Promise<AiJsonResult<T>> {
  const started = Date.now();
  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}),
    },
    body: JSON.stringify({
      model: input.model,
      messages: [
        { role: "system", content: input.system },
        {
          role: "user",
          content: input.images?.length
            ? [
                { type: "text", text: input.user },
                ...input.images.map((img) => ({ type: "image_url", image_url: { url: `data:${img.mediaType};base64,${img.base64}`, detail: img.detail ?? "auto" } })),
              ]
            : input.user,
        },
      ],
      response_format: { type: "json_schema", json_schema: { name: input.schemaName, strict: true, schema: input.schema } },
      max_tokens: input.maxTokens ?? 4000,
      temperature: 0,
      stream: false,
    }),
    signal: AbortSignal.timeout(input.timeoutMs ?? 120_000),
  });
  if (!res.ok) throw new AiCallError(res.status, `AI: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  const body = completion.safeParse(await res.json());
  if (!body.success) throw new AiCallError(null, "AI: the answer was not a chat completion");
  const choice = body.data.choices[0];
  if (!choice) throw new AiCallError(null, "AI: no answer");
  if (choice.message.refusal) throw new AiCallError(null, `AI refused: ${choice.message.refusal.slice(0, 200)}`);
  const content = choice.message.content ?? "";
  let raw: unknown;
  try {
    raw = JSON.parse(stripFences(content));
  } catch {
    throw new AiCallError(null, `AI: the answer was not JSON (${content.slice(0, 120)})`);
  }
  const tokensIn = body.data.usage?.prompt_tokens ?? 0;
  const tokensOut = body.data.usage?.completion_tokens ?? 0;
  return {
    json: parse(raw),
    tokensIn,
    tokensOut,
    costUsd: Math.round(((tokensIn * config.priceInPerM + tokensOut * config.priceOutPerM) / 1_000_000) * 10_000) / 10_000,
    model: body.data.model ?? input.model,
    ms: Date.now() - started,
  };
}

function stripFences(s: string): string {
  const t = s.trim();
  const m = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(t);
  return m?.[1] ?? t;
}
