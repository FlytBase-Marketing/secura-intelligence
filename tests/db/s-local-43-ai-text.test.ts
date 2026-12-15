import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, cleanupRun, loose, newAccount, newPerson, runDbTests, serviceClient, signInAs, type Db } from "./helpers";

/**
 * S-local-43 (V7-10 AI text fields): the cache tables are read-only to the
 * app and invisible to anon; only the service role or an approver/admin
 * (`ai.write`) writes AI text. (The personal fields of campaign contacts were
 * removed with the campaigns, S-local-120.)
 */

const mine = { accounts: new Set<string>(), persons: new Set<string>() };

async function cleanup() {
  if (!runDbTests) return;
  const svc = loose(serviceClient());
  if (mine.accounts.size) {
    await svc.from("account_brief").delete().in("account_id", [...mine.accounts]);
    await svc.from("audit_log").delete().eq("entity_table", "account_brief").in("entity_id", [...mine.accounts]);
  }
  if (mine.persons.size) {
    await svc.from("contact_summary").delete().in("person_id", [...mine.persons]);
    await svc.from("person_email").delete().in("person_id", [...mine.persons]);
  }
  await cleanupRun();
}

describe.skipIf(!runDbTests)("S-local-43 AI text fields", { timeout: 90_000 }, () => {
  let member: Db;
  let approver: Db;

  beforeAll(async () => {
    [member, approver] = await Promise.all([signInAs("member"), signInAs("approver")]);
  }, 30_000);
  afterAll(cleanup, 120_000);

  it("anon reads no cache table and cannot write", async () => {
    const anon = anonClient();
    for (const t of ["account_brief", "contact_summary", "country_summary", "event_why_go", "signal_summary"]) {
      const { data } = await loose(anon).from(t).select("*").limit(1);
      expect(data ?? []).toEqual([]);
    }
    const r = await anon.rpc("save_ai_text", { p_kind: "country_summary", p_key: "ZZ", p_fields: {}, p_cited: [], p_input_hash: "x", p_ai_run_id: null as unknown as string });
    expect(r.error).not.toBeNull();
  });

  it("only an approver (ai.write) or a job writes AI text; it is readable by every signed-in person", async () => {
    const account = await newAccount(approver);
    mine.accounts.add(account);
    const denied = await member.rpc("save_ai_text", { p_kind: "account_brief", p_key: account, p_fields: { summary: "x" }, p_cited: [], p_input_hash: "h1", p_ai_run_id: null as unknown as string });
    expect(denied.error?.code).toBe("42501");
    const ok = await approver.rpc("save_ai_text", { p_kind: "account_brief", p_key: account, p_fields: { summary: "Runs docks." }, p_cited: [], p_input_hash: "h1", p_ai_run_id: null as unknown as string });
    expect(ok.error).toBeNull();
    const again = await approver.rpc("save_ai_text", { p_kind: "account_brief", p_key: account, p_fields: { summary: "Runs two docks." }, p_cited: [], p_input_hash: "h2", p_ai_run_id: null as unknown as string });
    expect(again.error).toBeNull();
    const row = (await member.from("account_brief").select("fields, input_hash").eq("account_id", account).single()).data;
    expect(row).toEqual({ fields: { summary: "Runs two docks." }, input_hash: "h2" });
    // Direct writes are refused (RLS + revoked grants).
    expect((await loose(approver).from("account_brief").update({ input_hash: "x" }).eq("account_id", account).select()).data ?? []).toEqual([]);
    expect((await approver.rpc("save_ai_text", { p_kind: "nonsense", p_key: account, p_fields: {}, p_cited: [], p_input_hash: "h", p_ai_run_id: null as unknown as string })).error?.code).toBe("22023");
  });

  it("an empty contact summary is stored as null text (nothing to show)", async () => {
    const person = await newPerson(approver);
    mine.persons.add(person);
    expect((await approver.rpc("save_ai_text", { p_kind: "contact_summary", p_key: person, p_fields: { text: null }, p_cited: [], p_input_hash: "e", p_ai_run_id: null as unknown as string })).error).toBeNull();
    expect((await member.from("contact_summary").select("text").eq("person_id", person).single()).data?.text).toBeNull();
  });
});
