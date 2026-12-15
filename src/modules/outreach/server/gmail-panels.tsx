import "server-only";
import { Card, CellSub, DataTable, EmptyState, formatDay, KeyFields, LinkButton, Muted, Small, Stack } from "@/shared/kit";
import { Icon } from "@/shared/shell/icons";
import { GmailControls, LinkEmailsButton, ReadThreadButton, SendEmailButton, UnlinkThreadButton } from "../ui/gmail";
import { gmailConfigured } from "./gmail/client";
import { getAccountThreads, getGmailStatus, type OutreachBoard } from "./queries";

/**
 * Gmail screens (owner decision 32): Settings › Email (each person's own connection) and the Email threads card on
 * the account's Outreach tab. Thread bodies are read live, only by the mailbox's owner.
 */
export async function EmailSettingsPanel({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const st = await getGmailStatus(gmailConfigured());
  const status = typeof searchParams.gmail === "string" ? searchParams.gmail : null;
  const msg = typeof searchParams.msg === "string" ? searchParams.msg : null;
  return (
    <Stack gap={4}>
      {status === "connected" ? <Small>Gmail connected.</Small> : null}
      {status === "error" && msg ? <p role="alert">{msg}</p> : null}
      <Card title="Gmail" icon={<Icon name="outreach" size={16} />}>
        {!st.configured ? (
          <Muted>Gmail is not set up yet. An admin adds the Google OAuth client (Gmail API on, internal consent screen) and GMAIL_TOKEN_KEY to the app&apos;s settings.</Muted>
        ) : st.connected ? (
          <Stack gap={3}>
            <KeyFields
              fields={[
                { label: "Connected", value: st.connected.email, note: `since ${formatDay(st.connected.connectedAt)}` },
                { label: "Auto-pickup", value: st.connected.autoPickup ? "On" : "Off", note: "New threads with a contact's email, or a domain that belongs to one account, are linked automatically." },
                { label: "Last sync", value: st.connected.lastSyncAt ? new Date(st.connected.lastSyncAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "Not yet", note: st.connected.lastError ?? "Every 10 minutes" },
              ]}
            />
            <GmailControls autoPickup={st.connected.autoPickup} />
          </Stack>
        ) : (
          <Stack gap={3}>
            <Muted>Connect your own Gmail to link threads to accounts, read them here and send hand-typed emails. Nothing is sent automatically; email text is never stored or given to AI.</Muted>
            <div>
              <LinkButton href="/api/outreach/gmail/connect" variant="primary" prefetch={false}>
                Connect Gmail
              </LinkButton>
            </div>
          </Stack>
        )}
      </Card>
    </Stack>
  );
}

/** The account's Email threads (Outreach tab). */
export async function AccountThreadsCard({ b, accountId }: { b: OutreachBoard; accountId: string }) {
  const st = await getGmailStatus(gmailConfigured());
  const threads = await getAccountThreads(accountId, b.userNames);
  const contacts = b.data.contacts.filter((c) => c.accountId === accountId);
  const options = contacts.map((c) => ({ value: c.id, label: c.title ? `${c.name}, ${c.title}` : c.name, email: c.email }));
  const query = contacts
    .map((c) => c.email)
    .filter((e): e is string => !!e)
    .slice(0, 5)
    .map((e) => `from:${e} OR to:${e}`)
    .join(" OR ");
  const connected = !!st.connected;
  return (
    <DataTable
      title="Email threads"
      caption="Email threads"
      action={
        connected ? (
          <div style={{ display: "flex", gap: "var(--s3)" }}>
            <LinkEmailsButton accountId={accountId} defaultQuery={query} contacts={options} />
            <SendEmailButton accountId={accountId} contacts={options} />
          </div>
        ) : (
          <LinkButton href="/settings/email" variant="text">
            {st.configured ? "Connect Gmail" : "Gmail not set up"}
          </LinkButton>
        )
      }
      rows={threads}
      rowKey={(t) => t.id}
      empty={<EmptyState title="No email threads linked." />}
      foot={<Small>Only the mailbox&apos;s owner can read or reply to a thread. Unlink voids its activities; the thread is never picked up again.</Small>}
      columns={[
        {
          key: "s",
          header: "Subject",
          frozen: true,
          cell: (t) => (
            <Stack gap={1}>
              <span>{t.subject || "(no subject)"}</span>
              {t.auto ? <CellSub>Picked up automatically</CellSub> : null}
            </Stack>
          ),
        },
        { key: "m", header: "Mailbox", cell: (t) => t.mailbox },
        { key: "l", header: "Last sync", cell: (t) => (t.lastSyncedAt ? formatDay(t.lastSyncedAt) : <Muted>—</Muted>) },
        {
          key: "a",
          header: "",
          cell: (t) =>
            t.mine && connected ? (
              <div style={{ display: "flex", gap: "var(--s3)" }}>
                <ReadThreadButton rowId={t.id} subject={t.subject} />
                <SendEmailButton accountId={accountId} contacts={options} label="Reply" subject={t.subject ? (t.subject.startsWith("Re:") ? t.subject : `Re: ${t.subject}`) : ""} threadRowId={t.id} />
                <UnlinkThreadButton rowId={t.id} accountId={accountId} />
              </div>
            ) : null,
        },
      ]}
    />
  );
}
