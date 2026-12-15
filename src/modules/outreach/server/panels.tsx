import "server-only";
import type { ReactNode } from "react";
import {
  Card,
  CardGrid,
  CellSub,
  ClearFiltersButton,
  DataTable,
  DotWord,
  EmptyState,
  FieldGrid,
  FilterBar,
  formatDay,
  LinkButton,
  listParams,
  Muted,
  Num,
  PageHeader,
  Pager,
  Small,
  Stack,
  StatCard,
  TextLink,
  type Column,
} from "@/shared/kit";
import { Icon } from "@/shared/shell/icons";
import { countryName } from "@/shared/shell/scope";
import { OUTREACH_WORDS as W } from "@/shared/ui/words-outreach";
import { addDays, dayDiff, isReply, type AccountState, type NextStep, type OContact } from "../rules/status";
import type { OutreachAccountType, OutreachStatus } from "../rules/status";
import {
  ActionRow,
  AddRouteButton,
  AddToOutreachButton,
  CloseOutreachButton,
  EndRouteButton,
  FinishStepButtons,
  LogActivityButton,
  MarkRepliesDoneButton,
  NextStepButton,
  RemoveFromOutreachButton,
  ReopenOutreachButton,
  VoidActivityButton,
} from "../ui/outreach-actions";
import { OutreachBoard as BoardView, type BoardCard } from "../ui/board";
import { OutreachMap, type MapAccount } from "../ui/map";
import { AddPersonButton, NewAccountButton } from "../ui/add-records";
import { AccountThreadsCard } from "./gmail-panels";
import { ACCOUNT_KINDS, AGENCY_TYPE_LABELS, AGENCY_TYPES, KIND_LABELS, PRIVATE_SECURITY_TYPES } from "@/modules/accounts";
import { getAccountOutreach, getOutreachBoard, isInOutreach, listRouteCandidates, todayIn, type OutreachBoard, type TouchView, type TrackedAccount } from "./queries";

type SP = Record<string, string | string[] | undefined>;
type Option = { value: string; label: string };

// --- small helpers ---------------------------------------------------------------------------------------------

/** "today", "yesterday", "3 days ago", "in 2 days". */
function rel(day: string | null, today: string): string {
  if (!day) return "";
  const n = dayDiff(today, day);
  if (n === 0) return "today";
  if (n === 1) return "yesterday";
  if (n === -1) return "tomorrow";
  return n > 0 ? `${n} days ago` : `in ${-n} days`;
}

function DateCell({ day, today, late }: { day: string | null; today: string; late?: boolean }) {
  if (!day) return <Muted>{W.next.noDate}</Muted>;
  return (
    <Stack gap={1}>
      <span>{formatDay(day)}</span>
      <CellSub>{late ? `${rel(day, today)}, overdue` : rel(day, today)}</CellSub>
    </Stack>
  );
}

function contactName(b: OutreachBoard, personId: string | null, fallback?: string | null): string {
  return (personId ? b.contacts.get(personId)?.name : null) ?? fallback ?? W.next.them;
}

/** The next step as one sentence, from the rule's codes. */
export function nextStepText(b: OutreachBoard, ns: NextStep | null): string | null {
  if (!ns) return null;
  const n = W.next;
  const who = contactName(b, ns.personId, ns.touchId ? b.touches.find((t) => t.id === ns.touchId)?.fromName : null);
  switch (ns.kind) {
    case "find_working_email":
      return n.find_working_email(who);
    case "confirm_meeting":
      return n.confirm_meeting(who);
    case "reply":
      return n.reply(who);
    case "manual":
      return n.manual(ns.manual?.action ?? "");
    case "find_person":
      return n.find_person();
    case "first_touch":
      return n.first_touch(who, ns.channel ? W.channel[ns.channel] : null);
    case "set_meeting_date":
      return n.set_meeting_date(who);
    case "agree_next_step":
      return n.agree_next_step(who);
    case "sequence_finished":
      return n.sequence_finished(formatDay(ns.recycleOn ?? b.today), ns.tryThroughAccountId ? (b.accountNames.get(ns.tryThroughAccountId) ?? null) : null);
    case "check_with":
      return n.check_with(ns.checkWithName ?? (ns.checkWithAccountId ? (b.accountNames.get(ns.checkWithAccountId) ?? n.them) : n.them));
    case "contact_directly":
      return n.contact_directly();
    case "follow_up": {
      const extra: string[] = [];
      if (ns.switchChannel === "other") {
        const last = ns.touchId ? b.touches.find((t) => t.id === ns.touchId) : null;
        extra.push(n.otherChannel(last ? W.channel[last.channel] : W.channel.email));
      } else if (ns.switchChannel) extra.push(n.switchTo(W.channel[ns.switchChannel]));
      if (ns.alsoReach === "new") extra.push(n.addPerson);
      else if (ns.alsoReach) extra.push(n.alsoReach(contactName(b, ns.alsoReach)));
      return n.follow_up(ns.touchNumber ?? 1, ns.personId ? contactName(b, ns.personId) : null, extra);
    }
  }
}

