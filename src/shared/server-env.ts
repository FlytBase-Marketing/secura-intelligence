import "server-only";
import { z } from "zod";

/** An env var that may be unset or blank: blank reads as unset. */
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema.optional());

/** Server-only env. Importing this from a client component fails the build. */
const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  ALLOWED_EMAIL_DOMAIN: z
    .string()
    .min(1)
    .transform((d) => d.trim().toLowerCase()),
  // Argus CRM, read-only (P6c, owner decision 8). The key lives only here,
  // never in a client bundle. With URL or key missing the sync is simply off.
  ARGUS_API_URL: optional(z.url()),
  ARGUS_API_KEY: optional(z.string().min(1)),
  // A local JSON file in the normalised shape (docs/design/crm-sync.md), for
  // dogfood and tests without the live API. Used only when the API is not set.
  ARGUS_FIXTURE_FILE: optional(z.string().min(1)),
  // FlytForce CRM (FlytBase's sales CRM), read-only, same rules as Argus (S-local-15).
  FLYTFORCE_MCP_URL: optional(z.url()),
  FLYTFORCE_API_KEY: optional(z.string().min(1)),
  FLYTFORCE_FIXTURE_FILE: optional(z.string().min(1)),
  // AI provider (P10a): one OpenAI-compatible endpoint, pinned models (CLAUDE.md › AI rules).
  // Local dev may use scripts/dev/codex-proxy.ts (OpenAI "Sign in with ChatGPT"); production needs a real key.
  AI_BASE_URL: optional(z.url()),
  AI_API_KEY: optional(z.string().min(1)),
  AI_MODEL_READER: optional(z.string().min(1)),
  AI_MODEL_VERIFIER: optional(z.string().min(1)),
  AI_MODEL_AGENT: optional(z.string().min(1)),
  AI_PRICE_IN_PER_M: optional(z.coerce.number().min(0)),
  AI_PRICE_OUT_PER_M: optional(z.coerce.number().min(0)),
  // Firecrawl (P10c): the researcher's web search and the JavaScript-page fallback. Unset = those tools are off.
  FIRECRAWL_API_KEY: optional(z.string().min(1)),
  FIRECRAWL_BASE_URL: optional(z.url()),
  FIRECRAWL_PRICE_PER_CREDIT: optional(z.coerce.number().min(0)),
  // Gmail for Outreach (owner decision 32): each person connects their own Gmail. Unset = Gmail is off and the
  // screens say so. GMAIL_TOKEN_KEY encrypts refresh tokens (AES-256-GCM) and signs the connect link.
  GOOGLE_GMAIL_CLIENT_ID: optional(z.string().min(1)),
  GOOGLE_GMAIL_CLIENT_SECRET: optional(z.string().min(1)),
  GMAIL_TOKEN_KEY: optional(z.string().min(32)),
  // Buffer (Social Calendar drafts, decision 34): the account's API key. Unset = Send to Buffer is off.
  BUFFER_ACCESS_TOKEN: optional(z.string().min(10)),
  // The Buffer channel of the Secura by FlytBase LinkedIn page. Unset = found by that name.
  BUFFER_LINKEDIN_CHANNEL_ID: optional(z.string().min(6)),
  // Search index embeddings (owner decision 22, S-local-50): an OpenAI-compatible /v1/embeddings endpoint, local by
  // default (Ollama). Unset = the index is full-text only and the indexer leaves embeddings for later.
  EMBED_BASE_URL: optional(z.url()),
  EMBED_MODEL: optional(z.string().min(1)),
  EMBED_API_KEY: optional(z.string().min(1)),
  // Bearer secret for POST /api/jobs/* (the nightly scheduler). Unset = routes refuse.
  JOB_SECRET: optional(z.string().min(16)),
  // Slack incoming webhook for AI alerts (FR-AIC-10 auto-pause, drift check). Unset = alerts show in the app only.
  SLACK_ALERT_WEBHOOK_URL: optional(z.url()),
  // The Auto-accept user's password (owner decision 23, S-local-51). The job signs in as
  // auto-accept@flytbase.com with it (scripts/dev/create-auto-accept-user.ts). Unset = the job does not run.
  AUTO_ACCEPT_PASSWORD: optional(z.string().min(16)),
  // Video reading (S-local-53): yt-dlp (captions, stream addresses) and ffmpeg (key frames). Unset = these defaults;
  // a missing program just leaves videos unread.
  YT_DLP_PATH: optional(z.string().min(1)),
  FFMPEG_PATH: optional(z.string().min(1)),
});

export const serverEnv = serverSchema.parse({
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  ALLOWED_EMAIL_DOMAIN: process.env.ALLOWED_EMAIL_DOMAIN,
  ARGUS_API_URL: process.env.ARGUS_API_URL,
  ARGUS_API_KEY: process.env.ARGUS_API_KEY,
  ARGUS_FIXTURE_FILE: process.env.ARGUS_FIXTURE_FILE,
  FLYTFORCE_MCP_URL: process.env.FLYTFORCE_MCP_URL,
  FLYTFORCE_API_KEY: process.env.FLYTFORCE_API_KEY,
  FLYTFORCE_FIXTURE_FILE: process.env.FLYTFORCE_FIXTURE_FILE,
  AI_BASE_URL: process.env.AI_BASE_URL,
  AI_API_KEY: process.env.AI_API_KEY,
  AI_MODEL_READER: process.env.AI_MODEL_READER,
  AI_MODEL_VERIFIER: process.env.AI_MODEL_VERIFIER,
  AI_MODEL_AGENT: process.env.AI_MODEL_AGENT,
  AI_PRICE_IN_PER_M: process.env.AI_PRICE_IN_PER_M,
  AI_PRICE_OUT_PER_M: process.env.AI_PRICE_OUT_PER_M,
  EMBED_BASE_URL: process.env.EMBED_BASE_URL,
  EMBED_MODEL: process.env.EMBED_MODEL,
  EMBED_API_KEY: process.env.EMBED_API_KEY,
  FIRECRAWL_API_KEY: process.env.FIRECRAWL_API_KEY,
  FIRECRAWL_BASE_URL: process.env.FIRECRAWL_BASE_URL,
  FIRECRAWL_PRICE_PER_CREDIT: process.env.FIRECRAWL_PRICE_PER_CREDIT,
  GOOGLE_GMAIL_CLIENT_ID: process.env.GOOGLE_GMAIL_CLIENT_ID,
  GOOGLE_GMAIL_CLIENT_SECRET: process.env.GOOGLE_GMAIL_CLIENT_SECRET,
  GMAIL_TOKEN_KEY: process.env.GMAIL_TOKEN_KEY,
  BUFFER_ACCESS_TOKEN: process.env.BUFFER_ACCESS_TOKEN,
  BUFFER_LINKEDIN_CHANNEL_ID: process.env.BUFFER_LINKEDIN_CHANNEL_ID,
  JOB_SECRET: process.env.JOB_SECRET,
  SLACK_ALERT_WEBHOOK_URL: process.env.SLACK_ALERT_WEBHOOK_URL,
  AUTO_ACCEPT_PASSWORD: process.env.AUTO_ACCEPT_PASSWORD,
  YT_DLP_PATH: process.env.YT_DLP_PATH,
  FFMPEG_PATH: process.env.FFMPEG_PATH,
});
