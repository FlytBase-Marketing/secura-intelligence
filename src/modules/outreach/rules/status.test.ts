import { describe, expect, it } from "vitest";
import {
  DEFAULT_OUTREACH_PARAMS as P,
  addDays,
  dayDiff,
  derive,
  deriveAccount,
  isReply,
  metrics,
  nextStep,
  type OAccount,
  type OContact,
  type ONextStep,
  type OTouch,
  type OutreachData,
} from "./status";

const T0 = "2026-12-15";
let seq = 0;
const acc = (x: Partial<OAccount> = {}): OAccount => ({ id: "A", type: "public_safety", qualifiedOn: "2026-12-10", closedReason: null, ...x });
const touch = (x: Partial<OTouch>): OTouch => ({
  id: `t${++seq}`,
  accountId: "A",
  personId: null,
  aboutAccountIds: [],
  touchedOn: "2026-12-01",
  channel: "email",
  direction: "out",
  outcome: "no_reply",
  nextFollowup: null,
  actioned: true,
  viaAccountId: null,
  doneByName: null,
  gmailThreadId: null,
  fromName: null,
  createdAt: `2026-12-01T00:00:${String(seq % 60).padStart(2, "0")}Z`,
  ...x,
});
const step = (x: Partial<ONextStep>): ONextStep => ({
  id: "s1",
  accountId: "A",
  action: "Call the chief",
  dueOn: "2026-12-20",
  ownerUserId: null,
  ownerName: null,
  moved: 0,
  doneAt: null,
  clearedAt: null,
  createdAt: "2026-12-12T10:00:00Z",
  ...x,
});
const contact = (x: Partial<OContact>): OContact => ({
  id: "p1",
  accountId: "A",
  name: "Ann",
  title: null,
  email: "ann@police.example",
  linkedin: null,
  phone: null,
  ...x,
});
const data = (x: Partial<OutreachData> = {}): OutreachData => ({
  accounts: [acc()],
  touches: [],
  nextSteps: [],
  routes: [],
  contacts: [],
  ...x,
});
const state = (d: OutreachData, today = T0) => deriveAccount(d.accounts[0] as OAccount, d, P, today);

describe("dates", () => {
  it("addDays and dayDiff", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(dayDiff("2027-01-02", "2026-12-30")).toBe(3);
  });
  it.each([
    [{ direction: "in", outcome: "no_reply" }, true],
    [{ direction: "out", outcome: "replied" }, true],
    [{ direction: "out", outcome: "meeting_booked" }, true],
    [{ direction: "out", outcome: "bounced" }, true],
    [{ direction: "out", outcome: "no_reply" }, false],
    [{ direction: "out", outcome: "not_interested" }, false],
  ] as const)("isReply %o → %s", (t, want) => {
    expect(isReply(t)).toBe(want);
  });
});

describe("status: first touch", () => {
  it("not contacted, inside the 3-day target → none", () => {
    const s = state(data({ accounts: [acc({ qualifiedOn: "2026-12-13" })] }));
    expect([s.status, s.flag, s.stage, s.firstTouchOverdue]).toEqual(["not_contacted", "none", "new", false]);
  });
  it("not contacted, past the 3-day target → overdue", () => {
    const s = state(data({ accounts: [acc({ qualifiedOn: "2026-12-10" })] }));
    expect([s.status, s.flag, s.firstTouchOverdue]).toEqual(["not_contacted", "overdue", true]);
  });
  it("a partner never has a first-touch deadline", () => {
    const s = state(data({ accounts: [acc({ type: "partner", qualifiedOn: "2026-11-01" })] }));
    expect([s.status, s.flag]).toEqual(["not_contacted", "none"]);
  });
  it("a vendor does have one", () => {
    expect(state(data({ accounts: [acc({ type: "vendor", qualifiedOn: "2026-11-01" })] })).flag).toBe("overdue");
  });
  it("a person's own dated step replaces the target (not yet due → not overdue)", () => {
    const s = state(data({ accounts: [acc({ qualifiedOn: "2026-11-01" })], nextSteps: [step({ dueOn: "2026-12-20" })] }));
    expect([s.status, s.flag, s.followUpOn]).toEqual(["not_contacted", "none", "2026-12-20"]);
  });
});