function StatusCell({ s }: { s: AccountState }) {
  return <DotWord value={W.flagDot[s.flag]}>{s.firstTouchOverdue ? `${W.status.not_contacted}, past target` : W.status[s.status]}</DotWord>;
}

function contactOptions(b: OutreachBoard, accountId: string): Option[] {
  return b.data.contacts.filter((c) => c.accountId === accountId).map((c) => ({ value: c.id, label: c.title ? `${c.name}, ${c.title}` : c.name }));
}

/** Partners that may now handle the conversation: this account's routes, then every tracked partner or vendor. */
function partnerOptions(b: OutreachBoard, accountId: string): Option[] {
  const ids = new Set<string>();
  for (const r of b.data.routes) if (r.toAccountId === accountId) ids.add(r.fromAccountId);
  for (const a of b.accounts) if (a.id !== accountId && (a.type === "partner" || a.type === "vendor")) ids.add(a.id);
  return [...ids].map((id) => ({ value: id, label: b.accountNames.get(id) ?? id })).sort((p, q) => p.label.localeCompare(q.label));
}

function ownerOptions(b: OutreachBoard): Option[] {
  return b.owners;
}

function AccountCell({ a, b }: { a: TrackedAccount; b: OutreachBoard }) {
  const sub = [W.type[a.type], a.countryCode ? countryName(a.countryCode) : null].filter(Boolean).join(", ");
  const s = b.states[a.id];
  return (
    <Stack gap={1}>
      <TextLink href={`/accounts/${a.id}/outreach`}>{a.name}</TextLink>
      <CellSub>{s?.viaAccountId ? `${sub}. ${W.tab.viaPartner(b.accountNames.get(s.viaAccountId) ?? "")}` : sub}</CellSub>
    </Stack>
  );
}

/** Attention order: reply, overdue (due, finished, late first touch), then by next due date. */
function attention(b: OutreachBoard) {
  const rank = (s: AccountState | undefined) => (!s ? 9 : s.flag === "reply" ? 0 : s.flag === "overdue" ? 1 : s.status === "not_contacted" ? 2 : s.status === "closed" ? 4 : 3);
  return (p: TrackedAccount, q: TrackedAccount) => {
    const sp = b.states[p.id];
    const sq = b.states[q.id];
    const d = rank(sp) - rank(sq);
    if (d) return d;
    const dp = b.steps[p.id]?.due ?? "9999";
    const dq = b.steps[q.id]?.due ?? "9999";
    return dp < dq ? -1 : dp > dq ? 1 : p.name.localeCompare(q.name);
  };
}

/** Every ISO country (Intl names), for the New account form. */
function allCountries(): Option[] {
  const names = new Intl.DisplayNames(["en-GB"], { type: "region" });
  const out: Option[] = [];
  for (let a = 65; a <= 90; a++)
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      const label = names.of(code);
      if (label && label !== code && !/^[A-Z]{2}$/.test(label)) out.push({ value: code, label });
    }
  return out.sort((p, q) => p.label.localeCompare(q.label));
}

function NewAccount({ b }: { b: OutreachBoard }) {
  const security = new Set<string>(PRIVATE_SECURITY_TYPES);
  return (
    <NewAccountButton
      today={b.today}
      owners={b.owners}
      countries={allCountries()}
      kinds={ACCOUNT_KINDS.map((k) => ({ value: k, label: k === "enterprise" ? "Private security company" : KIND_LABELS[k] }))}
      types={AGENCY_TYPES.filter((t) => !security.has(t)).map((t) => ({ value: t, label: AGENCY_TYPE_LABELS[t] }))}
      companyTypes={PRIVATE_SECURITY_TYPES.map((t) => ({ value: t, label: AGENCY_TYPE_LABELS[t] }))}
    />
  );
}

