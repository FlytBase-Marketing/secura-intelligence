import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, cleanupRun, expectData, loose, runDbTests, serviceClient, signInAs, token, type Db } from "./helpers";

/** S-local-116: set_series_removed deletes an event series from the Events screens (kept, audited, can be undone); anon cannot call it. */
const mine = new Set<string>();

describe.skipIf(!runDbTests)("S-local-116 delete an event series", { timeout: 90_000 }, () => {
  let member: Db;
  const svc = serviceClient();
  let series = "";

  beforeAll(async () => {
    member = await signInAs("member");
    series = expectData(await member.rpc("create_event_series", { p_name: `Irrelevant Show ${token()}`, p_usual_month: 5 }), "series");
    mine.add(series);
  }, 60_000);

  afterAll(async () => {
    const s = loose(svc);
    if (mine.size) {
      await s.from("audit_log").delete().in("entity_id", [...mine]);
      await s.from("event_series").delete().in("id", [...mine]);
    }
    await cleanupRun();
  }, 60_000);

  it("anon cannot delete", async () => {
    expect((await loose(anonClient()).rpc("set_series_removed", { p_series_id: series, p_removed: true })).error).not.toBeNull();
  });

  it("deletes and undoes, keeping the row, and is audited", async () => {
    expect((await loose(member).rpc("set_series_removed", { p_series_id: series, p_removed: true })).error).toBeNull();
    let row = expectData(await loose(svc).from("event_series").select("removed_at, removed_by").eq("id", series).single(), "row");
    expect(row.removed_at).not.toBeNull();
    expect(row.removed_by).not.toBeNull();

    expect((await loose(member).rpc("set_series_removed", { p_series_id: series, p_removed: false })).error).toBeNull();
    row = expectData(await loose(svc).from("event_series").select("removed_at, removed_by").eq("id", series).single(), "row");
    expect(row.removed_at).toBeNull();
    expect(row.removed_by).toBeNull();

    const audit = expectData(await loose(svc).from("audit_log").select("field").eq("entity_id", series).eq("field", "removed"), "audit");
    expect(audit.length).toBe(2);
  });

  it("an unknown event is refused", async () => {
    expect((await loose(member).rpc("set_series_removed", { p_series_id: "00000000-0000-0000-0000-000000000000", p_removed: true })).error).not.toBeNull();
  });
});