describe("status: cadence 3 / 5 / 7 / 14", () => {
  it.each([
    // [touch dates, today, status, follow-up date]
    [["2026-12-10"], "2026-12-12", "waiting", "2026-12-13"],
    [["2026-12-10"], "2026-12-13", "due", "2026-12-13"],
    [["2026-12-01", "2026-12-04"], "2026-12-08", "waiting", "2026-12-09"],
    [["2026-12-01", "2026-12-04"], "2026-12-09", "due", "2026-12-09"],
    [["2026-12-01", "2026-12-04", "2026-12-09"], "2026-12-15", "waiting", "2026-12-16"],
    [["2026-11-01", "2026-11-04", "2026-11-09", "2026-11-16"], "2026-11-30", "due", "2026-11-30"],
    [["2026-11-01", "2026-11-04", "2026-11-09", "2026-11-16", "2026-11-30"], "2026-12-13", "waiting", "2026-12-14"],
    [["2026-11-01", "2026-11-04", "2026-11-09", "2026-11-16", "2026-11-30"], "2026-12-14", "sequence_finished", "2026-12-14"],
  ] as const)("touches %o on %s → %s (%s)", (days, today, status, nf) => {
    const s = state(data({ touches: days.map((d) => touch({ touchedOn: d })) }), today);
    expect([s.status, s.followUpOn, s.stage]).toEqual([status, nf, "attempted"]);
  });
  it("a touch's own follow-up date wins over the cadence", () => {
    const s = state(data({ touches: [touch({ touchedOn: "2026-12-10", nextFollowup: "2026-12-20" })] }));
    expect([s.status, s.followUpOn]).toEqual(["waiting", "2026-12-20"]);
  });
  it("finished or due flags overdue; waiting is on track", () => {
    expect(state(data({ touches: [touch({ touchedOn: "2026-12-10" })] })).flag).toBe("overdue");
    expect(state(data({ touches: [touch({ touchedOn: "2026-12-14" })] })).flag).toBe("on_track");
  });
});

describe("status: replies reset the clock", () => {
  it("an unhandled reply waits for someone", () => {
    const s = state(data({ touches: [touch({ touchedOn: "2026-12-10" }), touch({ touchedOn: "2026-12-12", direction: "in", outcome: "replied", actioned: false })] }));
    expect([s.status, s.flag, s.stage, s.pendingReplies.length]).toEqual(["reply", "reply", "connected", 1]);
  });
  it("a handled reply with nothing after it: waiting, no sequence, no date", () => {
    const s = state(data({ touches: [touch({ touchedOn: "2026-12-10" }), touch({ touchedOn: "2026-12-12", direction: "in", outcome: "replied", actioned: true })] }));
    expect([s.status, s.sequenceCount, s.followUpOn]).toEqual(["waiting", 0, null]);
  });
  it("an answer after the reply restarts the cadence at the first gap", () => {
    const s = state(
      data({
        touches: [
          touch({ touchedOn: "2026-11-01" }),
          touch({ touchedOn: "2026-11-04" }),
          touch({ touchedOn: "2026-11-05", direction: "in", outcome: "replied", actioned: false }),
          touch({ touchedOn: "2026-12-12" }),
        ],
      }),
    );
    expect([s.status, s.sequenceCount, s.followUpOn]).toEqual(["due", 1, "2026-12-15"]);
  });
  it("a bounce counts as a reply but not as connected", () => {
    const s = state(data({ touches: [touch({ touchedOn: "2026-12-10", outcome: "bounced", actioned: false })] }));
    expect([s.status, s.stage]).toEqual(["reply", "attempted"]);
  });
  it("a booked meeting is the furthest stage", () => {
    const s = state(data({ touches: [touch({ touchedOn: "2026-12-10", direction: "in", outcome: "meeting_booked", actioned: true })] }));
    expect(s.stage).toBe("meeting_booked");
  });
});

describe("status: partners, vendors and team members", () => {
  it("a touch on a vendor that also counts for the account starts the account's clock", () => {
    const d = data({
      accounts: [acc(), acc({ id: "V", type: "vendor" })],
      touches: [touch({ accountId: "V", aboutAccountIds: ["A"], touchedOn: "2026-12-14" })],
    });
    const s = state(d);
    expect([s.status, s.routed, s.direct, s.viaOnly]).toEqual(["waiting", 1, 0, true]);
  });
  it("a partner handling the conversation shows until a later direct touch", () => {
    const d = data({ touches: [touch({ touchedOn: "2026-12-12", viaAccountId: "P" })] });
    expect(state(d).viaAccountId).toBe("P");
    d.touches.push(touch({ touchedOn: "2026-12-13" }));
    expect(state(d).viaAccountId).toBeNull();
  });
});

