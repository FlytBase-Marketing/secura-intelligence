import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EU_EEA_COUNTRIES } from "@/modules/outreach";
import { anonClient, expectData, loose, runDbTests, serviceClient, signInAs, token, type Db } from "./helpers";

/**
 * S-local-37 (saved views) and what S-local-120 kept of S-local-39 (owner
 * decision 32): private views stay private, shared ones are seen, only the
 * owner or an admin deletes; only an admin records the GDPR sign-off;
 * is_eu_eea() agrees with the TS list; anon reads nothing.
 */

const mine = { views: new Set<string>(), signoffs: new Set<string>() };

async function cleanup() {
  if (!runDbTests) return;
  const svc = loose(serviceClient());
  const ids = [...mine.views, ...mine.signoffs];
  if (ids.length) await svc.from("audit_log").delete().in("entity_id", ids);
  if (mine.signoffs.size) await svc.from("compliance_signoff").delete().in("id", [...mine.signoffs]);
  if (mine.views.size) await svc.from("saved_view").delete().in("id", [...mine.views]);
}

describe.skipIf(!runDbTests)("S-local-37 saved views, GDPR sign-off", { timeout: 90_000 }, () => {
  let member: Db;
  let approver: Db;
  let admin: Db;

  beforeAll(async () => {
    [member, approver, admin] = await Promise.all([signInAs("member"), signInAs("approver"), signInAs("admin")]);
  }, 30_000);
  afterAll(cleanup, 120_000);

  it("anon reads nothing and cannot call the RPCs", async () => {
    const anon = anonClient();
    for (const t of ["saved_view", "compliance_signoff"]) {
      const { data } = await loose(anon).from(t).select("*").limit(1);
      expect(data ?? []).toEqual([]);
    }
    expect((await anon.rpc("save_view", { p_page: "accounts", p_name: "x", p_filters: {}, p_shared: false })).error).not.toBeNull();
  });

  it("a private view is the owner's; a shared view is everyone's; only the owner or an admin deletes", async () => {
    const priv = expectData(await member.rpc("save_view", { p_page: "accounts", p_name: `ZZ private ${token()}`, p_filters: { country: "NO", page: "3" }, p_shared: false }), "save_view");
    const shared = expectData(await member.rpc("save_view", { p_page: "accounts", p_name: `ZZ shared ${token()}`, p_filters: { stage: "deployed" }, p_shared: true }), "save_view");
    mine.views.add(priv).add(shared);
    const seen = (await approver.from("saved_view").select("id").in("id", [priv, shared])).data?.map((r) => r.id) ?? [];
    expect(seen).toEqual([shared]);
    const own = (await member.from("saved_view").select("filters").eq("id", priv).single()).data;
    expect(own?.filters).toEqual({ country: "NO" }); // page is never saved
    expect((await approver.rpc("delete_view", { p_id: shared })).error?.code).toBe("42501");
    expect((await admin.rpc("delete_view", { p_id: shared })).error).toBeNull();
    expect((await member.rpc("delete_view", { p_id: priv })).error).toBeNull();
    expect((await member.from("saved_view").select("archived_at").eq("id", priv).single()).data?.archived_at).not.toBeNull();
  });

  it("only an admin records the GDPR sign-off", async () => {
    const args = { p_region: "eu_eea", p_signed_by: "ZZ test counsel", p_signed_on: "2026-11-10", p_document: "ZZ test document" };
    expect((await member.rpc("record_compliance_signoff", args)).error?.code).toBe("42501");
    expect((await approver.rpc("record_compliance_signoff", args)).error?.code).toBe("42501");
    const id = expectData(await admin.rpc("record_compliance_signoff", args), "record_compliance_signoff");
    mine.signoffs.add(id);
    await loose(serviceClient()).from("compliance_signoff").delete().eq("id", id);
  });

  it("is_eu_eea() agrees with the TS list (parity)", async () => {
    for (const cc of [...EU_EEA_COUNTRIES, "GB", "CH", "US", "no"]) {
      const { data } = await member.rpc("is_eu_eea", { p_country: cc });
      expect(data, cc).toBe(["GB", "CH", "US"].includes(cc) ? false : true);
    }
  });
});
