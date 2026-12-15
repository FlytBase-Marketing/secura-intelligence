/**
 * Outreach status, next step and on-time measures (owner decision 32, S-local-121).
 *
 * A TypeScript port of the outreach tracker's `status.js` (`derive`, `nextStep`, `metrics`), which was the single
 * source of truth for the tracker's screens and its agent CLI. Pure: no I/O, dates as `YYYY-MM-DD` strings.
 * It returns codes, never sentences; screens turn codes into words from `src/shared/ui/words.ts`.
 *
 * The clock (one per account): every outbound touch on any channel counts, whether made directly, by a partner or
 * vendor touching the account ("also counts for"), or by an account team member. A reply resets it. A next step a
 * person set replaces the automatic follow-up date until it is done or cleared.
 * Timings come from `rule_version 'outreach'` (DEFAULT_OUTREACH_PARAMS mirrors its v1 params).
 */

export type OutreachParams = {
  /** Days from Qualified on to the first touch. */
  slaDays: number;
  /** Days to wait after the 1st, 2nd, 3rd, 4th unanswered touch; after the last one the sequence is finished. */
  cadenceDays: number[];
  /** Days to wait before trying a closed or finished account again. */
  recycleDays: number;
};

export const DEFAULT_OUTREACH_PARAMS: OutreachParams = { slaDays: 3, cadenceDays: [3, 5, 7, 14], recycleDays: 90 };

/** Account type in outreach (worked out in account-type.ts; never stored). Partners have no first-touch deadline. */
export type OutreachAccountType = "public_safety" | "private_security" | "vendor" | "partner";
export type TouchChannel = "email" | "linkedin" | "call" | "meeting" | "event" | "other";
export type TouchDirection = "out" | "in";
export type TouchOutcome = "no_reply" | "replied" | "meeting_booked" | "bounced" | "not_interested";

export type OAccount = {
  id: string;
  type: OutreachAccountType;
  qualifiedOn: string;
  closedReason: string | null;
};

export type OTouch = {
  id: string;
  accountId: string;
  personId: string | null;
  aboutAccountIds: string[];
  touchedOn: string;
  channel: TouchChannel;
  direction: TouchDirection;
  outcome: TouchOutcome;
  nextFollowup: string | null;
  actioned: boolean;
  viaAccountId: string | null;
  doneByName: string | null;
  gmailThreadId: string | null;
  fromName: string | null;
  createdAt: string;
};

export type ONextStep = {
  id: string;
  accountId: string;
  action: string;
  dueOn: string;
  ownerUserId: string | null;
  ownerName: string | null;
  moved: number;
  doneAt: string | null;
  clearedAt: string | null;
  createdAt: string;
};

export type ORoute = { fromAccountId: string; toAccountId: string };

export type OContact = {
  id: string;
  accountId: string;
  name: string;
  title: string | null;
  email: string | null;
  linkedin: string | null;
  phone: string | null;
};

export type OutreachData = {
  accounts: OAccount[];
  /** Logged touches only (voided ones are left out by the reader). */
  touches: OTouch[];
  nextSteps: ONextStep[];
  /** Open routes only. */
  routes: ORoute[];
  contacts: OContact[];
};

/** reply = a reply waits; not_contacted = no outbound touch yet; waiting = next follow-up not due; due = follow-up
 * due; sequence_finished = every cadence step used without a reply; closed. */
export type OutreachStatus = "reply" | "not_contacted" | "waiting" | "due" | "sequence_finished" | "closed";
/** Furthest point reached (HubSpot lead status words): New, Attempted to contact, Connected, Meeting booked. */
export type OutreachStage = "new" | "attempted" | "connected" | "meeting_booked" | "closed";
/** What needs attention: a reply, overdue (due, finished or first touch late), on track, closed, nothing yet. */
export type OutreachFlag = "reply" | "overdue" | "on_track" | "closed" | "none";

