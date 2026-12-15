import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, cleanupRun, created, expectData, loose, newAccount, newPerson, runDbTests, serviceClient, signInAs, token, userIdOf, type Db } from "./helpers";

/**
 * S-local-121 (owner decision 32): the outreach tracker.
 * - RLS: anon reads nothing; a member reads; nobody writes a table directly (RPCs only).
 * - Accounts: add (twice is safe, owner set only when empty), close / reopen, remove, add again.
 * - Touches: log, edit (marked edited), void (never deleted); logging on an untracked partner adds it; a removed
 *   account must be added again; "also counts for" is cleaned (no self, no duplicates).
 * - Replies wait until marked done; next steps (one open, moved count, done / clear); routes (one open per pair).
 * - Gmail: a person links their own thread; sync is safe to run twice and never rewrites an edited or voided touch;
 *   unlink voids the thread's touches and the thread is never auto-picked again; the token is never readable.
 * - Merges re-point touches, "also counts for", steps and routes. Every write is audited with its source.
 */
const ZERO = null as unknown as string;

describe.skipIf(!runDbTests)("S-local-121 outreach tracker", { timeout: 180_000 }, () => {
  let member: Db;
  let approver: Db;
  let memberId = "";
  const svc = serviceClient();
  let A = "";
  let B = "";
  let partner = "";
  let person = "";

  const touch = async (fields: Record<string, unknown>, db: Db = member, source = "ui") =>
    expectData(await db.rpc("outreach_save_touch", { p_id: ZERO, p_fields: fields as never, p_source: source }), "save touch");

  beforeAll(async () => {
    [member, approver] = await Promise.all([signInAs("member"), signInAs("approver")]);
    memberId = await userIdOf("member");
    A = await newAccount(member, { name: `ZZ Outreach A ${token()}` });
    B = await newAccount(member, { name: `ZZ Outreach B ${token()}` });
    partner = await newAccount(member, { name: `ZZ Outreach Partner ${token()}`, kind: "si" });
    person = await newPerson(member);
    created.persons.add(person);
  }, 60_000);
  afterAll(async () => {
    await cleanupRun();
  }, 180_000);

  it("anon reads nothing and cannot call the RPCs", async () => {
    const anon = anonClient();
    for (const t of ["outreach_account", "outreach_touch", "outreach_next_step", "outreach_route", "outreach_contact", "gmail_connection", "gmail_thread"]) {
      const { data } = await loose(anon).from(t).select("*").limit(1);
      expect(data ?? []).toEqual([]);
    }
    expect((await anon.rpc("outreach_add_accounts", { p_account_ids: [A], p_source: "ui" })).error).not.toBeNull();
  });

  it("nobody writes a table directly", async () => {
    const r = await loose(member).from("outreach_account").insert({ account_id: A });
    expect(r.error).not.toBeNull();
    const t = await loose(member).from("outreach_touch").insert({ account_id: A, touched_on: "2026-12-01", channel: "email" });
    expect(t.error).not.toBeNull();
  });

  it("adds accounts (twice is safe), sets the owner only when empty, audited", async () => {
    expect((await svc.from("account").update({ owner_user_id: null }).in("id", [A, B])).error).toBeNull();
    const n = expectData(await member.rpc("outreach_add_accounts", { p_account_ids: [A, B], p_qualified_on: "2026-12-10", p_source: "ui" }), "add");
    expect(n).toBe(2);
    expect(expectData(await member.rpc("outreach_add_accounts", { p_account_ids: [A], p_source: "ui" }), "add again")).toBe(0);
    const rows = expectData(await member.from("outreach_account").select("account_id, qualified_on, added_via").in("account_id", [A, B]), "rows");
    expect(rows.map((r) => r.qualified_on)).toEqual(["2026-12-10", "2026-12-10"]);
    const owner = expectData(await member.from("account").select("owner_user_id").eq("id", A).single(), "owner");
    expect(owner.owner_user_id).toBe(memberId);
    const audit = expectData(await svc.from("audit_log").select("field, actor_source").eq("entity_id", A).eq("entity_table", "outreach_account"), "audit");
    expect(audit).toEqual([{ field: "added", actor_source: "ui" }]);
  });

  it("refuses a bad source and a future qualified date", async () => {
    expect((await member.rpc("outreach_add_accounts", { p_account_ids: [A], p_source: "job" })).error?.code).toBe("22023");
    expect((await member.rpc("outreach_add_accounts", { p_account_ids: [A], p_qualified_on: "2099-01-01", p_source: "ui" })).error?.code).toBe("22023");
  });

  it("logs a touch; a reply waits until marked done; edits are marked; voids keep the row", async () => {
    const out = await touch({ account_id: A, person_id: person, touched_on: "2026-12-11", channel: "email", about_account_ids: [A, B, B] });
    const row = expectData(await member.from("outreach_touch").select("about_account_ids, actioned, source, logged_by").eq("id", out).single(), "out");
    expect(row).toEqual({ about_account_ids: [B], actioned: true, source: "ui", logged_by: memberId });

    const reply = await touch({ account_id: A, touched_on: "2026-12-12", channel: "email", direction: "in", outcome: "replied" });
    expect(expectData(await member.from("outreach_touch").select("actioned").eq("id", reply).single(), "reply").actioned).toBe(false);
    expect(expectData(await member.rpc("outreach_mark_handled", { p_account_id: A, p_source: "ui" }), "handled")).toBe(1);

    expect((await member.rpc("outreach_save_touch", { p_id: out, p_fields: { notes: "Asked for a demo" }, p_source: "ui" })).error).toBeNull();
    expect(expectData(await member.from("outreach_touch").select("edited, notes, channel").eq("id", out).single(), "edited")).toEqual({ edited: true, notes: "Asked for a demo", channel: "email" });

    expect((await member.rpc("outreach_void_touch", { p_id: reply, p_reason: "", p_source: "ui" })).error?.code).toBe("22023");
    expect((await member.rpc("outreach_void_touch", { p_id: reply, p_reason: "wrong account", p_source: "ui" })).error).toBeNull();
    expect(expectData(await member.from("outreach_touch").select("status, void_reason").eq("id", reply).single(), "voided")).toEqual({ status: "voided", void_reason: "wrong account" });
    expect((await member.rpc("outreach_save_touch", { p_id: reply, p_fields: { notes: "x" }, p_source: "ui" })).error?.code).toBe("P0001");
  });

  it("refuses bad touches", async () => {
    const bad = async (fields: Record<string, unknown>) => (await member.rpc("outreach_save_touch", { p_id: ZERO, p_fields: fields as never, p_source: "ui" })).error?.code;
    expect(await bad({ account_id: A, touched_on: "2099-01-01", channel: "email" })).toBe("22023");
    expect(await bad({ account_id: A, touched_on: "2026-12-01", channel: "fax" })).toBe("22023");
    expect(await bad({ account_id: A, touched_on: "2026-12-01", channel: "email", outcome: "maybe" })).toBe("22023");
    expect(await bad({ touched_on: "2026-12-01", channel: "email" })).toBe("22023");
  });

  it("an AI agent's write is audited as ai_agent; logging on an untracked partner adds it", async () => {
    const id = await touch({ account_id: partner, about_account_ids: [A], touched_on: "2026-12-12", channel: "call" }, member, "ai_agent");
    const audit = expectData(await svc.from("audit_log").select("actor_source").eq("entity_id", id).single(), "audit");
    expect(audit.actor_source).toBe("ai_agent");
    const p = expectData(await member.from("outreach_account").select("added_via").eq("account_id", partner).single(), "partner tracked");
    expect(p.added_via).toBe("ai_agent");
  });

  it("next steps: one open, a later date counts as moved, done or clear", async () => {
    const s1 = expectData(await member.rpc("outreach_save_next_step", { p_account_id: A, p_action: "Call the chief", p_due_on: "2026-12-20", p_source: "ui" }), "step");
    const s2 = expectData(await member.rpc("outreach_save_next_step", { p_account_id: A, p_action: "Call the chief", p_due_on: "2026-12-22", p_source: "ui" }), "step moved");
    expect(s2).toBe(s1);
    expect(expectData(await member.from("outreach_next_step").select("moved").eq("id", s1).single(), "moved").moved).toBe(1);
    expect((await member.rpc("outreach_finish_next_step", { p_account_id: A, p_mode: "done", p_source: "ui" })).error).toBeNull();
    expect((await member.rpc("outreach_finish_next_step", { p_account_id: A, p_mode: "done", p_source: "ui" })).error?.code).toBe("P0002");
    expect(expectData(await member.from("outreach_next_step").select("done_at").eq("id", s1).single(), "done").done_at).not.toBeNull();
  });

  it("routes: one open per pair, never to itself, ended with a reason", async () => {
    const r1 = expectData(await member.rpc("outreach_save_route", { p_from_account_id: partner, p_to_account_id: A, p_route_type: "integrator", p_source: "ui" }), "route");
    const r2 = expectData(await member.rpc("outreach_save_route", { p_from_account_id: partner, p_to_account_id: A, p_route_type: "reseller", p_source: "ui" }), "route again");
    expect(r2).toBe(r1);
    expect((await member.rpc("outreach_save_route", { p_from_account_id: A, p_to_account_id: A, p_source: "ui" })).error?.code).toBe("22023");
    expect((await member.rpc("outreach_end_route", { p_id: r1, p_reason: "no longer works with them", p_source: "ui" })).error).toBeNull();
  });

  it("close, reopen, remove; a removed account must be added again before logging", async () => {
    expect((await member.rpc("outreach_close_account", { p_account_id: B, p_reason: "other", p_source: "ui" })).error?.code).toBe("22023");
    expect((await member.rpc("outreach_close_account", { p_account_id: B, p_reason: "not_a_fit", p_source: "ui" })).error).toBeNull();
    expect((await member.rpc("outreach_save_next_step", { p_account_id: B, p_action: "x", p_due_on: "2026-12-30", p_source: "ui" })).error?.code).toBe("P0001");
    expect((await member.rpc("outreach_reopen_account", { p_account_id: B, p_source: "ui" })).error).toBeNull();
    expect((await member.rpc("outreach_remove_account", { p_account_id: B, p_reason: "duplicate", p_source: "ui" })).error).toBeNull();
    const err = (await member.rpc("outreach_save_touch", { p_id: ZERO, p_fields: { account_id: B, touched_on: "2026-12-12", channel: "email" } as never, p_source: "ui" })).error;
    expect(err?.code).toBe("P0001");
    expect(expectData(await member.rpc("outreach_add_accounts", { p_account_ids: [B], p_source: "ui" }), "re-add")).toBe(1);
  });

  it("contact details: professional phone only", async () => {
    expect((await member.rpc("outreach_save_contact_details", { p_person_id: person, p_work_phone: "call me maybe", p_notes: "", p_source: "ui" })).error?.code).toBe("22023");
    expect((await member.rpc("outreach_save_contact_details", { p_person_id: person, p_work_phone: "+32 2 555 01 01", p_notes: "Prefers mornings", p_source: "ui" })).error).toBeNull();
    expect(expectData(await member.from("outreach_contact").select("work_phone").eq("person_id", person).single(), "contact").work_phone).toBe("+32 2 555 01 01");
  });

  it("Gmail: link, sync twice, edited rows kept, unlink voids, token never readable", async () => {
    const tid = `zz${token()}`;
    expect((await svc.rpc("gmail_save_connection", { p_user_id: memberId, p_email: "member@flytbase.com", p_refresh_token_enc: "enc:secret" })).error).toBeNull();
    const tokenRead = await loose(member).from("gmail_connection").select("refresh_token_enc").eq("user_id", memberId);
    expect(tokenRead.error).not.toBeNull();
    const own = expectData(await member.from("gmail_connection").select("email").eq("user_id", memberId), "own");
    expect(own).toEqual([{ email: "member@flytbase.com" }]);
    expect((await member.rpc("gmail_save_connection", { p_user_id: memberId, p_email: "x@y.z", p_refresh_token_enc: "x" })).error).not.toBeNull();

    const th = expectData(await member.rpc("gmail_link_thread", { p_gmail_thread_id: tid, p_fields: { account_id: A, subject: "Drone programme" }, p_source: "ui" }), "link");
    const msgs = [
      { gmail_message_id: `${tid}-1`, touched_on: "2026-12-12", direction: "out", snippet: "Hello" },
      { gmail_message_id: `${tid}-2`, touched_on: "2026-12-13", direction: "in", from_email: "Chief@PD.example", snippet: "Interested" },
    ];
    expect(expectData(await svc.rpc("gmail_sync_thread", { p_thread_id: th, p_messages: msgs }), "sync")).toBe(2);
    expect(expectData(await svc.rpc("gmail_sync_thread", { p_thread_id: th, p_messages: msgs }), "sync again")).toBe(0);
    const rows = expectData(await member.from("outreach_touch").select("id, direction, outcome, actioned, from_email, source").eq("gmail_thread_id", tid).order("touched_on"), "synced");
    expect(rows.map((r) => [r.direction, r.outcome, r.actioned, r.source])).toEqual([["out", "no_reply", true, "gmail"], ["in", "replied", false, "gmail"]]);
    expect(rows[1]?.from_email).toBe("chief@pd.example");
    expect((await member.rpc("gmail_sync_thread", { p_thread_id: th, p_messages: msgs })).error).not.toBeNull();

    const unlinked = expectData(await member.rpc("gmail_unlink_thread", { p_id: th, p_source: "ui" }), "unlink");
    expect(unlinked).toBe(2);
    const again = await svc.rpc("gmail_auto_link_thread", { p_user_id: memberId, p_gmail_thread_id: tid, p_account_id: A, p_person_id: ZERO, p_subject: "again" });
    expect(again.data).toBeNull();
    expect((await approver.rpc("gmail_unlink_thread", { p_id: th, p_source: "ui" })).error?.code).toBe("42501");

    expect((await svc.rpc("gmail_disconnect", { p_user_id: memberId })).error).toBeNull();
    const after = expectData(await svc.from("gmail_connection").select("refresh_token_enc, disconnected_at").eq("user_id", memberId).single(), "disconnected");
    expect(after.refresh_token_enc).toBeNull();
    expect(after.disconnected_at).not.toBeNull();
    await svc.from("audit_log").delete().eq("entity_id", memberId).eq("entity_table", "gmail_connection");
    await loose(svc).from("gmail_connection").delete().eq("user_id", memberId);
  });

  it("In outreach on the Leads board = a logged outbound touch", async () => {
    const { data } = await member.from("v_account_last_contact").select("account_id, last_touched_on").in("account_id", [A, B]);
    expect((data ?? []).map((r) => r.account_id).sort()).toEqual([A, B].sort()); // B counts through "also counts for"
  });

  it("a merge re-points touches, also-counts-for, steps and routes", async () => {
    const winner = await newAccount(member, { name: `ZZ Outreach Winner ${token()}` });
    expectData(await member.rpc("outreach_add_accounts", { p_account_ids: [winner], p_source: "ui" }), "add winner");
    expectData(await member.rpc("outreach_save_next_step", { p_account_id: winner, p_action: "Winner step", p_due_on: "2026-12-28", p_source: "ui" }), "winner step");
    expectData(await member.rpc("outreach_save_next_step", { p_account_id: A, p_action: "Loser step", p_due_on: "2026-12-29", p_source: "ui" }), "loser step");
    const onPartner = await touch({ account_id: partner, about_account_ids: [A, winner], touched_on: "2026-12-14", channel: "email" });
    const admin = await signInAs("admin");
    expect((await admin.rpc("merge_account", { p_loser: A, p_winner: winner, p_reason: "ZZ test merge" })).error).toBeNull();

    const moved = expectData(await member.from("outreach_touch").select("id").eq("account_id", A), "left on loser");
    expect(moved).toEqual([]);
    expect(expectData(await member.from("outreach_touch").select("about_account_ids").eq("id", onPartner).single(), "about").about_account_ids).toEqual([winner]);
    const open = expectData(await member.from("outreach_next_step").select("action").eq("account_id", winner).is("done_at", null).is("cleared_at", null), "open steps");
    expect(open).toEqual([{ action: "Winner step" }]);
    const routes = expectData(await member.from("outreach_route").select("to_account_id").eq("from_account_id", partner), "routes");
    expect(routes.every((r) => r.to_account_id === winner)).toBe(true);
  });
});
