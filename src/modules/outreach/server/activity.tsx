import "server-only";
import {
  BarList,
  Card,
  CardGrid,
  CellSub,
  DataTable,
  EmptyState,
  formatDay,
  listParams,
  Muted,
  Num,
  PageHeader,
  QuickViews,
  Row,
  Small,
  Stack,
  StatCard,
  TextLink,
  kitStyles as k,
} from "@/shared/kit";
import { OUTREACH_WORDS as W } from "@/shared/ui/words-outreach";
import { addDays, dayDiff, isReply, metrics } from "../rules/status";
import { nextStepText } from "./panels";
import { getOutreachBoard, type OutreachBoard, type TouchView } from "./queries";

/**
 * Outreach › Activity (S-local-121; the tracker's Activity view): a period, six measures, outbound by channel, and the
 * rows by account or every activity. Measures from rules/status.ts `metrics` (Next step coverage, On-time rate).
 */
type SP = Record<string, string | string[] | undefined>;
export const ACTIVITY_PERIODS = [7, 14, 30, 90] as const;

export function parsePeriod(v: string): number {
  const n = Number(v);
  return (ACTIVITY_PERIODS as readonly number[]).includes(n) ? n : 30;
}

function inPeriod(b: OutreachBoard, days: number): TouchView[] {
  const from = addDays(b.today, -days);
  return b.touches
    .filter((t) => t.touchedOn > from && t.touchedOn <= b.today)
    .sort((p, q) => (`${q.touchedOn}|${q.createdAt}` < `${p.touchedOn}|${p.createdAt}` ? -1 : 1));
}