// --- Tasks -----------------------------------------------------------------------------------------------------

/** `/outreach` (Tasks): replies, follow-ups due, not contacted yet, reached only through a partner. */
export async function OutreachTasksPanel() {
  const b = await getOutreachBoard();
  const header = <PageHeader title={W.tasks.title} description={W.tasks.description} />;
  if (!b.accounts.length)
    return (
      <Stack gap={4}>
        {header}
        <EmptyState title={W.tasks.empty.none}>{W.tasks.empty.noneBody}</EmptyState>
      </Stack>
    );
  const open = b.accounts.filter((a) => !a.closedReason);
  const st = (a: TrackedAccount) => b.states[a.id] as AccountState;
  const by = (...statuses: OutreachStatus[]) => open.filter((a) => statuses.includes(st(a).status));
  const replies = by("reply");
  const due = by("due", "sequence_finished").sort((p, q) => ((st(p).followUpOn ?? "") < (st(q).followUpOn ?? "") ? -1 : 1));
  const notContacted = by("not_contacted")
    .filter((a) => a.type !== "partner")
    .sort((p, q) => (p.qualifiedOn < q.qualifiedOn ? -1 : 1));
  const late = notContacted.filter((a) => st(a).firstTouchOverdue);
  const shown = new Set([...replies, ...due].map((a) => a.id));
  const viaOnly = open.filter((a) => st(a).viaOnly && !shown.has(a.id));
  const week = b.touches.filter((t) => dayDiff(b.today, t.touchedOn) < 7 && dayDiff(b.today, t.touchedOn) >= 0);
  const weekOut = week.filter((t) => t.direction === "out").length;
  const weekReplies = week.filter((t) => isReply(t) && t.outcome !== "bounced").length;
  const logButton = (a: TrackedAccount, label: string) => {
    const ns = b.steps[a.id];
    return <LogActivityButton accountId={a.id} today={b.today} contacts={contactOptions(b, a.id)} partners={partnerOptions(b, a.id)} label={label} defaultPersonId={ns?.personId ?? null} defaultChannel={ns?.channel ?? null} />;
  };

  const account: Column<TrackedAccount> = { key: "account", header: W.columns.account, frozen: true, cell: (a) => <AccountCell a={a} b={b} /> };
  const nextCol: Column<TrackedAccount> = { key: "next", header: W.columns.nextStep, cell: (a) => nextStepText(b, b.steps[a.id] ?? null) ?? <Muted>—</Muted> };

  return (
    <Stack gap={4}>
      {header}
      <CardGrid cols={4}>
        <StatCard label={W.tasks.stats.replies} value={replies.length} href="#replies" icon={<Icon name="outreach" size={16} />} />
        <StatCard
          label={W.tasks.stats.due}
          value={due.length}
          href="#due"
          note={due[0] ? W.tasks.stats.oldestDue(rel(st(due[0]).followUpOn, b.today)) : undefined}
        />
        <StatCard
          label={W.tasks.stats.notContacted}
          value={notContacted.length}
          href="#not-contacted"
          note={late.length ? W.tasks.stats.pastTarget(late.length, b.params.slaDays) : W.tasks.stats.withinTarget}
        />
        <StatCard label={W.tasks.stats.last7} value={weekOut} note={W.tasks.stats.last7Sub(weekReplies)} />
      </CardGrid>

      <div id="replies">
        <DataTable
          title={W.tasks.sections.replies}
          caption={W.tasks.sections.replies}
          rows={replies}
          rowKey={(a) => a.id}
          empty={<EmptyState title={W.tasks.empty.replies} />}
          columns={[
            account,
            {
              key: "reply",
              header: W.columns.reply,
              cell: (a) => {
                const r = st(a).pendingReplies.at(-1);
                if (!r) return null;
                return (
                  <Stack gap={1}>
                    <span>{`${W.outcome[r.outcome]}, ${W.channel[r.channel]}`}</span>
                    {(r as TouchView).notes ? <CellSub>{(r as TouchView).notes}</CellSub> : null}
                  </Stack>
                );
              },
            },
            { key: "received", header: W.columns.received, cell: (a) => <DateCell day={st(a).pendingReplies.at(-1)?.touchedOn ?? null} today={b.today} /> },
            nextCol,
            { key: "act", header: "", cell: (a) => <MarkRepliesDoneButton accountId={a.id} /> },
          ]}
        />
      </div>

      <div id="due">
        <DataTable
          title={W.tasks.sections.due}
          caption={W.tasks.sections.due}
          rows={due}
          rowKey={(a) => a.id}
          empty={<EmptyState title={W.tasks.empty.due} />}
          foot={<Small>{W.tasks.sections.dueNote(b.params.cadenceDays)}</Small>}
          columns={[
            account,
            { key: "due", header: W.columns.due, cell: (a) => <DateCell day={st(a).followUpOn} today={b.today} late={(st(a).followUpOn ?? "9999") < b.today} /> },
            { key: "n", header: W.columns.activities, align: "right", cell: (a) => <Num>{st(a).sequenceCount}</Num> },
            { key: "last", header: W.columns.lastActivity, cell: (a) => <DateCell day={st(a).lastTouchOn} today={b.today} /> },
            nextCol,
            {
              key: "act",
              header: "",
              cell: (a) => (st(a).status === "sequence_finished" ? <CloseOutreachButton accountId={a.id} variant="secondary" /> : logButton(a, W.actions.logFollowUp)),
            },
          ]}
        />
      </div>

      <div id="not-contacted">
        <DataTable
          title={W.tasks.sections.notContacted}
          caption={W.tasks.sections.notContacted}
          rows={notContacted}
          rowKey={(a) => a.id}
          empty={<EmptyState title={W.tasks.empty.notContacted} />}
          foot={<Small>{W.tasks.sections.notContactedNote}</Small>}
          columns={[
            account,
            {
              key: "q",
              header: W.columns.qualified,
              cell: (a) => (
                <Stack gap={1}>
                  <span>{formatDay(a.qualifiedOn)}</span>
                  <CellSub>{st(a).firstTouchOverdue ? `${rel(a.qualifiedOn, b.today)}, past target` : rel(a.qualifiedOn, b.today)}</CellSub>
                </Stack>
              ),
            },
            nextCol,
            { key: "act", header: "", cell: (a) => logButton(a, W.actions.logFirstTouch) },
          ]}
        />
      </div>

      {viaOnly.length ? (
        <DataTable
          title={W.tasks.sections.viaOnly}
          caption={W.tasks.sections.viaOnly}
          rows={viaOnly}
          rowKey={(a) => a.id}
          foot={<Small>{W.tasks.sections.viaOnlyNote}</Small>}
          columns={[
            account,
            { key: "status", header: W.columns.status, cell: (a) => <StatusCell s={st(a)} /> },
            { key: "routed", header: W.columns.viaPartner, align: "right", cell: (a) => <Num>{st(a).routed}</Num> },
            { key: "act", header: "", cell: (a) => logButton(a, W.actions.contactDirectly) },
          ]}
        />
      ) : null}
    </Stack>
  );
}

