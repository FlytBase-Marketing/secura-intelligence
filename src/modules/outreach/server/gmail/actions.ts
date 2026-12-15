"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/shared/auth/session";
import { plainRpcError } from "@/shared/db-errors";
import { createAdminClient } from "@/shared/supabase/admin";
import { createClient } from "@/shared/supabase/server";
import { buildRaw, toBase64Url } from "../../rules/gmail-mime";
import { isOurs, messageBody, parseAddrs } from "../../rules/gmail-read";
import { sendGuard } from "../../rules/send-guard";
import { getGdprSignoff } from "../compliance";
import { header, gmailConfigured, type GmailMessage, type GmailThread } from "./client";
import { mailboxOf, runGmailSync, syncOneThread } from "./sync";

/**
 * Gmail actions for a signed-in person (owner decision 32). Each person uses only their own mailbox. Sending is one
 * hand-typed email at a time, refused for EU/EEA accounts before the GDPR sign-off and for suppressed accounts or
 * emails (send-guard.ts). Thread bodies are read live and returned to the screen; they are never stored.
 */
type Result<T = undefined> = { ok: true; message: string; data?: T } | { ok: false; error: string };

const fail = (err: unknown, what: string): { ok: false; error: string } => {
  unstable_rethrow(err);
  console.error(`gmail: ${what} failed`, err);
  const m = err instanceof Error ? err.message : "";
  return { ok: false, error: m.startsWith("Gmail") || m.startsWith("Connect") || m.includes("not set up") ? m : `Could not ${what}. ${m}`.trim() };
};

async function mine() {
  const user = await requireUser();
  if (!gmailConfigured()) throw new Error("Gmail is not set up yet: ask an admin to add the Google OAuth client.");
  const box = await mailboxOf(user.id);
  if (!box) throw new Error("Connect Gmail first (Settings › Email).");
  return { user, ...box };
}

export async function disconnectGmailAction(): Promise<Result> {
  try {
    const user = await requireUser();
    const { error } = await createAdminClient().rpc("gmail_disconnect", { p_user_id: user.id });
    if (error) return { ok: false, error: plainRpcError(error, "Could not disconnect Gmail.") };
    revalidatePath("/settings/email");
    return { ok: true, message: "Gmail disconnected. Linked threads and activities stay." };
  } catch (err) {
    return fail(err, "disconnect Gmail");
  }
}

export async function setAutoPickupAction(fd: FormData): Promise<Result> {
  try {
    await requireUser();
    const on = fd.get("on") === "true";
    const db = await createClient();
    const { error } = await db.rpc("gmail_set_auto_pickup", { p_on: on });
    if (error) return { ok: false, error: plainRpcError(error, "Could not change auto-pickup.") };
    revalidatePath("/settings/email");
    return { ok: true, message: on ? "Auto-pickup on: new threads with your contacts are linked automatically." : "Auto-pickup off." };
  } catch (err) {
    return fail(err, "change auto-pickup");
  }
}

export async function syncGmailNowAction(): Promise<Result> {
  try {
    const user = await requireUser();
    const r = await runGmailSync({ userId: user.id });
    revalidatePath("/outreach", "layout");
    revalidatePath("/settings/email");
    if (r.outcome === "succeeded") return { ok: true, message: r.message };
    return { ok: false, error: r.message };
  } catch (err) {
    return fail(err, "sync Gmail");
  }
}

export type ThreadHit = { id: string; subject: string; snippet: string; count: number; firstDate: string; lastDate: string; people: string[]; linkedAccountId: string | null };

/** Search your Gmail (Gmail's own search words) to find threads to link. */
export async function searchThreadsAction(q: string): Promise<Result<ThreadHit[]>> {
  try {
    const { user, gm, email } = await mine();
    const query = z.string().trim().min(1).max(300).parse(q);
    const l = await gm.call<{ threads?: Array<{ id: string; snippet?: string }> }>(`threads?maxResults=20&q=${encodeURIComponent(query)}`);
    const ids = (l.threads ?? []).map((t) => t.id);
    const db = await createClient();
    // At most 20 ids (maxResults=20 above).
    const chunk = ids.slice(0, 20);
    const { data: linked } = chunk.length ? await db.from("gmail_thread").select("gmail_thread_id, account_id").eq("user_id", user.id).eq("status", "linked").in("gmail_thread_id", chunk).throwOnError() : { data: [] };
    const linkedOf = new Map((linked ?? []).map((r) => [r.gmail_thread_id, r.account_id]));
    const hits = await Promise.all(
      (l.threads ?? []).map(async (t) => {
        const d = await gm.call<GmailThread>(`threads/${t.id}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Subject`);
        const msgs = d.messages ?? [];
        const people = new Set<string>();
        for (const m of msgs) for (const h of ["From", "To", "Cc"]) for (const p of parseAddrs(header(m, h))) if (!isOurs(p.email, email)) people.add(p.name ? `${p.name} <${p.email}>` : p.email);
        const day = (m: GmailMessage | undefined) => (m ? new Date(Number(m.internalDate)).toISOString().slice(0, 10) : "");
        return { id: t.id, subject: header(msgs[0], "Subject"), snippet: t.snippet ?? "", count: msgs.length, firstDate: day(msgs[0]), lastDate: day(msgs.at(-1)), people: [...people].slice(0, 6), linkedAccountId: linkedOf.get(t.id) ?? null };
      }),
    );
    return { ok: true, message: `${hits.length} threads`, data: hits };
  } catch (err) {
    return fail(err, "search Gmail");
  }
}