export type AccountState = {
  status: OutreachStatus;
  stage: OutreachStage;
  flag: OutreachFlag;
  /** The date the next follow-up (or the person's step) falls due; null when nothing is scheduled. */
  followUpOn: string | null;
  /** Unanswered outbound touches since the last reply. */
  sequenceCount: number;
  sequence: OTouch[];
  pendingReplies: OTouch[];
  lastReply: OTouch | null;
  /** A partner or vendor is handling the conversation (set on a touch, not overtaken by a later direct touch). */
  viaAccountId: string | null;
  daysSinceQualified: number;
  step: ONextStep | null;
  outbound: number;
  direct: number;
  routed: number;
  lastTouchOn: string | null;
  /** Reached only through a partner or vendor so far. */
  viaOnly: boolean;
  /** No first touch yet and past the first-touch target (or past the person's own step date). */
  firstTouchOverdue: boolean;
};

// ---------------------------------------------------------------------------------------------------------------
// Dates and ordering

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Whole days from b to a (a − b). */
export function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 864e5);
}

export function isReply(t: Pick<OTouch, "direction" | "outcome">): boolean {
  return t.direction === "in" || t.outcome === "replied" || t.outcome === "meeting_booked" || t.outcome === "bounced";
}

const ord = (t: OTouch) => `${t.touchedOn}|${t.createdAt}`;
const byOrd = (p: OTouch, q: OTouch) => (ord(p) < ord(q) ? -1 : ord(p) > ord(q) ? 1 : 0);

export function openStep(data: Pick<OutreachData, "nextSteps">, accountId: string): ONextStep | null {
  return data.nextSteps.find((s) => s.accountId === accountId && !s.doneAt && !s.clearedAt) ?? null;
}

/** Touches that count for an account: its own, plus touches on others that name it in "also counts for". */
export function touchesFor(data: Pick<OutreachData, "touches">, accountId: string): { own: OTouch[]; routed: OTouch[]; all: OTouch[] } {
  const own = data.touches.filter((t) => t.accountId === accountId);
  const routed = data.touches.filter((t) => t.accountId !== accountId && t.aboutAccountIds.includes(accountId));
  return { own, routed, all: [...own, ...routed].sort(byOrd) };
}

// ---------------------------------------------------------------------------------------------------------------
// derive

export function deriveAccount(a: OAccount, data: OutreachData, params: OutreachParams, today: string): AccountState {
  const gaps = params.cadenceDays;
  const { own, routed, all } = touchesFor(data, a.id);
  const outs = all.filter((t) => t.direction === "out");
  const replies = all.filter(isReply);
  const lastOut = outs.at(-1);
  const lastReply = replies.at(-1) ?? null;
  const pendingReplies = replies.filter((r) => !r.actioned && !(lastOut && ord(lastOut) > ord(r)));
  const sequence = outs.filter((t) => !lastReply || ord(t) > ord(lastReply));
  const n = sequence.length;
  const lastInSeq = sequence.at(-1);

  const lastVia = [...all].reverse().find((t) => t.viaAccountId && t.viaAccountId !== a.id);
  const viaAccountId =
    lastVia && !own.some((t) => t.direction === "out" && ord(t) > ord(lastVia)) ? lastVia.viaAccountId : null;
  const step = a.closedReason ? null : openStep(data, a.id);

  let status: OutreachStatus;
  let followUpOn: string | null = null;
  if (a.closedReason) status = "closed";
  else if (pendingReplies.length) status = "reply";
  else if (!outs.length) status = "not_contacted";
  else if (!n || !lastInSeq) status = "waiting";
  else {
    const gap = gaps[Math.min(n, gaps.length) - 1] ?? 0;
    followUpOn = lastInSeq.nextFollowup ?? addDays(lastInSeq.touchedOn, gap);
    status = followUpOn <= today ? (n > gaps.length ? "sequence_finished" : "due") : "waiting";
  }
  if (step && status !== "reply" && status !== "closed") {
    followUpOn = step.dueOn;
    if (status !== "not_contacted") status = followUpOn <= today ? "due" : "waiting";
  }

  const daysSinceQualified = dayDiff(today, a.qualifiedOn);
  const realReplies = replies.filter((t) => t.outcome !== "bounced");
  const stage: OutreachStage = a.closedReason
    ? "closed"
    : all.some((t) => t.outcome === "meeting_booked")
      ? "meeting_booked"
      : realReplies.length
        ? "connected"
        : outs.length
          ? "attempted"
          : "new";
  const firstTouchOverdue =
    status === "not_contacted" && a.type !== "partner" && (step ? step.dueOn <= today : daysSinceQualified > params.slaDays);
  const flag: OutreachFlag =
    status === "reply"
      ? "reply"
      : status === "due" || status === "sequence_finished" || firstTouchOverdue
        ? "overdue"
        : status === "waiting"
          ? "on_track"
          : status === "closed"
            ? "closed"
            : "none";

  return {
    status,
    stage,
    flag,
    followUpOn,
    sequenceCount: n,
    sequence,
    pendingReplies,
    lastReply,
    viaAccountId,
    daysSinceQualified,
    step,
    outbound: outs.length,
    direct: own.filter((t) => t.direction === "out").length,
    routed: routed.length,
    lastTouchOn: lastOut ? lastOut.touchedOn : null,
    viaOnly: outs.length > 0 && !own.some((t) => t.direction === "out"),
    firstTouchOverdue,
  };
}

