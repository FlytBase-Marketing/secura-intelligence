/**
 * Owner, 15 Dec 2026: import the "Public safety organizations with DJI docks" list and its dock models, with
 * "Dock Radar by Baisali" as the source of each dock fact. The accounts came in first through the universe import
 * (batch 2e8f3e34-0e34-4eeb-af8c-30a5bdfafd55, deduped: 37 added, 28 linked, 1 skipped).
 *
 * Here: the list is saved once as a team note (Primary, decision 9 as replaced 19 Nov 2026), captured from
 * "Dock Radar by Baisali", one line per organisation. Each organisation's line is the quote of a dock_deployment
 * fact (vendor DJI, model as written; "DJI Dock 2, DJI Dock 3" → two facts) on the account the import row decided,
 * written with createFactFromProofWith (origin import) as the delegated approver, through the same RPCs a person
 * uses. No AI call. A second run adds nothing (same text → same source item; same proof → no new fact).
 *   npx tsx --env-file=.env.local --import ./scripts/seed/real/register.mjs scripts/research/load-dji-dock-list.mts [--write]
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const WRITE = process.argv.includes("--write");
const DIR = "docs/research/dji-dock-list-2026-12-15";
const BATCH = "2e8f3e34-0e34-4eeb-af8c-30a5bdfafd55";
const SOURCE = "Dock Radar by Baisali";

const password = `${createHash("sha256").update("secura-p3-db-tests:approver").digest("hex").slice(0, 24)}Aa1!`;
// Non-null: both are set in .env.local; a missing one fails the sign-in below.
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const { error: signErr } = await db.auth.signInWithPassword({ email: "p3-test-approver@flytbase.com", password });
if (signErr) throw signErr;
(globalThis as { __SEED_CLIENT__?: unknown }).__SEED_CLIENT__ = db;
const { parseCsv } = await import("@/modules/imports/rules/csv");
const { mentionContext } = await import("@/modules/evidence/rules/capture");
const { saveTextSource } = await import("@/modules/evidence/server/capture/sources");
const { createFactFromProofWith } = await import("@/modules/claims/public-write");

const parsed = parseCsv(readFileSync(`${DIR}/dji-dock-organizations.csv`, "utf8"));
if (!parsed.ok) throw new Error(parsed.message);
const [header, ...body] = parsed.records.map((r) => r.cells);
const col = (n: string) => header!.indexOf(n);
type Row = { line: number; org: string; country: string; champion: string; docks: string[]; text: string };
const rows: Row[] = body.map((r, i) => {
  const org = (r[col("Organization")] ?? "").trim();
  const country = (r[col("Country")] ?? "").trim();
  const champion = (r[col("Champion")] ?? "").trim();
  const dock = (r[col("Dock")] ?? "").trim();
  const text = `${org}, ${country}: ${dock}${champion ? `. Champion: ${champion}` : ""}`;
  return { line: i + 2, org, country, champion, docks: dock.split(",").map((d) => d.trim()).filter(Boolean), text };
});

const note = [
  `${SOURCE}: public safety organizations with DJI docks (list shared 15 Dec 2026)`,
  `Organization, country: dock`,
  ...rows.map((r) => r.text),
].join("\n");

// The import row (row_number = CSV line) decides the account.
const { data: importRows, error: irErr } = await db.from("v_import_row").select("row_number, account_id, account_name, status").eq("batch_id", BATCH);
if (irErr) throw irErr;
const accountByLine = new Map((importRows ?? []).map((r) => [r.row_number as number, r]));

const model = (d: string) => (/^DJI Dock 1$/i.test(d) ? "DJI Dock" : d.replace(/^dji dock/i, "DJI Dock"));
const out: string[] = [];
const say = (s: string) => { out.push(s); console.log(s); };
const n = { written: 0, wouldWrite: 0, noAccount: 0, failed: 0 };

let itemId: string | null = null;
let saved = note;
if (WRITE) {
  const s = await saveTextSource({ kind: "team_note", text: note, capturedFrom: SOURCE, title: `${SOURCE}: public safety organizations with DJI docks`, tier: "primary", isPrimaryPublisher: false });
  if (!s.ok) throw new Error(s.message);
  itemId = s.itemId;
  saved = s.text;
  say(`Team note ${s.created ? "saved" : "already saved"}: ${itemId}`);
}

for (const r of rows) {
  const acc = accountByLine.get(r.line);
  if (!acc?.account_id) { n.noAccount++; say(`- ${r.org}: no account (import ${acc?.status ?? "row missing"}), skipped`); continue; }
  const at = saved.indexOf(r.text);
  if (at < 0) { n.failed++; say(`- ${r.org}: line not found in the saved note`); continue; }
  for (const d of r.docks) {
    const value = { vendor: "DJI", model: model(d) };
    if (!WRITE) { n.wouldWrite++; say(`- ${r.org} → ${acc.account_name}: DJI ${value.model}`); continue; }
    const { prefix, suffix } = mentionContext(saved, at, at + r.text.length);
    const fact = await createFactFromProofWith(db as never, {
      claimType: "dock_deployment", subjectAccountId: acc.account_id, subjectPersonId: null, stage: null, value,
      proof: { itemId: itemId!, quote: r.text, prefix, suffix }, origin: "import",
    });
    if (fact.ok) { n.written++; say(`- ${r.org} → ${acc.account_name}: ${value.model} WRITTEN`); }
    else { n.failed++; say(`- ${r.org} → ${acc.account_name}: ${value.model} NOT WRITTEN: ${fact.message}`); }
  }
}
say(`\n${WRITE ? "WRITE" : "DRY RUN"}: ${WRITE ? `written ${n.written}` : `would write ${n.wouldWrite}`} · no account ${n.noAccount} · failed ${n.failed}`);
writeFileSync(`${DIR}/load-${WRITE ? "write" : "dry"}.txt`, out.join("\n") + "\n");
process.exit(0);
