import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, expectData, loose, runDbTests, serviceClient, signInAs, token, type Db } from "./helpers";

/** S-local-128: posting slots. Members add (all or nothing), change and remove them, audited; no direct writes; nothing for anon. */
const pillars: string[] = [];

describe.skipIf(!runDbTests)("S-local-128 Social Calendar: posting slots", { timeout: 90_000 }, () => {
  let member: Db;
  const svc = serviceClient();
  let a = "";
  let b = "";
  const mine = async () => expectData(await loose(svc).from("social_slot").select("id, slot_date, pillar_id, removed_at").in("pillar_id", pillars).order("slot_date"), "slots") as Array<{ id: string; slot_date: string; pillar_id: string; removed_at: string | null }>;

  beforeAll(async () => {
    member = await signInAs("member");
    a = expectData(await loose(member).rpc("create_social_pillar", { p_name: `Test pillar ${token()}`, p_color: "teal" }), "pillar");
    b = expectData(await loose(member).rpc("create_social_pillar", { p_name: `Test pillar ${token()}`, p_color: "blue" }), "pillar");
    pillars.push(a, b);
  }, 60_000);

  afterAll(async () => {
    const s = loose(svc);
    const slots = (await mine()).map((r) => r.id);
    await s.from("audit_log").delete().in("entity_id", [...slots, ...pillars]);
    if (slots.length) await s.from("social_slot").delete().in("id", slots);
    await s.from("social_pillar").delete().in("id", pillars);
  }, 60_000);

  it("anon reads and adds nothing", async () => {
    expect((await loose(anonClient()).rpc("create_social_slots", { p_slots: [{ date: "2030-01-07", pillar_id: a }] })).error).not.toBeNull();
    const read = await loose(anonClient()).from("social_slot").select("id").limit(1);
    expect(read.error !== null || read.data.length === 0).toBe(true);
  });

  it("a member adds several, audited; one bad row adds none", async () => {
    expect(expectData(await loose(member).rpc("create_social_slots", { p_slots: [{ date: "2030-01-07", pillar_id: a }, { date: "2030-01-08", pillar_id: b }] }), "added")).toBe(2);
    const rows = await mine();
    expect(rows).toHaveLength(2);
    expect(expectData(await loose(svc).from("audit_log").select("id").in("entity_id", rows.map((r) => r.id)), "audit")).toHaveLength(2);
    const bad = await loose(member).rpc("create_social_slots", { p_slots: [{ date: "2030-01-09", pillar_id: a }, { date: "2030-01-09", pillar_id: crypto.randomUUID() }] });
    expect(bad.error?.code).toBe("P0002");
    expect(await mine()).toHaveLength(2);
  });

  it("refuses none, more than 60, and no date", async () => {
    for (const p_slots of [[], Array.from({ length: 61 }, () => ({ date: "2030-01-07", pillar_id: a })), [{ pillar_id: a }]]) {
      expect((await loose(member).rpc("create_social_slots", { p_slots })).error?.code).toBe("22023");
    }
  });

  it("no direct writes", async () => {
    expect((await loose(member).from("social_slot").insert({ slot_date: "2030-01-07", pillar_id: a })).error).not.toBeNull();
  });

  it("moves and re-pillars, then removes but keeps the row", async () => {
    const id = (await mine())[0]?.id as string;
    expect((await loose(member).rpc("update_social_slot", { p_id: id, p_slot_date: "2030-01-10", p_pillar_id: b })).error).toBeNull();
    expect((await mine()).find((r) => r.id === id)).toMatchObject({ slot_date: "2030-01-10", pillar_id: b });
    expect((await loose(member).rpc("remove_social_slot", { p_id: id })).error).toBeNull();
    expect((await mine()).find((r) => r.id === id)?.removed_at).not.toBeNull();
    expect((await loose(member).rpc("update_social_slot", { p_id: id, p_slot_date: "2030-01-11", p_pillar_id: b })).error?.code).toBe("P0002");
    expect((await loose(member).rpc("remove_social_slot", { p_id: id })).error?.code).toBe("P0002");
  });
});