const linkSchema = z.object({ accountId: z.uuid(), threadId: z.string().regex(/^[0-9a-zA-Z_-]{6,64}$/), personId: z.uuid().optional() });

/** Link a thread from your mailbox to an account; its messages become activities now and on every sync. */
export async function linkThreadAction(input: z.input<typeof linkSchema>): Promise<Result> {
  try {
    const { user } = await mine();
    const p = linkSchema.parse(input);
    const db = await createClient();
    const { data: rowId, error } = await db.rpc("gmail_link_thread", { p_gmail_thread_id: p.threadId, p_fields: { account_id: p.accountId, ...(p.personId ? { person_id: p.personId } : {}) }, p_source: "ui" });
    if (error) return { ok: false, error: plainRpcError(error, "Could not link the thread.") };
    const added = await syncOneThread(user.id, rowId as string);
    revalidatePath(`/accounts/${p.accountId}`, "layout");
    revalidatePath("/outreach", "layout");
    return { ok: true, message: `Thread linked; ${added} messages added as activities.` };
  } catch (err) {
    return fail(err, "link the thread");
  }
}

export async function unlinkThreadAction(fd: FormData): Promise<Result> {
  try {
    await requireUser();
    const id = z.uuid().parse(fd.get("rowId"));
    const accountId = z.uuid().parse(fd.get("accountId"));
    const db = await createClient();
    const { data, error } = await db.rpc("gmail_unlink_thread", { p_id: id, p_source: "ui" });
    if (error) return { ok: false, error: plainRpcError(error, "Could not unlink the thread.") };
    revalidatePath(`/accounts/${accountId}`, "layout");
    revalidatePath("/outreach", "layout");
    return { ok: true, message: `Thread unlinked; ${Number(data ?? 0)} activities voided. It is never picked up again.` };
  } catch (err) {
    return fail(err, "unlink the thread");
  }
}

export type ReadMessage = { id: string; from: string; to: string; date: string; subject: string; out: boolean; body: string; attachments: string[] };

/** Read a linked thread live from your mailbox (nothing is stored). */
export async function readThreadAction(rowId: string): Promise<Result<{ messages: ReadMessage[]; lastMessageId: string | null }>> {
  try {
    const { user, gm, email } = await mine();
    const db = await createClient();
    const { data: row } = await db.from("gmail_thread").select("gmail_thread_id, user_id").eq("id", z.uuid().parse(rowId)).maybeSingle().throwOnError();
    if (!row || row.user_id !== user.id) return { ok: false, error: "This thread is in a colleague's mailbox; only they can open it." };
    const d = await gm.call<GmailThread>(`threads/${encodeURIComponent(row.gmail_thread_id)}?format=full`);
    const messages = (d.messages ?? []).map((m) => {
      const from = parseAddrs(header(m, "From"))[0] ?? { name: "", email: "" };
      const b = messageBody(m.payload as Parameters<typeof messageBody>[0]);
      return {
        id: m.id,
        from: from.name ? `${from.name} <${from.email}>` : from.email,
        to: header(m, "To"),
        date: new Date(Number(m.internalDate)).toISOString(),
        subject: header(m, "Subject"),
        out: isOurs(from.email, email),
        body: b.text,
        attachments: b.attachments,
      };
    });
    return { ok: true, message: "", data: { messages, lastMessageId: d.messages?.at(-1)?.id ?? null } };
  } catch (err) {
    return fail(err, "read the thread");
  }
}

const sendSchema = z.object({
  accountId: z.uuid(),
  personId: z.uuid().optional(),
  to: z.string().min(3).max(2000),
  cc: z.string().max(2000).optional(),
  bcc: z.string().max(2000).optional(),
  subject: z.string().trim().min(1).max(300),
  body: z.string().trim().min(1).max(50000),
  threadRowId: z.uuid().optional(),
});