describe("status: closed and the person's own step", () => {
  it("closed wins over everything", () => {
    const s = state(data({ accounts: [acc({ closedReason: "not_interested" })], touches: [touch({ direction: "in", outcome: "replied", actioned: false })] }));
    expect([s.status, s.flag, s.stage, s.step]).toEqual(["closed", "closed", "closed", null]);
  });
  it("an open step replaces the cadence date", () => {
    const d = data({ touches: [touch({ touchedOn: "2026-12-01" })], nextSteps: [step({ dueOn: "2026-12-20" })] });
    const s = state(d);
    expect([s.status, s.followUpOn]).toEqual(["waiting", "2026-12-20"]);
  });
  it("a done or cleared step no longer counts", () => {
    const d = data({ touches: [touch({ touchedOn: "2026-12-01" })], nextSteps: [step({ dueOn: "2026-12-20", clearedAt: "2026-12-13T00:00:00Z" })] });
    expect(state(d).status).toBe("due");
  });
  it("a reply still comes first", () => {
    const d = data({ touches: [touch({ direction: "in", outcome: "replied", actioned: false })], nextSteps: [step({})] });
    expect(state(d).status).toBe("reply");
  });
});

describe("next step", () => {
  it("an inbound touch with no outbound touch before it still counts as not contacted (as in the tracker)", () => {
    const d = data({ touches: [touch({ direction: "in", outcome: "replied" })] });
    expect(state(d).status).toBe("not_contacted");
  });
  const ns = (d: OutreachData, today = T0) => {
    const a = d.accounts[0] as OAccount;
    return nextStep(a, deriveAccount(a, d, P, today), d, P, today);
  };
  it("closed → none", () => {
    expect(ns(data({ accounts: [acc({ closedReason: "other" })] }))).toBeNull();
  });
  it("partner never contacted → none", () => {
    expect(ns(data({ accounts: [acc({ type: "partner" })] }))).toBeNull();
  });
  it("no contact → find a person, due 3 days after qualified", () => {
    expect(ns(data())).toMatchObject({ kind: "find_person", due: "2026-12-13" });
  });
  it("first touch prefers a contact with email, then LinkedIn", () => {
    const d = data({ contacts: [contact({ id: "p0", email: null, linkedin: null, phone: "+32 1" }), contact({ id: "p2", email: null, linkedin: "https://linkedin.example/x" })] });
    expect(ns(d)).toMatchObject({ kind: "first_touch", personId: "p2", channel: "linkedin" });
  });
  it.each([
    ["replied", "reply"],
    ["meeting_booked", "confirm_meeting"],
    ["bounced", "find_working_email"],
  ] as const)("a waiting %s → %s", (outcome, kind) => {
    const d = data({ contacts: [contact({})], touches: [touch({ personId: "p1", direction: outcome === "bounced" ? "out" : "in", outcome, actioned: false, gmailThreadId: "th1" })] });
    expect(ns(d)).toMatchObject({ kind, personId: "p1" });
  });
  it("the person's own step → manual", () => {
    expect(ns(data({ nextSteps: [step({})] }))).toMatchObject({ kind: "manual", due: "2026-12-20" });
  });
  it("replied and handled, nothing scheduled → agree the next step, no date", () => {
    expect(ns(data({ touches: [touch({ touchedOn: "2026-12-01" }), touch({ touchedOn: "2026-12-02", direction: "in", outcome: "replied" })] }))).toMatchObject({ kind: "agree_next_step", due: null });
  });
  it("meeting booked and handled → set the meeting date", () => {
    expect(ns(data({ touches: [touch({ touchedOn: "2026-12-01" }), touch({ touchedOn: "2026-12-02", direction: "in", outcome: "meeting_booked" })] }))).toMatchObject({ kind: "set_meeting_date" });
  });
  it("five touches without a reply → sequence finished, with a route to try and a recycle date", () => {
    const d = data({
      routes: [{ fromAccountId: "R", toAccountId: "A" }],
      touches: ["2026-11-01", "2026-11-04", "2026-11-09", "2026-11-16", "2026-11-30"].map((x) => touch({ touchedOn: x })),
    });
    expect(ns(d)).toMatchObject({ kind: "sequence_finished", touchNumber: 5, tryThroughAccountId: "R", recycleOn: "2027-03-15" });
  });
  it("a team member did the last touch → check with them", () => {
    expect(ns(data({ touches: [touch({ touchedOn: "2026-12-10", doneByName: "Ravi" })] }))).toMatchObject({ kind: "check_with", checkWithName: "Ravi" });
  });
  it("a partner handles it → check with the partner", () => {
    expect(ns(data({ touches: [touch({ touchedOn: "2026-12-10", viaAccountId: "P" })] }))).toMatchObject({ kind: "check_with", checkWithAccountId: "P" });
  });
  it("reached only through a vendor → contact directly", () => {
    const d = data({ accounts: [acc(), acc({ id: "V", type: "vendor" })], touches: [touch({ accountId: "V", aboutAccountIds: ["A"], touchedOn: "2026-12-10" })] });
    expect(ns(d)).toMatchObject({ kind: "contact_directly" });
  });
  it("two unanswered emails to one person → follow-up #3, switch channel, reach someone else", () => {
    const d = data({
      contacts: [contact({ linkedin: "https://linkedin.example/ann" }), contact({ id: "p2", name: "Bob" })],
      touches: [touch({ touchedOn: "2026-12-01", personId: "p1" }), touch({ touchedOn: "2026-12-04", personId: "p1" })],
    });
    expect(ns(d)).toMatchObject({ kind: "follow_up", touchNumber: 3, personId: "p1", switchChannel: "linkedin", channel: "linkedin", alsoReach: "p2", due: "2026-12-09" });
  });
  it("no other channel or person known → any other channel, add a second person", () => {
    const d = data({ contacts: [contact({})], touches: [touch({ touchedOn: "2026-12-01", personId: "p1" }), touch({ touchedOn: "2026-12-04", personId: "p1" })] });
    expect(ns(d)).toMatchObject({ switchChannel: "other", channel: "email", alsoReach: "new" });
  });
});

