/**
 * Dev: build the gold set for one AI text step (V7-10) from real data on dev.
 * Saves the exact input each case would send (the user message and the
 * citable refs) to src/modules/extraction/evals/<step>/cases.json. No model
 * call, nothing written to the database.
 *
 *   npx tsx --env-file=.env.local --import ./scripts/seed/real/register.mjs --require ./scripts/dev/css-stub.cjs \
 *     scripts/dev/eval-text-build.ts account_brief [--n 10]
 *
 * country_summary: dev has no accepted country facts yet, so its cases use the
 * proposed ones (marked in the file's note); the app itself only reads accepted ones.
 */
import fs from "node:fs";
import path from "node:path";
import { loadEnv, serviceClient } from "../seed/lib";

async function main() {
  const [step, ...rest] = process.argv.slice(2);
  const n = rest.includes("--n") ? Number(rest[rest.indexOf("--n") + 1] ?? 10) : 10;
  const { AI_TEXT_STEPS } = await import("../../src/modules/extraction/rules/ai-text");
  if (!step || !(AI_TEXT_STEPS as readonly string[]).includes(step)) throw new Error(`step: one of ${AI_TEXT_STEPS.join(", ")}`);
  const inputs = await import("../../src/modules/extraction/server/ai-text/inputs");
  const db = serviceClient(loadEnv()) as never as Parameters<typeof inputs.accountBriefInput>[0];
  const built: Array<{ id: string; key: string; label: string; user: string; inputs: unknown[] }> = [];
  let note: string | undefined;

  const push = (label: string, i: Awaited<ReturnType<typeof inputs.accountBriefInput>>) => {
    if (!i || !i.inputs.some((f) => f.kind === "fact")) return;
    built.push({ id: `${step}-${built.length + 1}`, key: i.key, label, user: i.user, inputs: i.inputs });
  };

  if (step === "account_brief") {
    const { data } = await db.from("v_dfr_account_profile").select("account_id, canonical_name").gt("claim_count", 2).not("canonical_name", "ilike", "Agency %").order("claim_count", { ascending: false }).limit(n + 5).throwOnError();
    const rows = [...(data ?? [])];
    const nps = rows.findIndex((r) => r.canonical_name === "Norwegian Police Service");
    if (nps < 0) {
      const { data: np } = await db.from("v_dfr_account_profile").select("account_id, canonical_name").eq("canonical_name", "Norwegian Police Service").limit(1).throwOnError();
      rows.unshift(...(np ?? []));
    }
    for (const r of rows.slice(0, n)) push(r.canonical_name ?? "", await inputs.accountBriefInput(db, r.account_id ?? ""));
  } else if (step === "signal_summary") {
    // Real agencies only (DB tests leave "Agency <token>" accounts in country ZZ): the newest dock, stage and money facts.
    const { data } = await db
      .from("claim")
      .select("id, claim_type, account:subject_account_id!inner(canonical_name, country_code)")
      .in("claim_type", ["dock_deployment", "stage", "tender", "grant"])
      .neq("status", "archived")
      .neq("account.country_code", "ZZ")
      .not("account.canonical_name", "ilike", "Agency %")
      .order("created_at", { ascending: false })
      .limit(n * 4)
      .throwOnError();
    for (const r of data ?? []) if (built.length < n) push(`claim:${r.id} (${r.claim_type})`, await inputs.signalInput(db, `claim:${r.id}`));
  } else if (step === "contact_summary") {
    // Real people only (DB tests create people in country ZZ).
    const { data } = await db
      .from("claim")
      .select("subject_person_id, person:subject_person_id!inner(country_code)")
      .not("subject_person_id", "is", null)
      .neq("status", "archived")
      .or("country_code.is.null,country_code.neq.ZZ", { referencedTable: "person" })
      .order("created_at", { ascending: false })
      .limit(200)
      .throwOnError();
    for (const pid of [...new Set((data ?? []).map((r) => r.subject_person_id ?? ""))]) if (built.length < n) push(pid, await inputs.contactInput(db, pid));
  } else if (step === "country_summary") {
    note = "Dev has no accepted country facts yet (10 Nov 2026): these cases use the proposed ones. The app reads accepted facts only.";
    const { data } = await db.from("country_fact").select("country").limit(1000).throwOnError();
    for (const cc of [...new Set((data ?? []).map((r) => r.country))]) if (built.length < n) push(cc, await inputs.countryInput(db, cc, { includeProposed: true }));
  } else if (step === "event_synopsis") {
    // S-local-91: upcoming editions with a programme first (the event pages people open), then any edition with rows.
    const today = new Date().toISOString().slice(0, 10);
    const { data: up } = await db.from("event_edition").select("id, edition_label").gte("end_date", today).order("start_date", { ascending: true }).limit(60).throwOnError();
    const [p, a] = await Promise.all([db.from("event_presence").select("edition_id").limit(500).throwOnError(), db.from("event_appearance").select("edition_id").limit(500).throwOnError()]);
    const withRows = new Set([...(p.data ?? []), ...(a.data ?? [])].map((r) => r.edition_id));
    const order = [...(up ?? []).map((r) => r.id).filter((id) => withRows.has(id)), ...(up ?? []).map((r) => r.id), ...withRows];
    for (const id of [...new Set(order)]) if (built.length < n) push(id, await inputs.eventSynopsisInput(db, id));
  } else if (step === "event_why_go") {
    const [p, a] = await Promise.all([db.from("event_presence").select("edition_id").limit(500).throwOnError(), db.from("event_appearance").select("edition_id").limit(500).throwOnError()]);
    for (const id of [...new Set([...(p.data ?? []), ...(a.data ?? [])].map((r) => r.edition_id))]) if (built.length < n) push(id, await inputs.editionInput(db, id));
  } else {
    throw new Error(`Unknown step: ${step}`);
  }

  const dir = path.join("src", "modules", "extraction", "evals", step);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "cases.json");
  fs.writeFileSync(file, `${JSON.stringify({ step, builtAt: new Date().toISOString().slice(0, 10), ...(note ? { note } : {}), cases: built }, null, 1)}\n`);
  console.log(`${built.length} cases → ${file}`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