// --- Accounts in outreach --------------------------------------------------------------------------------------

const STATUS_FILTER: OutreachStatus[] = ["reply", "due", "sequence_finished", "not_contacted", "waiting", "closed"];
const TYPES: OutreachAccountType[] = ["public_safety", "private_security", "vendor", "partner"];

/** `/outreach/accounts`: every account in outreach, filters in the URL, 50 a page. */
export async function OutreachAccountsPanel({ searchParams }: { searchParams: SP }) {
  const b = await getOutreachBoard();
  const lp = listParams("/outreach/accounts", searchParams);
  const q = lp.get("q").trim().toLowerCase();
  const status = lp.get("status");
  const owner = lp.get("owner");
  const type = lp.get("type");
  const filtered = Boolean(q || status || owner || type);
  const rows = b.accounts
    .filter((a) => (!q || a.name.toLowerCase().includes(q)) && (!status || b.states[a.id]?.status === status) && (!owner || a.ownerUserId === owner) && (!type || a.type === type))
    .sort(attention(b));
  const page = rows.slice(lp.offset, lp.offset + lp.pageSize);
  const cols: Column<TrackedAccount>[] = [
    { key: "account", header: W.columns.account, frozen: true, cell: (a) => <AccountCell a={a} b={b} /> },
    { key: "owner", header: W.columns.owner, cell: (a) => (a.ownerUserId ? (b.userNames.get(a.ownerUserId) ?? <Muted>—</Muted>) : <Muted>{W.tab.noOwner}</Muted>) },
    { key: "status", header: W.columns.status, help: W.howToRead.status, cell: (a) => { const s = b.states[a.id]; return s ? <StatusCell s={s} /> : null; } },
    { key: "stage", header: W.columns.leadStatus, help: W.howToRead.leadStatus, cell: (a) => { const s = b.states[a.id]; return s ? W.stage[s.stage] : null; } },
    {
      key: "n",
      header: W.columns.activities,
      align: "right",
      help: W.howToRead.activities,
      cell: (a) => {
        const s = b.states[a.id];
        if (!s) return null;
        return (
          <Stack gap={1}>
            <Num>{s.outbound}</Num>
            {s.routed ? <CellSub>{`+${s.routed} through a partner`}</CellSub> : null}
          </Stack>
        );
      },
    },
    { key: "last", header: W.columns.lastActivity, cell: (a) => <DateCell day={b.states[a.id]?.lastTouchOn ?? null} today={b.today} /> },
    {
      key: "next",
      header: W.columns.nextStep,
      help: W.howToRead.nextStep,
      cell: (a) => {
        const ns = b.steps[a.id] ?? null;
        const text = nextStepText(b, ns);
        if (!text) return <Muted>—</Muted>;
        return (
          <Stack gap={1}>
            <span>{text}</span>
            <CellSub>{ns?.due ? `${formatDay(ns.due)}, ${rel(ns.due, b.today)}` : W.next.noDate}</CellSub>
          </Stack>
        );
      },
    },
  ];
  return (
    <Stack gap={4}>
      <PageHeader title={W.accounts.title} description={W.accounts.description} actions={<NewAccount b={b} />} />
      <FilterBar
        selects={[
          { name: "status", label: W.filters.status, options: STATUS_FILTER.map((s) => ({ value: s, label: W.status[s] })) },
          { name: "owner", label: W.filters.owner, options: ownerOptions(b) },
          { name: "type", label: W.filters.type, options: TYPES.map((t) => ({ value: t, label: W.type[t] })) },
        ]}
        search={{ label: W.filters.search, placeholder: W.filters.searchPlaceholder }}
      />
      <DataTable
        caption={W.accounts.title}
        rows={page}
        rowKey={(a) => a.id}
        columns={cols}
        empty={filtered ? <EmptyState title={W.accounts.empty} action={<ClearFiltersButton />} /> : <EmptyState title={W.accounts.emptyAll}>{W.tasks.empty.noneBody}</EmptyState>}
        foot={<Pager page={lp.page} pageSize={lp.pageSize} total={rows.length} hrefFor={(p) => lp.href({ page: p })} sortNote={W.accounts.sortNote} />}
        howToRead={[
          { term: W.columns.status, text: W.howToRead.status },
          { term: W.columns.leadStatus, text: W.howToRead.leadStatus },
          { term: W.columns.activities, text: W.howToRead.activities },
          { term: W.columns.nextStep, text: W.howToRead.nextStep },
        ]}
      />
    </Stack>
  );
}