describe("metrics: Next step coverage and On-time rate", () => {
  it("coverage counts open accounts whose next step has a date", () => {
    const d = data({
      accounts: [acc(), acc({ id: "B" }), acc({ id: "C", closedReason: "not_a_fit" })],
      touches: [touch({ accountId: "B", touchedOn: "2026-12-01" }), touch({ accountId: "B", touchedOn: "2026-12-02", direction: "in", outcome: "replied" })],
    });
    const m = metrics(d, P, T0, 30);
    expect(m.coverage).toEqual({ covered: 1, total: 2, pct: 50 });
  });
  it("first touch made inside the target is on time; late is not", () => {
    const d = data({
      accounts: [acc({ qualifiedOn: "2026-12-01" }), acc({ id: "B", qualifiedOn: "2026-12-01" })],
      touches: [touch({ touchedOn: "2026-12-03" }), touch({ accountId: "B", touchedOn: "2026-12-06" })],
    });
    const first = metrics(d, P, T0, 30).onTime.items.filter((x) => x.kind === "first");
    expect(first.map((x) => [x.accountId, x.onTime])).toEqual([["A", true], ["B", false]]);
  });
  it("a step due today and not done yet is not counted", () => {
    const d = data({ accounts: [acc({ qualifiedOn: "2026-12-12" })] });
    expect(metrics(d, P, T0, 30).onTime.items).toEqual([]);
  });
  it("a reply answered the next day is on time", () => {
    const d = data({
      accounts: [acc({ qualifiedOn: "2026-11-01" })],
      touches: [touch({ touchedOn: "2026-11-02" }), touch({ touchedOn: "2026-12-05", direction: "in", outcome: "replied" }), touch({ touchedOn: "2026-12-06" })],
    });
    const reply = metrics(d, P, T0, 30).onTime.items.find((x) => x.kind === "reply");
    expect(reply).toMatchObject({ due: "2026-12-06", done: "2026-12-06", onTime: true });
  });
  it("follow-ups after the person's own step was set are replaced by it", () => {
    const d = data({
      accounts: [acc({ qualifiedOn: "2026-11-25" })],
      touches: [touch({ touchedOn: "2026-12-05" })],
      nextSteps: [step({ createdAt: "2026-12-06T09:00:00Z", dueOn: "2026-12-20" })],
    });
    expect(metrics(d, P, T0, 30).onTime.items.filter((x) => x.kind === "follow")).toEqual([]);
  });
  it("no steps fell due → pct null; full coverage of nothing = 100", () => {
    const m = metrics(data({ accounts: [] }), P, T0, 7);
    expect([m.onTime.pct, m.coverage.pct]).toEqual([null, 100]);
  });
  it("derive covers every account", () => {
    expect(Object.keys(derive(data({ accounts: [acc(), acc({ id: "B" })] }), P, T0))).toEqual(["A", "B"]);
  });
});