export async function OutreachActivityPanel({ searchParams }: { searchParams: SP }) {
  const b = await getOutreachBoard();
  const lp = listParams("/outreach/activity", searchParams);
  const days = parsePeriod(lp.get("days"));
  const view = lp.get("view") === "touches" ? "touches" : "accounts";
  const m = metrics(b.data, b.params, b.today, days, b.states);
  const touches = inPeriod(b, days);
  const out = touches.filter((t) => t.direction === "out");
  const replies = touches.filter((t) => isReply(t) && t.outcome !== "bounced");
  const meetings = touches.filter((t) => t.outcome === "meeting_booked");
  const openIds = b.accounts.filter((a) => !a.closedReason).map((a) => a.id);
  const lateOrUndated = openIds.filter((id) => {
    const ns = b.steps[id];
    return ns && (!ns.due || ns.due < b.today);
  }).length;
  const byChannel = Object.entries(
    out.reduce<Record<string, number>>((acc, t) => {
      acc[t.channel] = (acc[t.channel] ?? 0) + 1;
      return acc;
    }, {}),
  )
    .sort((p, q) => q[1] - p[1])
    .map(([k, v]) => ({ key: k, label: (W.channel as Record<string, string>)[k] ?? k, value: v }));

  const accountRows = b.accounts
    .map((a) => {
      const mine = touches.filter((t) => t.accountId === a.id || t.aboutAccountIds.includes(a.id));
      return {
        a,
        sent: mine.filter((t) => t.direction === "out").length,
        replies: mine.filter((t) => isReply(t) && t.outcome !== "bounced").length,
        meetings: mine.filter((t) => t.outcome === "meeting_booked").length,
        last: mine[0]?.touchedOn ?? null,
      };
    })
    .filter((r) => r.sent || r.replies || r.meetings)
    .sort((p, q) => (q.last ?? "") < (p.last ?? "") ? -1 : 1);

  const name = (id: string) => b.accountNames.get(id) ?? "Account";
  const who = (t: TouchView) => (t.personId ? (b.contacts.get(t.personId)?.name ?? null) : t.fromName);

  return (
    <Stack gap={4}>
      <PageHeader
        title={W.activity.title}
        description={W.activity.description}
        actions={
          <a className={k.btn} href={`/outreach/activity/export?days=${days}`} download>
            {W.activity.export}
          </a>
        }
      />
      <QuickViews items={ACTIVITY_PERIODS.map((d) => ({ label: W.activity.period(d), href: lp.href({ days: d === 30 ? null : d }), active: d === days }))} />
      <CardGrid cols={3}>
        <StatCard label={W.activity.stats.coverage} value={m.coverage.pct} note={W.activity.stats.coverageNote(m.coverage.covered, m.coverage.total)} />
        <StatCard
          label={W.activity.stats.onTime}
          value={m.onTime.pct ?? 0}
          note={W.activity.stats.onTimeNote(m.onTime.onTime, m.onTime.total)}
        />
        <StatCard label={W.activity.stats.overdue} value={lateOrUndated} note={W.activity.stats.overdueNote} />
        <StatCard label={W.activity.stats.sent} value={out.length} note={W.activity.stats.sentNote} />
        <StatCard label={W.activity.stats.replies} value={replies.length} note={W.activity.stats.repliesNote} />
        <StatCard label={W.activity.stats.meetings} value={meetings.length} />
      </CardGrid>
      <Card title={W.activity.channels}>
        {byChannel.length ? <BarList rows={byChannel} label={W.activity.channels} /> : <Muted>{W.activity.empty}</Muted>}
        <Small>{W.activity.channelsNote}</Small>
      </Card>
      <QuickViews
        items={[
          { label: W.activity.views.accounts, href: lp.href({ view: null }), active: view === "accounts", count: accountRows.length },
          { label: W.activity.views.touches, href: lp.href({ view: "touches" }), active: view === "touches", count: touches.length },
        ]}
      />
      {view === "accounts" ? (
        <DataTable
          caption={W.activity.views.accounts}
          rows={accountRows}
          rowKey={(r) => r.a.id}
          empty={<EmptyState title={W.activity.empty} />}
          foot={<Small>{W.activity.note}</Small>}
          columns={[
            { key: "a", header: W.activity.columns.account, frozen: true, cell: (r) => <TextLink href={`/accounts/${r.a.id}/outreach`}>{r.a.name}</TextLink> },
            { key: "s", header: W.activity.columns.sent, align: "right", cell: (r) => <Num>{r.sent}</Num> },
            { key: "r", header: W.activity.columns.replies, align: "right", cell: (r) => <Num>{r.replies}</Num> },
            { key: "m", header: W.activity.columns.meetings, align: "right", cell: (r) => <Num>{r.meetings}</Num> },
            {
              key: "l",
              header: W.activity.columns.last,
              cell: (r) =>
                r.last ? (
                  <Stack gap={1}>
                    <span>{formatDay(r.last)}</span>
                    <CellSub>{`${dayDiff(b.today, r.last)} days ago`}</CellSub>
                  </Stack>
                ) : (
                  <Muted>—</Muted>
                ),
            },
            { key: "n", header: W.activity.columns.next, cell: (r) => nextStepText(b, b.steps[r.a.id] ?? null) ?? <Muted>—</Muted> },
          ]}
        />
      ) : (
        <DataTable
          caption={W.activity.views.touches}
          rows={touches}
          rowKey={(t) => t.id}
          empty={<EmptyState title={W.activity.empty} />}
          foot={<Small>{W.activity.note}</Small>}
          columns={[
            { key: "d", header: W.columns.date, frozen: true, cell: (t) => formatDay(t.touchedOn) },
            {
              key: "a",
              header: W.columns.account,
              cell: (t) => (
                <Stack gap={1}>
                  <TextLink href={`/accounts/${t.accountId}/outreach`}>{name(t.accountId)}</TextLink>
                  {t.aboutAccountIds.length ? <CellSub>{W.tab.alsoFor(t.aboutAccountIds.map(name).join(", "))}</CellSub> : null}
                </Stack>
              ),
            },
            {
              key: "c",
              header: W.columns.channel,
              cell: (t) => (
                <Stack gap={1}>
                  <span>{W.channel[t.channel]}</span>
                  <CellSub>{`${W.direction[t.direction]}, ${W.outcome[t.outcome]}`}</CellSub>
                </Stack>
              ),
            },
            { key: "p", header: W.columns.contact, cell: (t) => who(t) ?? <Muted>—</Muted> },
            { key: "n", header: W.columns.notes, cell: (t) => t.notes ?? <Muted>—</Muted> },
            { key: "b", header: W.columns.by, cell: (t) => (t.doneByName ? t.doneByName : t.loggedBy ? (b.userNames.get(t.loggedBy) ?? "") : t.source === "gmail" ? "Gmail" : "") },
          ]}
        />
      )}
      <Row>
        <Small>{`Period ends ${formatDay(b.today)}.`}</Small>
      </Row>
    </Stack>
  );
}

const csvCell = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Export CSV: every activity in the period (`?days=`), newest first. */
export async function outreachActivityCsv(params: Record<string, string>): Promise<string> {
  const b = await getOutreachBoard();
  const touches = inPeriod(b, parsePeriod(params.days ?? ""));
  const head = ["Date", "Account", "Also counts for", "Channel", "Direction", "Outcome", "Contact", "Notes", "Done by", "Logged by", "Source"];
  const rows = touches.map((t) => [
    t.touchedOn,
    b.accountNames.get(t.accountId) ?? "",
    t.aboutAccountIds.map((x) => b.accountNames.get(x) ?? "").join("; "),
    W.channel[t.channel],
    W.direction[t.direction],
    W.outcome[t.outcome],
    t.personId ? (b.contacts.get(t.personId)?.name ?? "") : (t.fromName ?? ""),
    t.notes ?? "",
    t.doneByName ?? "",
    t.loggedBy ? (b.userNames.get(t.loggedBy) ?? "") : "",
    t.source,
  ]);
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
}
