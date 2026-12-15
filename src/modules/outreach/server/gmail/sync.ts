import "server-only";
import { selectAll, selectIn } from "@/shared/paging";
import { withJob } from "@/shared/jobs";
import { createAdminClient } from "@/shared/supabase/admin";
import { isBounce, isOurs, matchThread, parseAddrs, pickupIndex, pickupQueries } from "../../rules/gmail-read";
import { decryptToken } from "./crypto";
import { gmailConfigured, gmailFor, header, type GmailMessage, type GmailThread } from "./client";

/**
 * Gmail sync (owner decision 32): every 10 minutes (radar lane `gmail`, /api/jobs/gmail-sync) and on Sync now.
 * For each connected mailbox: the linked threads' new messages become activities (gmail_sync_thread: safe to run
 * twice; a message whose activity a person edited or voided is never written again), then auto-pickup links new
 * threads with a contact's email, or a domain that belongs to one account only. Bodies are never stored: only a
 * 280-character snippet. Job `gmail_sync` (switch, lock, job_run).
 */
export const GMAIL_SYNC_JOB = "gmail_sync";

type Admin = ReturnType<typeof createAdminClient>;
type Conn = { user_id: string; email: string; refresh_token_enc: string; auto_pickup: boolean; auto_since: string; last_pickup: string | null };
type Gm = ReturnType<typeof gmailFor>;

export type GmailSyncResult = { mailboxes: number; added: number; picked: number; ambiguous: number; errors: string[] };

function toMessages(t: GmailThread, me: string, since?: number) {
  return (t.messages ?? [])
    .filter((m) => since === undefined || Number(m.internalDate) >= since)
    .map((m: GmailMessage) => {
      const sender = parseAddrs(header(m, "From"))[0] ?? { name: "", email: header(m, "From").toLowerCase() };
      const out = isOurs(sender.email, me);
      return {
        gmail_message_id: m.id,
        touched_on: new Date(Number(m.internalDate)).toISOString().slice(0, 10),
        direction: out ? "out" : "in",
        outcome: out ? "no_reply" : isBounce(sender.email) ? "bounced" : "replied",
        from_email: sender.email,
        from_name: sender.name || null,
        snippet: (m.snippet ?? "").slice(0, 280),
      };
    });
}

async function syncThread(db: Admin, gm: Gm, row: { id: string; gmail_thread_id: string }, me: string, since?: number): Promise<number> {
  const t = await gm.call<GmailThread>(`threads/${encodeURIComponent(row.gmail_thread_id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`);
  const { data, error } = await db.rpc("gmail_sync_thread", { p_thread_id: row.id, p_messages: toMessages(t, me, since), p_subject: header(t.messages?.[0], "Subject") || undefined });
  if (error) throw new Error(`sync thread: ${error.message}`);
  return Number(data ?? 0);
}

async function pickup(db: Admin, gm: Gm, c: Conn): Promise<{ picked: number; ambiguous: number }> {
  // Contacts at accounts in outreach, with a work email.
  const tracked = await selectAll((from, to) => db.from("outreach_account").select("account_id").is("removed_at", null).order("account_id").range(from, to), { what: "outreach accounts" });
  const accountIds = tracked.map((r) => r.account_id);
  const jobs = await selectIn(accountIds, (chunk, from, to) => db.from("employment").select("id, person_id, account_id").in("account_id", chunk).is("end_date", null).order("id").range(from, to), { what: "contacts at outreach accounts" });
  const emails = await selectIn([...new Set(jobs.map((j) => j.person_id))], (chunk, from, to) => db.from("person_email").select("id, person_id, email, status").in("person_id", chunk).order("id").range(from, to), { what: "contact emails" });
  const contacts = jobs.flatMap((j) => emails.filter((e) => e.person_id === j.person_id && e.status !== "opted_out").map((e) => ({ accountId: j.account_id, personId: j.person_id, email: e.email.toLowerCase() })));
  const idx = pickupIndex(contacts, c.email);
  const since = Math.max(Date.parse(c.auto_since), c.last_pickup ? Date.parse(c.last_pickup) - 2 * 86_400_000 : 0);
  const ids = new Set<string>();
  for (const q of pickupQueries(idx, Math.floor(since / 1000))) {
    let token = "";
    for (let page = 0; page < 3; page++) {
      const l = await gm.call<{ threads?: Array<{ id: string }>; nextPageToken?: string }>(`threads?maxResults=100&q=${encodeURIComponent(q)}${token ? `&pageToken=${token}` : ""}`);
      for (const t of l.threads ?? []) ids.add(t.id);
      token = l.nextPageToken ?? "";
      if (!token) break;
    }
  }
  const known = await selectAll((from, to) => db.from("gmail_thread").select("id, gmail_thread_id").eq("user_id", c.user_id).order("id").range(from, to), { what: "known threads" });
  const seen = new Set(known.map((r) => r.gmail_thread_id));
  let picked = 0;
  let ambiguous = 0;
  for (const id of [...ids].filter((x) => !seen.has(x)).slice(0, 60)) {
    const d = await gm.call<GmailThread>(`threads/${id}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Subject`);
    const people = (d.messages ?? []).flatMap((m) => ["From", "To", "Cc"].flatMap((h) => parseAddrs(header(m, h))));
    const acc = matchThread(people, idx, c.email);
    if (acc === "ambiguous") {
      ambiguous++;
      continue;
    }
    if (!acc) continue;
    const person = contacts.find((x) => x.accountId === acc && people.some((p) => p.email === x.email))?.personId ?? null;
    const { data: rowId, error: le } = await db.rpc("gmail_auto_link_thread", {
      p_user_id: c.user_id,
      p_gmail_thread_id: id,
      p_account_id: acc,
      p_person_id: person as string,
      p_subject: header(d.messages?.[0], "Subject"),
    });
    if (le) throw new Error(`auto-link: ${le.message}`);
    if (!rowId) continue;
    // Messages before auto-pickup was switched on are history, not replies waiting.
    await syncThread(db, gm, { id: rowId as string, gmail_thread_id: id }, c.email, Date.parse(c.auto_since));
    picked++;
  }
  return { picked, ambiguous };
}

