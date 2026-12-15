"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Field, Input, Modal, Select, Small, Stack, TextArea, kitStyles as s, useToast } from "@/shared/kit";
import { plainCaught } from "@/shared/db-errors";
import {
  disconnectGmailAction,
  linkThreadAction,
  readThreadAction,
  searchThreadsAction,
  sendEmailAction,
  setAutoPickupAction,
  syncGmailNowAction,
  unlinkThreadAction,
  type ReadMessage,
  type ThreadHit,
} from "../server/gmail/actions";

/**
 * Gmail on Outreach (owner decision 32): Settings › Email controls, Link emails (search your Gmail), read a thread
 * live, send one hand-typed email (the server checks EU/EEA and opt-outs first). Nothing is sent automatically.
 */
type Option = { value: string; label: string };
type R = { ok: true; message: string } | { ok: false; error: string };

function useRun() {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const run = (call: () => Promise<R>, after?: () => void) =>
    start(async () => {
      try {
        const r = await call();
        if (r.ok) {
          if (r.message) toast(r.message);
          after?.();
          router.refresh();
        } else toast(r.error, "error");
      } catch (err) {
        toast(plainCaught(err), "error");
      }
    });
  return { pending, run };
}

export function GmailControls({ autoPickup }: { autoPickup: boolean }) {
  const { pending, run } = useRun();
  return (
    <div className={s.row}>
      <button type="button" className={s.btn} disabled={pending} onClick={() => run(syncGmailNowAction)}>
        Sync now
      </button>
      <button
        type="button"
        className={s.btn}
        disabled={pending}
        onClick={() => {
          const fd = new FormData();
          fd.set("on", autoPickup ? "false" : "true");
          run(() => setAutoPickupAction(fd));
        }}
      >
        {autoPickup ? "Turn auto-pickup off" : "Turn auto-pickup on"}
      </button>
      <button type="button" className={s.textBtn} disabled={pending} onClick={() => run(disconnectGmailAction)}>
        Disconnect
      </button>
    </div>
  );
}

function LinkForm({ accountId, defaultQuery, contacts, close }: { accountId: string; defaultQuery: string; contacts: Option[]; close: () => void }) {
  const [q, setQ] = useState(defaultQuery);
  const [hits, setHits] = useState<ThreadHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [person, setPerson] = useState("");
  const [busy, start] = useTransition();
  const { pending, run } = useRun();
  const search = () =>
    start(async () => {
      setError(null);
      const r = await searchThreadsAction(q);
      if (r.ok) setHits(r.data ?? []);
      else setError(r.error);
    });
  return (
    <Stack gap={3}>
      <form
        className={s.row}
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <Field label="Search your Gmail" hint="Gmail's own search words, e.g. from:chief@police.example or a subject.">
          <Input value={q} onChange={(e) => setQ(e.target.value)} required maxLength={300} />
        </Field>
        <button type="submit" className={s.btn} disabled={busy}>
          Search
        </button>
      </form>
      {contacts.length ? (
        <Field label="Contact">
          <Select value={person} onChange={(e) => setPerson(e.target.value)} options={contacts} placeholder="No one in particular" />
        </Field>
      ) : null}
      {error ? <p className={s.errorText}>{error}</p> : null}
      {hits?.length === 0 ? <Small>No threads found.</Small> : null}
      {hits?.map((h) => (
        <div key={h.id} className={s.row} style={{ justifyContent: "space-between", borderTop: "1px solid var(--hairline)", paddingTop: "var(--s2)" }}>
          <Stack gap={1}>
            <strong>{h.subject || "(no subject)"}</strong>
            <Small>{`${h.count} messages, ${h.firstDate} to ${h.lastDate}. ${h.people.join(", ")}`}</Small>
          </Stack>
          {h.linkedAccountId ? (
            <Small>{h.linkedAccountId === accountId ? "Linked here" : "Linked to another account"}</Small>
          ) : (
            <button type="button" className={s.btn} disabled={pending} onClick={() => run(() => linkThreadAction({ accountId, threadId: h.id, ...(person ? { personId: person } : {}) }), close)}>
              Link
            </button>
          )}
        </div>
      ))}
      <div className={s.row}>
        <button type="button" className={s.btn} onClick={close}>
          Close
        </button>
      </div>
    </Stack>
  );
}

export function LinkEmailsButton({ accountId, defaultQuery, contacts }: { accountId: string; defaultQuery: string; contacts: Option[] }) {
  return (
    <Modal trigger="Link emails" triggerVariant="text" title="Link emails" description="Find threads in your Gmail and link them to this account. Their messages become activities and keep syncing.">
      {(close) => <LinkForm accountId={accountId} defaultQuery={defaultQuery} contacts={contacts} close={close} />}
    </Modal>
  );
}