const hash = (e: string) => createHash("sha256").update(e.trim().toLowerCase()).digest("hex");

/** Send one hand-typed email from your Gmail, log it on the account and link its thread. */
export async function sendEmailAction(input: z.input<typeof sendSchema>): Promise<Result> {
  try {
    const { user, gm, email } = await mine();
    const p = sendSchema.parse(input);
    const db = await createClient();

    // Thread to reply in (yours only).
    let threadId: string | undefined;
    let inReplyTo = "";
    let references = "";
    if (p.threadRowId) {
      const { data: row } = await db.from("gmail_thread").select("gmail_thread_id, user_id").eq("id", p.threadRowId).maybeSingle().throwOnError();
      if (!row || row.user_id !== user.id) return { ok: false, error: "You can reply only in threads from your own mailbox." };
      threadId = row.gmail_thread_id;
      const t = await gm.call<GmailThread>(`threads/${encodeURIComponent(threadId)}?format=metadata&metadataHeaders=Message-ID&metadataHeaders=References`);
      inReplyTo = header(t.messages?.at(-1), "Message-ID");
      references = header(t.messages?.at(-1), "References");
    }
    const mail = buildRaw({ to: p.to, cc: p.cc, bcc: p.bcc, subject: p.subject, body: p.body, inReplyTo, references });

    // The checks, with fresh data, right before sending (NFR-5, suppression).
    const { data: acc } = await db.from("account").select("country_code").eq("id", p.accountId).maybeSingle().throwOnError();
    const all = [...mail.to, ...mail.cc, ...mail.bcc];
    const { data: supp } = await db.from("v_suppression_effective").select("account_id, email, email_hash").or(`account_id.eq.${p.accountId},email.in.(${all.map((e) => `"${e}"`).join(",")}),email_hash.in.(${all.map(hash).join(",")})`).throwOnError();
    const suppressed = new Set<string>();
    for (const e of all) if ((supp ?? []).some((s) => s.email === e || s.email_hash === hash(e))) suppressed.add(e);
    const guard = sendGuard({
      accountCountryCode: acc?.country_code ?? null,
      gdprSignedOff: !!(await getGdprSignoff()),
      accountSuppressed: (supp ?? []).some((s) => s.account_id === p.accountId),
      recipients: all,
      suppressedEmails: suppressed,
    });
    if (!guard.ok) {
      const why =
        guard.reason === "eu_eea_no_signoff"
          ? "This account is in the EU or EEA, and the GDPR sign-off is not recorded yet (Settings › GDPR sign-off)."
          : guard.reason === "account_suppressed"
            ? "This account asked not to be contacted."
            : guard.reason === "email_suppressed"
              ? `These addresses opted out: ${guard.emails.join(", ")}.`
              : "Add at least one address in To.";
      return { ok: false, error: `Not sent. ${why}` };
    }

    const sent = await gm.call<{ id: string; threadId: string }>("messages/send", { method: "POST", body: JSON.stringify({ raw: toBase64Url(mail.raw), ...(threadId ? { threadId } : {}) }) });
    // Link the thread and log the email (the sync skips it later by its message id).
    const { error: le } = await db.rpc("gmail_link_thread", { p_gmail_thread_id: sent.threadId, p_fields: { account_id: p.accountId, subject: p.subject, ...(p.personId ? { person_id: p.personId } : {}) }, p_source: "ui" });
    const { error: te } = await db.rpc("outreach_save_touch", {
      p_id: null as unknown as string,
      p_fields: {
        account_id: p.accountId,
        person_id: p.personId ?? null,
        touched_on: new Date().toISOString().slice(0, 10),
        channel: "email",
        direction: "out",
        outcome: "no_reply",
        notes: `${p.subject}. To ${mail.to.join(", ")}${mail.cc.length ? `, Cc ${mail.cc.join(", ")}` : ""}`.slice(0, 280),
        gmail_thread_id: sent.threadId,
        gmail_message_id: sent.id,
        from_email: email,
      },
      p_source: "ui",
    });
    revalidatePath(`/accounts/${p.accountId}`, "layout");
    revalidatePath("/outreach", "layout");
    if (le || te) return { ok: true, message: `Sent from ${email}, but it was not fully logged (${(le ?? te)?.message}). Sync now will pick it up.` };
    return { ok: true, message: `Sent from ${email} and logged.` };
  } catch (err) {
    return fail(err, "send the email");
  }
}
