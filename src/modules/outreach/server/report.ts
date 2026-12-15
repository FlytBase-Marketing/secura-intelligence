import "server-only";
import { OUTREACH_WORDS as W } from "@/shared/ui/words-outreach";
import { metrics } from "../rules/status";
import { nextStepText } from "./panels";
import { getAccountOutreach, getOutreachBoard, type OutreachBoard, type TrackedAccount } from "./queries";

/**
 * The outreach tracker report (decision 32, O1 step 6): one read for the Researcher's `get_outreach`, the MCP server
 * and the agent CLI (`tracker.mjs report`). Plain data; every row has an href into the app. Email bodies are never
 * stored, so none are returned.
 */
export type OutreachReportRow = {
  accountId: string;
  name: string;
  type: string;
  country: string | null;
  owner: string | null;
  board: string;
  status: string;
  leadStatus: string;
  nextStep: string | null;
  due: string | null;
  lastActivity: string | null;
  activities: number;
  href: string;
};

function row(b: OutreachBoard, a: TrackedAccount): OutreachReportRow {
  const st = b.states[a.id];
  const ns = b.steps[a.id] ?? null;
  return {
    accountId: a.id,
    name: a.name,
    type: W.type[a.type],
    country: a.countryCode,
    owner: a.ownerUserId ? (b.userNames.get(a.ownerUserId) ?? null) : null,
    board: W.board.stage[a.stage],
    status: st ? (st.firstTouchOverdue ? `${W.status.not_contacted}, past target` : W.status[st.status]) : "",
    leadStatus: st ? W.stage[st.stage] : "",
    nextStep: nextStepText(b, ns),
    due: ns?.due ?? null,
    lastActivity: st?.lastTouchOn ?? null,
    activities: st?.outbound ?? 0,
    href: `/accounts/${a.id}/outreach`,
  };
}

export async function outreachReport(opts: { days?: number } = {}) {
  const b = await getOutreachBoard();
  const days = opts.days ?? 30;
  const m = metrics(b.data, b.params, b.today, days, b.states);
  const rank = (r: OutreachReportRow) => (r.status === W.status.reply ? 0 : r.due && r.due <= b.today ? 1 : r.status.startsWith(W.status.not_contacted) ? 2 : 3);
  const rows = b.accounts.map((a) => row(b, a)).sort((p, q) => rank(p) - rank(q) || (p.due ?? "9999").localeCompare(q.due ?? "9999") || p.name.localeCompare(q.name));
  const counts = (key: keyof OutreachReportRow) => rows.reduce<Record<string, number>>((acc, r) => ((acc[String(r[key])] = (acc[String(r[key])] ?? 0) + 1), acc), {});
  return {
    today: b.today,
    total: rows.length,
    byBoardColumn: counts("board"),
    byStatus: counts("status"),
    nextStepCoveragePct: m.coverage.pct,
    onTimeRatePct: m.onTime.pct,
    onTimePeriodDays: days,
    cadenceDays: b.params.cadenceDays,
    firstTouchTargetDays: b.params.slaDays,
    rows,
  };
}

/** One account's outreach: status, next step, people, partner routes and every activity (newest first). */
export async function outreachAccountReport(accountId: string) {
  const got = await getAccountOutreach(accountId);
  if (!got) return null;
  const { board: b, account: a, routes, allTouches } = got;
  return {
    ...row(b, a),
    qualifiedOn: a.qualifiedOn,
    closedReason: a.closedReason,
    meetingOn: a.meetingOn,
    notes: a.notes,
    people: b.data.contacts.filter((c) => c.accountId === a.id).map((c) => ({ personId: c.id, name: c.name, title: c.title, email: c.email, linkedin: c.linkedin, phone: c.phone, href: `/contacts/${c.id}` })),
    routes: routes.map((r) => ({ routeId: r.id, fromAccountId: r.fromAccountId, from: b.accountNames.get(r.fromAccountId) ?? null, type: r.routeType, source: r.source })),
    activities: [...allTouches]
      .sort((p, q) => (`${q.touchedOn}|${q.createdAt}` < `${p.touchedOn}|${p.createdAt}` ? -1 : 1))
      .map((t) => ({
        touchId: t.id,
        date: t.touchedOn,
        account: b.accountNames.get(t.accountId) ?? null,
        alsoCountsFor: t.aboutAccountIds.map((x) => b.accountNames.get(x) ?? x),
        channel: t.channel,
        direction: t.direction,
        outcome: t.outcome,
        contact: t.personId ? (b.contacts.get(t.personId)?.name ?? null) : t.fromName,
        notes: t.notes,
        doneBy: t.doneByName,
        source: t.source,
      })),
  };
}