async function syncMailbox(db: Admin, c: Conn, res: GmailSyncResult) {
  let err: string | null = null;
  let pickedAt: string | undefined;
  try {
    const gm = gmailFor(decryptToken(c.refresh_token_enc));
    const { data: threads, error } = await db.from("gmail_thread").select("id, gmail_thread_id").eq("user_id", c.user_id).eq("status", "linked").order("id").limit(1000);
    if (error) throw new Error(`threads: ${error.message}`);
    for (const t of threads ?? []) res.added += await syncThread(db, gm, t, c.email);
    if (c.auto_pickup) {
      const p = await pickup(db, gm, c);
      res.picked += p.picked;
      res.ambiguous += p.ambiguous;
      pickedAt = new Date().toISOString();
    }
  } catch (e) {
    err = e instanceof Error ? e.message : String(e);
    res.errors.push(`${c.email}: ${err}`);
  }
  const { error: re } = await db.rpc("gmail_record_sync", { p_user_id: c.user_id, p_error: err ?? undefined, p_last_pickup: pickedAt });
  if (re) res.errors.push(`${c.email}: could not record the sync (${re.message})`);
}

/** Sync one linked thread now (right after a person links it). */
export async function syncOneThread(userId: string, rowId: string): Promise<number> {
  const db = createAdminClient();
  const { data: c, error } = await db.from("gmail_connection").select("email, refresh_token_enc").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!c?.refresh_token_enc) throw new Error("Connect Gmail first.");
  const { data: row, error: re } = await db.from("gmail_thread").select("id, gmail_thread_id, user_id").eq("id", rowId).maybeSingle();
  if (re) throw new Error(re.message);
  if (!row || row.user_id !== userId) throw new Error("Thread not found.");
  return syncThread(db, gmailFor(decryptToken(c.refresh_token_enc)), row, c.email);
}

/** The person's own Gmail client and address (server only; the token never leaves the server). */
export async function mailboxOf(userId: string): Promise<{ gm: Gm; email: string } | null> {
  const db = createAdminClient();
  const { data, error } = await db.from("gmail_connection").select("email, refresh_token_enc").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.refresh_token_enc) return null;
  return { gm: gmailFor(decryptToken(data.refresh_token_enc)), email: data.email };
}

/** One sync of every connected mailbox, or only `userId` (Sync now). */
export async function runGmailSync(opts: { userId?: string } = {}) {
  if (!gmailConfigured()) return { outcome: "disabled" as const, message: "Gmail is not set up (Google OAuth client and GMAIL_TOKEN_KEY)." };
  const db = createAdminClient();
  return withJob(
    db,
    GMAIL_SYNC_JOB,
    async () => {
      let q = db.from("gmail_connection").select("user_id, email, refresh_token_enc, auto_pickup, auto_since, last_pickup").not("refresh_token_enc", "is", null);
      if (opts.userId) q = q.eq("user_id", opts.userId);
      const { data, error } = await q.order("user_id").limit(200);
      if (error) throw new Error(`connections: ${error.message}`);
      const res: GmailSyncResult = { mailboxes: 0, added: 0, picked: 0, ambiguous: 0, errors: [] };
      for (const c of (data ?? []) as Conn[]) {
        res.mailboxes++;
        await syncMailbox(db, c, res);
      }
      return res;
    },
    {
      staleMinutes: 15,
      summary: (r) => ({ rowsIn: r.mailboxes, rowsOut: r.added + r.picked, note: `${r.mailboxes} mailboxes, ${r.added} messages, ${r.picked} threads picked up${r.errors.length ? `; errors: ${r.errors.join("; ").slice(0, 400)}` : ""}`, failed: r.mailboxes > 0 && r.errors.length === r.mailboxes }),
    },
  );
}
