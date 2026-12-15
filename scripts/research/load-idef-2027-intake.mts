/**
 * IDEF 2027 intake (owner, 25 Nov 2026: "add this in our app"; "add Termal Drone as an account, it is going there").
 * Step 1 of 2. Signed in as the delegated test approver, through the app's own save paths:
 *   1. The official IDEF pages and Termal Drone's IDEF exhibitor page are saved as pasted text with their address
 *      (saveTextSource, tier Strong), read from docs/research/events/idef-2027/pages.json.
 *   2. The owner's note that Termal Drone is going to IDEF 2027 is saved as a team note.
 *   3. The exhibitor's name on its IDEF page becomes a mention (add_mention, quote-checked), then create_account()
 *      makes Termal Drone Savunma San. A.Ş. as kind vendor, country TR.
 * The event, its editions, its details and the exhibitor presences are then written by the existing loaders
 * (load-events-people.mts, load-edition-details.mts) from docs/research/events/idef-2027/. Dry run unless --write.
 *   npx tsx --env-file=.env.local --import ./scripts/seed/real/register.mjs scripts/research/load-idef-2027-intake.mts [--write]
 */
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const WRITE = process.argv.includes("--write");
const password = `${createHash("sha256").update("secura-p3-db-tests:approver").digest("hex").slice(0, 24)}Aa1!`;
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const { error: signErr } = await db.auth.signInWithPassword({ email: "p3-test-approver@flytbase.com", password });
if (signErr) throw signErr;
(globalThis as { __SEED_CLIENT__?: unknown }).__SEED_CLIENT__ = db;

// The five pages, read from docs/research/events/idef-2027/pages.json (their visible text, with the address each came from).
// IDEF's server sends an incomplete certificate chain, so Node cannot fetch them; they are saved as pasted text instead,
// the same way other organiser pages are (save-pasted.mts), tier Strong, not the publisher's own feed.
const PAGES: Array<{ key: string; url: string; title: string; text: string }> = JSON.parse(
  (await import("node:fs")).readFileSync("docs/research/events/idef-2027/pages.json", "utf8"),
);
const TEAM_NOTE = "Termal Drone is going to IDEF 2027 in Istanbul. Team note, 25 Nov 2026: the owner says Termal Drone is attending IDEF 2027 (3–9 May 2027).";
const EXHIBITOR = "TERMAL DRONE SAVUNMA SAN. A.Ş.";
const ACCOUNT = "Termal Drone Savunma San. A.Ş.";

const { saveTextSource } = await import("@/modules/evidence/server/capture/sources");
const { checkQuote } = await import("@/modules/extraction");
const { mentionContext } = await import("@/modules/evidence/rules/capture");
const { createOrganisationAction } = await import("@/modules/evidence/server/resolve/actions");

const ids: Record<string, string> = {};
const texts: Record<string, string> = {};
for (const p of PAGES) {
  if (!WRITE) { console.log(`DRY would save ${p.key} ${p.url} (${p.text.length} characters)`); texts[p.key] = p.text; continue; }
  const r = await saveTextSource({ kind: "pasted_text", text: p.text, capturedFrom: p.url, title: `${p.title} (text of the organiser's page)`, tier: "strong", isPrimaryPublisher: false });
  if (!r.ok) throw new Error(`${p.key}: ${r.message}`);
  ids[p.key] = r.itemId;
  texts[p.key] = p.text;
  console.log(`SAVED ${p.key} → ${r.itemId}`);
}

if (WRITE) {
  const note = await saveTextSource({ kind: "team_note", text: TEAM_NOTE, capturedFrom: "Team note, owner, 25 Nov 2026", title: "Team note: Termal Drone is going to IDEF 2027", tier: "primary", isPrimaryPublisher: true });
  if (!note.ok) throw new Error(`team note: ${note.message}`);
  ids.teamNote = note.itemId;
  console.log(`SAVED team note → ${note.itemId}`);

  const text = texts["exhibitor-2025"]!;
  const hit = checkQuote({ pageText: text, quote: EXHIBITOR });
  if (!hit.found) throw new Error(`"${EXHIBITOR}" is not on the exhibitor page`);
  const at = text.indexOf(EXHIBITOR);
  const { prefix, suffix } = mentionContext(text, at, at + EXHIBITOR.length);
  const { data: m, error: mErr } = await db.rpc("add_mention", {
    p_entity_kind: "account",
    p_raw_text: EXHIBITOR,
    p_source_item_id: ids["exhibitor-2025"]!,
    p_text_prefix: prefix || undefined,
    p_text_suffix: suffix || undefined,
    p_context: { country: "TR" },
  });
  const row = m?.[0];
  if (mErr || !row) throw new Error(`mention: ${mErr?.message ?? "no row"}`);
  if (row.resolution === "auto_linked") { console.log(`HOLD: linked to an existing account [${row.resolved_id}]; mention ${row.mention_id} left for Match review`); process.exit(0); }
  if (row.resolution === "dismissed") throw new Error("the name is blocked");
  const res = await createOrganisationAction({
    mentionId: row.mention_id,
    kind: "vendor",
    canonicalName: ACCOUNT,
    country: "TR",
    domain: "termaldrone.com",
    reason: "Owner, 25 Nov 2026: Termal Drone is an IDEF 2027 exhibitor and a DJI Enterprise partner in Turkey (IDEF exhibitor page, Primary)",
  });
  if (!res.ok) throw new Error(`create_account: ${res.message}`);
  console.log(`CREATED account "${ACCOUNT}" from mention ${row.mention_id}`);
}
console.log(JSON.stringify({ pages: ids, accountName: ACCOUNT, pagesSaved: PAGES.map((p) => p.key) }, null, 2));
process.exit(0);
