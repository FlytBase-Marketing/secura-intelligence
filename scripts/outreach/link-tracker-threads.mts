/**
 * One-off (owner, 15 Dec 2026): link the old tracker's 11 Gmail threads to their Secura accounts in Devang's mailbox
 * and sync them (gmail_sync_thread skips messages already imported, by gmail_message_id).
 *   npx tsx --env-file=.env.local scripts/outreach/link-tracker-threads.mts --file <export> --decisions <decisions> [--write]
 */
import { createDecipheriv, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const arg = (n: string) => process.argv[process.argv.indexOf(n) + 1] as string;
const WRITE = process.argv.includes("--write");
const AS = "devang.kumawat@flytbase.com";
const ex = JSON.parse(readFileSync(arg("--file"), "utf8")) as { accounts: Array<{ id: string; name: string; secura_id: string | null }>; gmail_threads: Array<{ gmail_thread_id: string; account_id: string; subject: string | null; target_account_ids: string[] | null; delegated_to: string | null; delegated_flyter: string | null }> };
const dec = JSON.parse(readFileSync(arg("--decisions"), "utf8")) as { accounts: Record<string, { match: string }> };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const svc = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY as string, { auth: { persistSession: false } });
const secura = (id: string | null) => (id ? (dec.accounts[id]?.match || ex.accounts.find((a) => a.id === id)?.secura_id || null) : null);

const { data: conn } = await svc.from("gmail_connection").select("refresh_token_enc").eq("email", AS).single().throwOnError();
const [, iv, tag, enc] = String(conn!.refresh_token_enc).split(".");
const dc = createDecipheriv("aes-256-gcm", createHash("sha256").update(process.env.GMAIL_TOKEN_KEY as string).digest(), Buffer.from(iv as string, "base64url"));
dc.setAuthTag(Buffer.from(tag as string, "base64url"));
const refresh = Buffer.concat([dc.update(Buffer.from(enc as string, "base64url")), dc.final()]).toString("utf8");
const tok = (await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: process.env.GOOGLE_GMAIL_CLIENT_ID as string, client_secret: process.env.GOOGLE_GMAIL_CLIENT_SECRET as string, grant_type: "refresh_token", refresh_token: refresh }) })).json()) as { access_token: string };
type Msg = { id: string; internalDate: string; snippet?: string; payload?: { headers?: Array<{ name: string; value: string }> } };
const g = async <T,>(p: string): Promise<T> => (await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${p}`, { headers: { Authorization: `Bearer ${tok.access_token}` } })).json() as Promise<T>;
const hdr = (m: Msg | undefined, n: string) => (m?.payload?.headers ?? []).find((h) => h.name.toLowerCase() === n.toLowerCase())?.value ?? "";

const plan = ex.gmail_threads.map((t) => ({
  t,
  account: secura(t.account_id),
  about: (t.target_account_ids ?? []).map(secura).filter((x): x is string => !!x),
  via: secura(t.delegated_to),
}));
for (const p of plan) console.log(`${p.t.gmail_thread_id} ${(p.t.subject ?? "").slice(0, 50)} → ${p.account}${p.about.length ? ` (also for ${p.about.join(", ")})` : ""}${p.via ? ` via ${p.via}` : ""}`);
if (!WRITE) process.exit(0);

const { data: link } = await svc.auth.admin.generateLink({ type: "magiclink", email: AS });
const db = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string, { auth: { persistSession: false, autoRefreshToken: false } });
const { error: ve } = await db.auth.verifyOtp({ type: "magiclink", token_hash: link!.properties!.hashed_token });
if (ve) throw ve;
let added = 0;
for (const p of plan) {
  if (!p.account) {
    console.error(`  ! no account for ${p.t.gmail_thread_id}`);
    continue;
  }
  const fields = { account_id: p.account, subject: p.t.subject ?? "", ...(p.about.length ? { about_account_ids: p.about } : {}), ...(p.via ? { via_account_id: p.via } : {}), ...(p.t.delegated_flyter ? { done_by_name: p.t.delegated_flyter } : {}) };
  const { data: rowId, error: le } = await db.rpc("gmail_link_thread", { p_gmail_thread_id: p.t.gmail_thread_id, p_fields: fields, p_source: "ui" });
  if (le) {
    console.error(`  ! link ${p.t.gmail_thread_id}: ${le.message}`);
    continue;
  }
  const th = await g<{ messages?: Msg[] }>(`threads/${p.t.gmail_thread_id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`);
  const messages = (th.messages ?? []).map((m) => {
    const f = (hdr(m, "From").match(/<([^>]+)>/)?.[1] ?? hdr(m, "From")).trim().toLowerCase();
    const out = f.endsWith("@flytbase.com");
    return { gmail_message_id: m.id, touched_on: new Date(Number(m.internalDate)).toISOString().slice(0, 10), direction: out ? "out" : "in", outcome: out ? "no_reply" : /mailer-daemon|postmaster/.test(f) ? "bounced" : "replied", from_email: f, from_name: hdr(m, "From").replace(/<[^>]+>/, "").replace(/"/g, "").trim() || null, snippet: (m.snippet ?? "").slice(0, 280) };
  });
  const { data: n, error: se } = await svc.rpc("gmail_sync_thread", { p_thread_id: rowId as string, p_messages: messages, p_subject: p.t.subject ?? undefined });
  if (se) console.error(`  ! sync ${p.t.gmail_thread_id}: ${se.message}`);
  else added += Number(n ?? 0);
  console.log(`  linked ${p.t.gmail_thread_id}: ${messages.length} messages, ${Number(n ?? 0)} new`);
}
console.log(`Done: ${plan.length} threads, ${added} new activities.`);
