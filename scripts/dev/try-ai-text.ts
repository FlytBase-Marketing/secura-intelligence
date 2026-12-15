/**
 * Dev: write AI text fields (V7-10) for a few keys with the service role and
 * print what was kept and dropped. Nothing is accepted; these are cached texts.
 *
 *   npx tsx --env-file=.env.local --import ./scripts/seed/real/register.mjs --require ./scripts/dev/css-stub.cjs scripts/dev/try-ai-text.ts account_brief <account id> [...]
 *   ... try-ai-text.ts account_brief --top 10      (the accounts with the most facts)
 *   ... --reseed                                  (dev: copy prompts/<step>/v1.md into the live v1 row first)
 */
import { loadEnv, serviceClient } from "../seed/lib";

async function main() {
  const [step, ...rest] = process.argv.slice(2);
  const { writeAiText } = await import("../../src/modules/extraction/server/ai-text/generate");
  const { AI_TEXT_STEPS } = await import("../../src/modules/extraction/rules/ai-text");
  if (!step || !(AI_TEXT_STEPS as readonly string[]).includes(step)) throw new Error(`step: one of ${AI_TEXT_STEPS.join(", ")}`);
  const db = serviceClient(loadEnv());
  if (rest.includes("--reseed")) {
    // Dev prompt iteration: copy prompts/<step>/v1.md into this step's live v1 row (only this step).
    const fs = await import("node:fs");
    const body = fs.readFileSync(`src/modules/extraction/prompts/${step}/v1.md`, "utf8");
    const { error } = await db.from("prompt_version").update({ body }).eq("step", step).eq("version", 1).eq("status", "live");
    console.log(error ? `reseed failed: ${error.message}` : `reseeded ${step} v1`);
  }
  let keys = rest.filter((k) => !k.startsWith("--"));
  const top = rest.includes("--top") ? Number(rest[rest.indexOf("--top") + 1] ?? 10) : 0;
  if (top && step === "account_brief") {
    const { data } = await db.from("v_dfr_account_profile").select("account_id, claim_count").gt("claim_count", 0).not("canonical_name", "ilike", "Agency %").order("claim_count", { ascending: false }).limit(top);
    keys = (data ?? []).map((r) => r.account_id ?? "").filter(Boolean);
  }
  for (const key of keys) {
    const r = await writeAiText(db as never, step as never, key, { trigger: "ui", force: true });
    console.log(`\n== ${step} ${key}: ${JSON.stringify(r)}`);
    const table = { account_brief: ["account_brief", "account_id"], signal_summary: ["signal_summary", "signal_key"], contact_summary: ["contact_summary", "person_id"], country_summary: ["country_summary", "country"], event_why_go: ["event_why_go", "edition_id"], event_synopsis: ["event_synopsis", "edition_id"] }[step as "account_brief"];
    const { data } = await db.from(table[0] as "account_brief").select("*").eq(table[1] as "account_id", key).maybeSingle();
    console.log(JSON.stringify(data, null, 1));
    if (r.status === "written") {
      const run = await db.from("ai_run").select("dropped").eq("id", r.runId).single();
      if (Array.isArray(run.data?.dropped) && run.data.dropped.length) console.log("dropped:", JSON.stringify(run.data.dropped));
    }
  }
}
main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