export function derive(data: OutreachData, params: OutreachParams, today: string): Record<string, AccountState> {
  const out: Record<string, AccountState> = {};
  for (const a of data.accounts) out[a.id] = deriveAccount(a, data, params, today);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// nextStep

export type NextStepKind =
  | "find_working_email" // a bounce
  | "confirm_meeting" // they booked a meeting
  | "reply" // a reply waits
  | "manual" // the person's own step
  | "find_person" // not contacted, no contact on the account
  | "first_touch" // not contacted, a contact to reach
  | "set_meeting_date" // replied with a meeting, nothing scheduled
  | "agree_next_step" // replied, nothing scheduled
  | "sequence_finished" // close, recycle later, or try through a partner
  | "check_with" // a partner or a team member did the last touch
  | "contact_directly" // reached only through a partner so far
  | "follow_up";

export type NextStep = {
  kind: NextStepKind;
  /** Due date; null = no date set. */
  due: string | null;
  /** The contact to reach, when there is one. */
  personId: string | null;
  /** Suggested channel; null = any. */
  channel: TouchChannel | null;
  /** The touch the reason refers to (reply, bounce, last unanswered touch). */
  touchId: string | null;
  /** Gmail thread to reply in. */
  threadId: string | null;
  /** The person's own step (kind manual). */
  manual: ONextStep | null;
  /** follow_up: the number of the touch to make (2 = second touch). sequence_finished / follow_up: touches so far. */
  touchNumber: number | null;
  /** follow_up: switch channel after two unanswered touches on the same one ("other" = any other channel). */
  switchChannel: TouchChannel | "other" | null;
  /** follow_up: also reach this contact (single-threaded); "new" = add a second person. */
  alsoReach: string | "new" | null;
  /** check_with: the partner account or the team member's name. */
  checkWithAccountId: string | null;
  checkWithName: string | null;
  /** sequence_finished: a partner or vendor route to try. */
  tryThroughAccountId: string | null;
  /** sequence_finished: the date to recycle to. */
  recycleOn: string | null;
};

const CHANNEL_ORDER: TouchChannel[] = ["call", "linkedin", "email"];

/** The one next step for an account. Rules only; never invents content. Null for closed accounts and for partners
 * never contacted (partners are routes, not targets). */
export function nextStep(a: OAccount, s: AccountState, data: OutreachData, params: OutreachParams, today: string): NextStep | null {
  if (a.closedReason) return null;
  const contacts = data.contacts.filter((c) => c.accountId === a.id);
  const byId = (id: string | null) => (id ? data.contacts.find((c) => c.id === id) : undefined);
  const R = (kind: NextStepKind, due: string | null, x: Partial<NextStep> = {}): NextStep => ({
    kind,
    due,
    personId: null,
    channel: null,
    touchId: null,
    threadId: null,
    manual: null,
    touchNumber: null,
    switchChannel: null,
    alsoReach: null,
    checkWithAccountId: null,
    checkWithName: null,
    tryThroughAccountId: null,
    recycleOn: null,
    ...x,
  });

  if (s.status === "reply") {
    const r = s.pendingReplies.at(-1);
    if (!r) return null;
    const personId = byId(r.personId)?.id ?? null;
    if (r.outcome === "bounced") return R("find_working_email", r.touchedOn, { personId, touchId: r.id });
    return R(r.outcome === "meeting_booked" ? "confirm_meeting" : "reply", r.touchedOn, {
      personId,
      touchId: r.id,
      threadId: r.gmailThreadId,
    });
  }
  if (s.step) return R("manual", s.step.dueOn, { manual: s.step });
  if (s.status === "not_contacted") {
    if (a.type === "partner") return null;
    const due = addDays(a.qualifiedOn, params.slaDays);
    if (!contacts.length) return R("find_person", due);
    const c = contacts.find((x) => x.email) ?? contacts.find((x) => x.linkedin) ?? contacts[0];
    if (!c) return R("find_person", due);
    const channel: TouchChannel | null = c.email ? "email" : c.linkedin ? "linkedin" : c.phone ? "call" : null;
    return R("first_touch", due, { personId: c.id, channel });
  }
  if (s.status === "waiting" && !s.sequenceCount) {
    // They replied; it was answered or marked done; nothing is scheduled.
    const r = s.lastReply;
    return R(r?.outcome === "meeting_booked" ? "set_meeting_date" : "agree_next_step", null, {
      personId: byId(r?.personId ?? null)?.id ?? null,
      touchId: r?.id ?? null,
    });
  }
  const seq = s.sequence;
  const last = seq.at(-1);
  if (!last) return null;
  if (s.status === "sequence_finished") {
    const route = data.routes.find((l) => l.toAccountId === a.id);
    return R("sequence_finished", s.followUpOn, {
      touchId: last.id,
      touchNumber: s.sequenceCount,
      tryThroughAccountId: route?.fromAccountId ?? null,
      recycleOn: addDays(today, params.recycleDays),
    });
  }
  if (last.doneByName || s.viaAccountId) {
    return R("check_with", s.followUpOn, {
      touchId: last.id,
      checkWithName: last.doneByName,
      checkWithAccountId: last.doneByName ? null : s.viaAccountId,
    });
  }
  if (s.viaOnly) return R("contact_directly", s.followUpOn, { touchId: last.id });

  // Follow-up: switch channel after two unanswered touches on the same one; add a second person when single-threaded.
  const touched = new Set(seq.map((t) => t.personId).filter((x): x is string => !!x));
  const main = byId(last.personId) ?? contacts[0];
  let switchChannel: TouchChannel | "other" | null = null;
  if (seq.length >= 2 && seq.slice(-2).every((t) => t.channel === last.channel)) {
    const alt = CHANNEL_ORDER.find(
      (k) => k !== last.channel && (k === "call" ? main?.phone : k === "linkedin" ? main?.linkedin : main?.email),
    );
    switchChannel = alt ?? "other";
  }
  let alsoReach: string | "new" | null = null;
  if (seq.length >= 2 && touched.size <= 1) {
    const other = contacts.find((c) => !touched.has(c.id) && c.id !== main?.id);
    alsoReach = other ? other.id : "new";
  }
  return R("follow_up", s.followUpOn, {
    personId: main?.id ?? null,
    channel: switchChannel && switchChannel !== "other" ? switchChannel : last.channel,
    touchId: last.id,
    touchNumber: s.sequenceCount + 1,
    switchChannel,
    alsoReach,
  });
}

// ---------------------------------------------------------------------------------------------------------------
// metrics: Next step coverage and On-time rate

export type DueItem = {
  accountId: string;
  kind: "first" | "reply" | "follow" | "manual";
  due: string;
  done: string | null;
  onTime: boolean;
};

export type OutreachMetrics = {
  steps: Record<string, NextStep | null>;
  /** Share of open accounts with a next step that has a date. */
  coverage: { covered: number; total: number; pct: number };
  /** Steps that fell due in (today − days, today], done by their date. pct null when none fell due. */
  onTime: { onTime: number; total: number; pct: number | null; items: DueItem[] };
};

export function metrics(
  data: OutreachData,
  params: OutreachParams,
  today: string,
  days: number,
  states?: Record<string, AccountState>,
): OutreachMetrics {
  const st = states ?? derive(data, params, today);
  const gaps = params.cadenceDays;
  const from = addDays(today, -days);
  const steps: Record<string, NextStep | null> = {};
  let total = 0;
  let covered = 0;
  for (const a of data.accounts) {
    const s = st[a.id];
    const ns = s ? nextStep(a, s, data, params, today) : null;
    steps[a.id] = ns;
    if (!ns) continue;
    total++;
    if (ns.due) covered++;
  }

  const items: DueItem[] = [];
  const push = (a: OAccount, kind: DueItem["kind"], due: string, done: string | null | undefined) => {
    if (due <= from || due > today) return;
    if (!done && due === today) return; // still has today
    if (!done && a.closedReason) return;
    items.push({ accountId: a.id, kind, due, done: done ?? null, onTime: !!done && done <= due });
  };

  for (const a of data.accounts) {
    const { all } = touchesFor(data, a.id);
    const outs = all.filter((t) => t.direction === "out");
    const ms = data.nextSteps.filter((x) => x.accountId === a.id);
    const openMs = ms.find((x) => !x.doneAt && !x.clearedAt);
    const msFrom = openMs ? openMs.createdAt.slice(0, 10) : null;
    if (a.type !== "partner" && a.qualifiedOn) push(a, "first", addDays(a.qualifiedOn, params.slaDays), outs[0]?.touchedOn);
    for (const r of all.filter(isReply)) {
      const answer = outs.find((o) => ord(o) > ord(r));
      if (!answer && r.actioned) continue;
      push(a, "reply", addDays(r.touchedOn, 1), answer?.touchedOn);
    }
    let k = 0;
    for (let j = 0; j < all.length; j++) {
      const t = all[j];
      if (!t) continue;
      if (isReply(t)) {
        k = 0;
        continue;
      }
      if (t.direction !== "out") continue;
      k++;
      if (k > gaps.length) continue;
      const due = t.nextFollowup ?? addDays(t.touchedOn, gaps[k - 1] ?? 0);
      const rest = all.slice(j + 1);
      const nextOut = rest.find((y) => y.direction === "out");
      const rep = rest.find(isReply);
      if (rep && (!nextOut || ord(rep) < ord(nextOut))) continue; // they replied: the clock reset
      if (msFrom && due >= msFrom) continue; // replaced by the person's own step
      push(a, "follow", due, nextOut?.touchedOn);
    }
    for (const x of ms) if (!x.clearedAt) push(a, "manual", x.dueOn, x.doneAt ? x.doneAt.slice(0, 10) : null);
  }
  const onTime = items.filter((x) => x.onTime).length;
  return {
    steps,
    coverage: { covered, total, pct: total ? Math.round((covered / total) * 100) : 100 },
    onTime: { onTime, total: items.length, pct: items.length ? Math.round((onTime / items.length) * 100) : null, items },
  };
}