// --- Board -------------------------------------------------------------------------------------------------------

/** `/outreach` (Outreach board, S-local-123): one card per account in its column; filters in the URL. */
export async function OutreachBoardPanel({ searchParams }: { searchParams: SP }) {
  const b = await getOutreachBoard();
  const lp = listParams("/outreach", searchParams);
  const q = lp.get("q").trim().toLowerCase();
  const owner = lp.get("owner");
  const type = lp.get("type");
  const header = <PageHeader title={W.board.title} description={W.board.description} actions={<NewAccount b={b} />} />;
  if (!b.accounts.length)
    return (
      <Stack gap={4}>
        {header}
        <EmptyState title={W.board.none}>{W.board.noneBody}</EmptyState>
      </Stack>
    );
  const rows = b.accounts.filter((a) => (!q || a.name.toLowerCase().includes(q)) && (!owner || a.ownerUserId === owner) && (!type || a.type === type)).sort(attention(b));
  const cards: BoardCard[] = rows.map((a) => {
    const st = b.states[a.id];
    const mine = b.touches
      .filter((t) => t.accountId === a.id || t.aboutAccountIds.includes(a.id))
      .sort((p, q2) => (`${q2.touchedOn}|${q2.createdAt}` < `${p.touchedOn}|${p.createdAt}` ? -1 : 1));
    const last = mine[0];
    const aboutId = last ? (last.accountId !== a.id ? last.accountId : last.aboutAccountIds[0]) : undefined;
    const flag =
      st && !a.closedReason && (st.status === "reply" || st.status === "due" || st.status === "sequence_finished" || st.firstTouchOverdue)
        ? { word: st.firstTouchOverdue ? `${W.status.not_contacted}, past target` : W.status[st.status], dot: W.flagDot[st.flag] }
        : null;
    return {
      accountId: a.id,
      name: a.name,
      sub: [W.type[a.type], a.countryCode ? countryName(a.countryCode) : null].filter(Boolean).join(", "),
      stage: a.stage,
      daysInColumn: Math.max(0, dayDiff(b.today, a.stageSetAt.slice(0, 10))),
      activities: st?.outbound ?? 0,
      lastLine: last ? W.board.last(W.channel[last.channel], `${W.direction[last.direction].toLowerCase()} ${formatDay(last.touchedOn)}`) : null,
      about: aboutId ? (b.accountNames.get(aboutId) ?? null) : null,
      note: last?.notes ?? null,
      meetingOn: a.stage === "meeting" ? a.meetingOn : null,
      reason: a.stage === "dead" ? ((W.closeReason as Record<string, string>)[a.closedReason ?? ""] ?? a.stageReason) : a.stageReason && a.stageReason !== "reopened" ? a.stageReason : null,
      flag,
    };
  });
  return (
    <Stack gap={4}>
      {header}
      <FilterBar
        selects={[
          { name: "owner", label: W.filters.owner, options: ownerOptions(b) },
          { name: "type", label: W.filters.type, options: TYPES.map((t) => ({ value: t, label: W.type[t] })) },
        ]}
        search={{ label: W.filters.search, placeholder: W.filters.searchPlaceholder }}
      />
      <BoardView cards={cards} />
    </Stack>
  );
}