function ComposeForm({ accountId, contacts, to, subject, threadRowId, close }: { accountId: string; contacts: Array<Option & { email: string | null }>; to?: string; subject?: string; threadRowId?: string; close: () => void }) {
  const [person, setPerson] = useState("");
  const [toValue, setTo] = useState(to ?? "");
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useRun();
  return (
    <form
      className={s.stack}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setError(null);
        run(async () => {
          const r = await sendEmailAction({
            accountId,
            to: String(fd.get("to") ?? ""),
            cc: String(fd.get("cc") ?? "") || undefined,
            bcc: String(fd.get("bcc") ?? "") || undefined,
            subject: String(fd.get("subject") ?? ""),
            body: String(fd.get("body") ?? ""),
            ...(person ? { personId: person } : {}),
            ...(threadRowId ? { threadRowId } : {}),
          });
          if (!r.ok) setError(r.error);
          return r;
        }, close);
      }}
    >
      {contacts.length && !threadRowId ? (
        <Field label="Contact">
          <Select
            value={person}
            onChange={(e) => {
              setPerson(e.target.value);
              const c = contacts.find((x) => x.value === e.target.value);
              if (c?.email) setTo(c.email);
            }}
            options={contacts}
            placeholder="Choose a contact"
          />
        </Field>
      ) : null}
      <Field label="To">
        <Input name="to" required value={toValue} onChange={(e) => setTo(e.target.value)} maxLength={2000} />
      </Field>
      <div className={s.row}>
        <Field label="Cc">
          <Input name="cc" maxLength={2000} />
        </Field>
        <Field label="Bcc">
          <Input name="bcc" maxLength={2000} />
        </Field>
      </div>
      <Field label="Subject">
        <Input name="subject" required maxLength={300} defaultValue={subject ?? ""} />
      </Field>
      <Field label="Message" hint="Typed by you. Sent from your Gmail; nothing is sent automatically.">
        <TextArea name="body" required rows={10} maxLength={50000} />
      </Field>
      {error ? <p className={s.errorText}>{error}</p> : null}
      <div className={s.row}>
        <button type="submit" className={s.primary} disabled={pending}>
          Send
        </button>
        <button type="button" className={s.btn} onClick={close}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function SendEmailButton({ accountId, contacts, label = "Send email", to, subject, threadRowId }: { accountId: string; contacts: Array<Option & { email: string | null }>; label?: string; to?: string; subject?: string; threadRowId?: string }) {
  return (
    <Modal trigger={label} triggerVariant="text" title={threadRowId ? "Reply" : "Send email"} description="From your connected Gmail. EU and EEA accounts need the GDPR sign-off first; opted-out addresses are refused.">
      {(close) => <ComposeForm accountId={accountId} contacts={contacts} to={to} subject={subject} threadRowId={threadRowId} close={close} />}
    </Modal>
  );
}

function Reader({ rowId, close }: { rowId: string; close: () => void }) {
  const [msgs, setMsgs] = useState<ReadMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = msgs === null && error === null;
  useEffect(() => {
    let live = true;
    readThreadAction(rowId)
      .then((r) => {
        if (!live) return;
        if (r.ok) setMsgs(r.data?.messages ?? []);
        else setError(r.error);
      })
      .catch((err: unknown) => live && setError(plainCaught(err)));
    return () => {
      live = false;
    };
  }, [rowId]);
  return (
    <Stack gap={3}>
      {busy ? <Small>Loading the thread from Gmail…</Small> : null}
      {error ? <p className={s.errorText}>{error}</p> : null}
      {msgs?.map((m) => (
        <div key={m.id} style={{ borderTop: "1px solid var(--hairline)", paddingTop: "var(--s2)" }}>
          <Small>{`${m.out ? "Sent" : "Received"} ${new Date(m.date).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}. From ${m.from}. To ${m.to}`}</Small>
          <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", margin: "var(--s2) 0 0" }}>{m.body}</pre>
          {m.attachments.length ? <Small>{`Attachments: ${m.attachments.join(", ")}`}</Small> : null}
        </div>
      ))}
      <div className={s.row}>
        <button type="button" className={s.btn} onClick={close}>
          Close
        </button>
      </div>
    </Stack>
  );
}

export function ReadThreadButton({ rowId, subject }: { rowId: string; subject: string | null }) {
  return (
    <Modal trigger="Read" triggerVariant="text" title={subject || "Email thread"} description="Read live from your Gmail; nothing is stored.">
      {(close) => <Reader rowId={rowId} close={close} />}
    </Modal>
  );
}

export function UnlinkThreadButton({ rowId, accountId }: { rowId: string; accountId: string }) {
  const { pending, run } = useRun();
  return (
    <button
      type="button"
      className={s.textBtn}
      disabled={pending}
      onClick={() => {
        const fd = new FormData();
        fd.set("rowId", rowId);
        fd.set("accountId", accountId);
        run(() => unlinkThreadAction(fd));
      }}
    >
      Unlink
    </button>
  );
}
