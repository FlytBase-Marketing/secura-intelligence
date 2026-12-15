import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanupRun, expectData, newAccount, runDbTests, signInAs, token, type Db } from "./helpers";

/**
 * S-local-123: the Outreach board column on each tracked account.
 * New → Target list; the first outbound activity → Outreach sent (also for "also counts for"); forward moves are free;
 * back or out of Dead needs a reason; Meeting set needs a date; Close → Dead; Reopen → Outreach sent; every move audited.
 */
const ZERO = null as unknown as string;

describe.skipIf(!runDbTests)("S-local-123 Outreach board stage", { timeout: 120_000 }, () => {
  let member: Db;
  let A = "";
  let B = "";
  let vendor = "";
  const stageOf = async (id: string) => expectData(await member.from("outreach_account").select("stage, stage_reason, meeting_on, closed_reason").eq("account_id", id).single(), "stage");

  beforeAll(async () => {
    member = await signInAs("member");
    A = await newAccount(member, { name: `ZZ Board A ${token()}` });
    B = await newAccount(member, { name: `ZZ Board B ${token()}` });
    vendor = await newAccount(member, { name: `ZZ Board Vendor ${token()}`, kind: "vendor" });
    expectData(await member.rpc("outreach_add_accounts", { p_account_ids: [A, B], p_source: "ui" }), "add");
  }, 60_000);
  afterAll(async () => {
    await cleanupRun();
  }, 120_000);

  it("a new account starts on Target list; an inbound activity does not move it", async () => {
    expect((await stageOf(A)).stage).toBe("target");
    expectData(await member.rpc("outreach_save_touch", { p_id: ZERO, p_fields: { account_id: A, touched_on: "2026-12-10", channel: "email", direction: "in", outcome: "replied" }, p_source: "ui" }), "inbound");
    expect((await stageOf(A)).stage).toBe("target");
  });

  it("the first outbound activity moves Target list → Outreach sent, also for an 'also counts for' account", async () => {
    expectData(await member.rpc("outreach_save_touch", { p_id: ZERO, p_fields: { account_id: vendor, about_account_ids: [B], touched_on: "2026-12-11", channel: "email" }, p_source: "ui" }), "vendor touch");
    expect((await stageOf(B)).stage).toBe("sent");
    expect((await stageOf(vendor)).stage).toBe("sent");
  });

  it("forward moves are free; Meeting set needs a date; back needs a reason", async () => {
    expect((await member.rpc("outreach_set_stage", { p_account_id: A, p_stage: "replied", p_source: "ui" })).error).toBeNull();
    expect((await member.rpc("outreach_set_stage", { p_account_id: A, p_stage: "meeting", p_source: "ui" })).error?.code).toBe("22023");
    expect((await member.rpc("outreach_set_stage", { p_account_id: A, p_stage: "meeting", p_meeting_on: "2026-12-20", p_source: "ui" })).error).toBeNull();
    expect(await stageOf(A)).toMatchObject({ stage: "meeting", meeting_on: "2026-12-20" });
    expect((await member.rpc("outreach_set_stage", { p_account_id: A, p_stage: "sent", p_source: "ui" })).error?.code).toBe("22023");
    expect((await member.rpc("outreach_set_stage", { p_account_id: A, p_stage: "sent", p_reason: "Meeting cancelled", p_source: "ui" })).error).toBeNull();
    expect(await stageOf(A)).toMatchObject({ stage: "sent", stage_reason: "Meeting cancelled" });
    expect((await member.rpc("outreach_set_stage", { p_account_id: A, p_stage: "dead", p_source: "ui" })).error?.code).toBe("22023");
  });

  it("Close → Dead; out of Dead needs a reason and reopens; Reopen → the column before Close", async () => {
    expect((await member.rpc("outreach_close_account", { p_account_id: A, p_reason: "not_interested", p_source: "ui" })).error).toBeNull();
    expect(await stageOf(A)).toMatchObject({ stage: "dead", closed_reason: "not_interested" });
    expect((await member.rpc("outreach_set_stage", { p_account_id: A, p_stage: "replied", p_source: "ui" })).error?.code).toBe("22023");
    expect((await member.rpc("outreach_set_stage", { p_account_id: A, p_stage: "replied", p_reason: "They wrote back", p_source: "ui" })).error).toBeNull();
    expect(await stageOf(A)).toMatchObject({ stage: "replied", closed_reason: null });
    expect((await member.rpc("outreach_close_account", { p_account_id: A, p_reason: "no_response", p_source: "ui" })).error).toBeNull();
    expect((await member.rpc("outreach_reopen_account", { p_account_id: A, p_source: "ui" })).error).toBeNull();
    expect(await stageOf(A)).toMatchObject({ stage: "replied", closed_reason: null });
  });

  it("every move is audited", async () => {
    const svc = (await import("./helpers")).serviceClient();
    const { data } = await svc.from("audit_log").select("field").eq("entity_id", A).eq("field", "stage");
    expect((data ?? []).length).toBeGreaterThanOrEqual(5);
  });
});