// --- Account record ----------------------------------------------------------------------------------------------

/** The account header's outreach button: Add to outreach, or In outreach (opens the Outreach tab). */
export async function AccountOutreachHeaderAction({ accountId }: { accountId: string }) {
  if (await isInOutreach(accountId)) return <LinkButton href={`/accounts/${accountId}/outreach`}>{W.actions.inOutreach}</LinkButton>;
  return <AddToOutreachButton accountIds={[accountId]} today={todayIn("Asia/Kolkata")} />;
}

function activityLine(t: TouchView, accountId: string, b: OutreachBoard): string {
  const parts: string[] = [];
  if (t.accountId !== accountId) parts.push(W.tab.through(b.accountNames.get(t.accountId) ?? ""));
  if (t.doneByName) parts.push(W.tab.doneBy(t.doneByName));
  const also = t.aboutAccountIds.filter((x) => x !== accountId).map((x) => b.accountNames.get(x) ?? "");
  if (t.accountId === accountId && also.length) parts.push(W.tab.alsoFor(also.join(", ")));
  if (t.viaAccountId) parts.push(W.tab.viaPartner(b.accountNames.get(t.viaAccountId) ?? ""));
  return parts.join(", ");
}

/** `/accounts/[id]/outreach`: status, next step, people, partners and every activity of one account. */
export async function AccountOutreachTab({ accountId }: { accountId: string }) {
  const got = await getAccountOutreach(accountId);
  if (!got)
    return (
      <EmptyState title={W.tab.notTracked} action={<AddToOutreachButton accountIds={[accountId]} today={todayIn("Asia/Kolkata")} variant="primary" />}>
        {W.tab.notTrackedBody}
      </EmptyState>
    );
  const { board: b, account: a, routes, allTouches } = got;
  const s = b.states[a.id] as AccountState;
  const ns = b.steps[a.id] ?? null;
  const candidates = await listRouteCandidates();
  const people: OContact[] = b.data.contacts.filter((c) => c.accountId === a.id);
  const lastBy = new Map<string, string>();
  for (const t of allTouches) if (t.personId && t.direction === "out" && (lastBy.get(t.personId) ?? "") < t.touchedOn) lastBy.set(t.personId, t.touchedOn);
  const touches = [...allTouches].sort((p, q) => (`${q.touchedOn}|${q.createdAt}` < `${p.touchedOn}|${p.createdAt}` ? -1 : 1));
  const owner = a.ownerUserId ? (b.userNames.get(a.ownerUserId) ?? null) : null;
  const stepText = nextStepText(b, ns);
  const statusWord: ReactNode = a.closedReason ? (
    <DotWord value={W.flagDot.closed}>{W.tab.closed((W.closeReason as Record<string, string>)[a.closedReason] ?? a.closedReason, formatDay(a.closedAt))}</DotWord>
  ) : (
    <StatusCell s={s} />
  );

  return (
    <Stack gap={5}>
      <Card
        title={W.tab.label}
        icon={<Icon name="outreach" size={16} />}
        action={
          <ActionRow>
            {a.closedReason ? (
              <ReopenOutreachButton accountId={a.id} />
            ) : (
              <>
                <LogActivityButton accountId={a.id} today={b.today} contacts={contactOptions(b, a.id)} partners={partnerOptions(b, a.id)} defaultPersonId={ns?.personId ?? null} defaultChannel={ns?.channel ?? null} variant="primary" />
                {s.status === "reply" ? <MarkRepliesDoneButton accountId={a.id} /> : null}
                <NextStepButton accountId={a.id} today={b.today} owners={ownerOptions(b)} current={s.step ? { action: s.step.action, dueOn: s.step.dueOn, ownerUserId: s.step.ownerUserId } : null} />
                <CloseOutreachButton accountId={a.id} />
              </>
            )}
            <RemoveFromOutreachButton accountId={a.id} />
          </ActionRow>
        }
      >
        <FieldGrid
          fields={[
            { label: W.kf.status, value: statusWord, note: [W.tab.qualifiedOn(formatDay(a.qualifiedOn)), owner ? W.tab.owner(owner) : W.tab.noOwner].join(", ") },
            { label: W.kf.leadStatus, value: W.stage[s.stage] },
            {
              label: W.kf.nextStep,
              value: stepText ?? <Muted>—</Muted>,
              note: ns ? [ns.due ? `${formatDay(ns.due)}, ${rel(ns.due, b.today)}` : W.next.noDate, s.step ? `${W.next.yourStep}${s.step.moved ? `, ${W.next.moved(s.step.moved)}` : ""}` : null].filter(Boolean).join(", ") : undefined,
            },
            { label: W.kf.lastActivity, value: s.lastTouchOn ? formatDay(s.lastTouchOn) : <Muted>{W.tab.notContacted}</Muted>, note: s.lastTouchOn ? rel(s.lastTouchOn, b.today) : undefined },
          ]}
        />
        {s.step ? <FinishStepButtons accountId={a.id} /> : null}
      </Card>

      <DataTable
        title={W.tab.people}
        caption={W.tab.people}
        action={<AddPersonButton accountId={a.id} />}
        rows={people}
        rowKey={(c) => c.id}
        empty={<EmptyState title={W.tab.peopleEmpty} action={<LinkButton href={`/accounts/${a.id}/contacts`}>Contacts</LinkButton>} />}
        columns={[
          {
            key: "name",
            header: W.columns.contact,
            frozen: true,
            cell: (c) => (
              <Stack gap={1}>
                <TextLink href={`/contacts/${c.id}`}>{c.name}</TextLink>
                {c.title ? <CellSub>{c.title}</CellSub> : null}
              </Stack>
            ),
          },
          { key: "email", header: "Email", cell: (c) => c.email ?? <Muted>Not found yet</Muted> },
          { key: "phone", header: "Work phone", cell: (c) => c.phone ?? <Muted>—</Muted> },
          { key: "last", header: W.tab.lastContacted, cell: (c) => { const d = lastBy.get(c.id) ?? null; return d ? <DateCell day={d} today={b.today} /> : <Muted>{W.tab.notContacted}</Muted>; } },
        ]}
      />

      <DataTable
        title={W.tab.partners}
        caption={W.tab.partners}
        action={<AddRouteButton accountId={a.id} candidates={candidates} />}
        rows={routes}
        rowKey={(r) => r.id}
        empty={<EmptyState title={W.tab.partnersEmpty} />}
        columns={[
          { key: "from", header: "Account", frozen: true, cell: (r) => <TextLink href={`/accounts/${r.fromAccountId}/outreach`}>{b.accountNames.get(r.fromAccountId) ?? "Account"}</TextLink> },
          { key: "type", header: "Type", cell: (r) => (W.routeType as Record<string, string>)[r.routeType] ?? r.routeType },
          { key: "source", header: "Source", cell: (r) => r.source ?? <Muted>—</Muted> },
          { key: "end", header: "", cell: (r) => <EndRouteButton routeId={r.id} accountId={a.id} /> },
        ]}
      />

      <AccountThreadsCard b={b} accountId={a.id} />

      <DataTable
        title={W.tab.activity}
        caption={W.tab.activity}
        rows={touches}
        rowKey={(t) => t.id}
        empty={<EmptyState title={W.tab.activityEmpty} />}
        foot={<Small>{W.tab.activityNote}</Small>}
        columns={[
          { key: "date", header: W.columns.date, frozen: true, cell: (t) => <DateCell day={t.touchedOn} today={b.today} /> },
          {
            key: "channel",
            header: W.columns.channel,
            cell: (t) => (
              <Stack gap={1}>
                <span>{`${W.channel[t.channel]}${t.eventName ? `: ${t.eventName}` : ""}`}</span>
                <CellSub>{`${W.direction[t.direction]}, ${W.outcome[t.outcome]}`}</CellSub>
              </Stack>
            ),
          },
          { key: "contact", header: W.columns.contact, cell: (t) => (t.personId ? contactName(b, t.personId) : t.fromName ?? <Muted>—</Muted>) },
          {
            key: "notes",
            header: W.columns.notes,
            cell: (t) => {
              const line = activityLine(t, a.id, b);
              return (
                <Stack gap={1}>
                  {t.notes ? <span>{t.notes}</span> : <Muted>—</Muted>}
                  {line ? <CellSub>{line}</CellSub> : null}
                </Stack>
              );
            },
          },
          { key: "by", header: W.columns.by, cell: (t) => (t.loggedBy ? (b.userNames.get(t.loggedBy) ?? "") : t.source === "gmail" ? "Gmail" : <Muted>—</Muted>) },
          { key: "void", header: "", cell: (t) => (t.accountId === a.id ? <VoidActivityButton touchId={t.id} accountId={a.id} /> : null) },
        ]}
      />
      {s.status === "not_contacted" && !s.firstTouchOverdue ? <Small>{`First touch due by ${formatDay(addDays(a.qualifiedOn, b.params.slaDays))}.`}</Small> : null}
    </Stack>
  );
}

// --- Map ---------------------------------------------------------------------------------------------------------

/** `/outreach/map`: open accounts by country (the tracker's Map). */
export async function OutreachMapPanel() {
  const b = await getOutreachBoard();
  const accounts: MapAccount[] = b.accounts
    .filter((a) => !a.closedReason)
    .map((a) => {
      const st = b.states[a.id] as AccountState;
      const ns = b.steps[a.id] ?? null;
      return {
        id: a.id,
        name: a.name,
        countryCode: a.countryCode,
        type: a.type,
        flag: st.flag === "closed" ? "none" : st.flag,
        stage: st.stage === "closed" ? "new" : st.stage,
        statusWord: st.firstTouchOverdue ? `${W.status.not_contacted}, past target` : W.status[st.status],
        nextStep: nextStepText(b, ns),
        due: ns?.due ?? null,
      };
    });
  return (
    <Stack gap={4}>
      <PageHeader title={W.map.title} description={W.map.description} />
      {accounts.length ? <OutreachMap accounts={accounts} /> : <EmptyState title={W.board.none}>{W.board.noneBody}</EmptyState>}
    </Stack>
  );
}
