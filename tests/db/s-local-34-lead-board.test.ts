import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { boardColumn, leadCandidate, leadState, NOT_LISTED_MISSING, type LeadMissingPart } from "@/modules/leads";
import { addEvidence, addItem, anonClient, cleanupRun, created, expectData, loose, newAccount, newClaim, newPerson, readClaim, runDbTests, serviceClient, signInAs, token, type Db, setScore } from "./helpers";

/**
 * S-local-34 (V7-4): v_lead_board puts each account in one Leads board column,
 * in parity with leads/rules/board-column.ts. Seeded on the test country ZZ:
 * candidate, one step away, two parts missing (off the board), MQL (Ready to
 * contact), MQL with a logged outbound touch (In outreach, S-local-121), disqualified (Not
 * now) and an open FlytForce deal (Handed to sales). Cleaned up after.
 */

describe.skipIf(!runDbTests)("S-local-34 Leads board", { timeout: 180_000 }, () => {
  let member: Db;
  let approver: Db;
  const svc = serviceClient();

  beforeAll(async () => {
    [member, approver] = await Promise.all([signInAs("member"), signInAs("approver")]);
  }, 30_000);

  afterAll(async () => {
    if (created.accounts.size) {
      const { data } = await loose(svc).from("lead").select("id").in("account_id", [...created.accounts]);
      const ids = ((data ?? []) as { id: string }[]).map((l) => l.id);
      if (ids.length) await svc.from("audit_log").delete().in("entity_id", ids);
    }
    await cleanupRun();
  }, 180_000);

  async function agency(tier1 = true) {
    const id = await newAccount(member);
    expect((await member.rpc("set_dfr_profile", { p_account_id: id, p_agency_type: "police_local" })).error).toBeNull();
    if (tier1) await setScore(member, id);
    return id;
  }
  async function dock(account: string) {
    const claim = await newClaim(member, { p_claim_type: "dock_deployment", p_subject_account_id: account, p_value: { vendor: "DJI", model: "Dock 3", count: 1 } });
    // S-local-64: a lead's dock needs a proof page dated in the last 24 months.
    const page = await addItem(member, `sl34/dock/${token()}`, "primary", undefined, new Date().toISOString().slice(0, 10));
    await addEvidence(member, claim, page.item_id, "supports", "The agency operates one DJI Dock 3.");
    expect((await readClaim(member, claim)).confidence).toBe("verified");
    return claim;
  }
  async function champion(account: string) {
    const personId = await newPerson(member);
    const job = expectData(await member.rpc("add_employment", { p_person_id: personId, p_account_id: account, p_title: "Captain" }), "add_employment");
    expect((await member.rpc("verify_employment", { p_employment_id: job, p_reason: "checked on the agency website" })).error).toBeNull();
    expect((await member.rpc("add_person_email", { p_person_id: personId, p_email: `${token()}@agency.invalid`, p_status: "valid" })).error).toBeNull();
    const role = await newClaim(member, { p_claim_type: "person_role", p_subject_account_id: account, p_subject_person_id: personId, p_value: { roleTitle: "Drone program lead", proofType: "quoted" } });
    const page = await addItem(member, `sl34/role/${token()}`, "primary");
    await addEvidence(member, role, page.item_id, "supports", "Captain X leads our drone program.");
    const championId = expectData(await member.rpc("create_champion", { p_person_id: personId, p_agency_account_id: account, p_evidence_claim_id: role }), "create_champion");
    expect((await member.rpc("set_contact_status", { p_champion_id: championId, p_status: "champion" })).error).toBeNull();
    return { championId, personId };
  }
  async function full() {
    const a = await agency();
    const d = await dock(a);
    const c = await champion(a);
    return { a, d, ...c };
  }

  it("anon reads nothing from v_lead_board", async () => {
    const { data, error } = await loose(anonClient()).from("v_lead_board").select("*").limit(1);
    expect(error !== null || (data ?? []).length === 0).toBe(true);
  });

  it("each seeded account lands in the expected column, and the view agrees with boardColumn / leadState / leadCandidate", async () => {
    const candidate = await full();
    const oneStep = await agency();
    await dock(oneStep);
    const twoMissing = await agency();
    await champion(twoMissing).then(async ({ championId }) => {
      // A Drone advocate is not approachable: dock and champion both missing.
      expect((await member.rpc("set_contact_status", { p_champion_id: championId, p_status: "drone_advocate" })).error).toBeNull();
    });
    const mql = await full();
    expectData(await approver.rpc("qualify_lead", { p_account_id: mql.a, p_champion_id: mql.championId, p_dock_claim_id: mql.d }), "qualify mql");
    const outreach = await full();
    expectData(await approver.rpc("qualify_lead", { p_account_id: outreach.a, p_champion_id: outreach.championId, p_dock_claim_id: outreach.d }), "qualify outreach");
    // In outreach = a logged outbound touch (S-local-121). A voided one, or an inbound one, does not count.
    expectData(await member.rpc("outreach_save_touch", { p_id: null as unknown as string, p_fields: { account_id: outreach.a, person_id: outreach.personId, touched_on: "2026-12-01", channel: "email" }, p_source: "ui" }), "touch");
    const voided = expectData(await member.rpc("outreach_save_touch", { p_id: null as unknown as string, p_fields: { account_id: mql.a, touched_on: "2026-12-01", channel: "call" }, p_source: "ui" }), "voided touch");
    expect((await member.rpc("outreach_void_touch", { p_id: voided, p_reason: "test", p_source: "ui" })).error).toBeNull();
    expectData(await member.rpc("outreach_save_touch", { p_id: null as unknown as string, p_fields: { account_id: mql.a, touched_on: "2026-12-02", channel: "email", direction: "in", outcome: "replied" }, p_source: "ui" }), "inbound touch");
    const notNow = await full();
    const lead = expectData(await approver.rpc("qualify_lead", { p_account_id: notNow.a, p_champion_id: notNow.championId, p_dock_claim_id: notNow.d }), "qualify notNow");
    expect((await approver.rpc("disqualify_lead", { p_lead_id: lead, p_reason: "wrong_unit", p_note: "test" })).error).toBeNull();
    const sales = await agency();
    await dock(sales);
    // S-local-77: one step away is any tier with exactly one part missing.
    const tier3 = await agency(false);
    await setScore(member, tier3, 20, 20);
    await dock(tier3);
    await champion(tier3);
    const tier3DockOnly = await agency(false);
    await setScore(member, tier3DockOnly, 20, 20);
    await dock(tier3DockOnly);
    const unscored = await agency(false);
    await dock(unscored);
    await champion(unscored);
    const nothing = await agency(false);
    expect((await svc.from("crm_link").insert({ crm_system: "flytforce", kind: "customer", crm_id: `zz-${token()}`, crm_name: "ZZ deal", crm_status: "open_deal", account_id: sales }).select("id").single()).error).toBeNull();

    const expected: Record<string, { state: string | null; column: string | null; missing: LeadMissingPart[] }> = {
      [candidate.a]: { state: "candidate", column: "researching", missing: [] },
      [oneStep]: { state: "one_step_away", column: "researching", missing: ["approachable_champion"] },
      [twoMissing]: { state: null, column: null, missing: ["confirmed_dji_dock", "approachable_champion"] },
      [mql.a]: { state: "mql", column: "ready_to_contact", missing: [] },
      [outreach.a]: { state: "mql", column: "in_outreach", missing: [] },
      [notNow.a]: { state: "disqualified", column: "not_now", missing: [] },
      [sales]: { state: "one_step_away", column: "handed_to_sales", missing: ["approachable_champion"] },
      [tier3]: { state: "one_step_away", column: "researching", missing: ["tier"] },
      [tier3DockOnly]: { state: null, column: null, missing: ["approachable_champion", "tier"] },
      [unscored]: { state: "one_step_away", column: "researching", missing: ["tier"] },
      [nothing]: { state: null, column: null, missing: ["confirmed_dji_dock", "approachable_champion", "tier"] },
    };
    const ids = Object.keys(expected);
    const rows = expectData(
      await member.from("v_lead_board").select("account_id, tier, missing, lead_status, in_campaign, deal_crm_system, lead_state, board_column").in("account_id", ids),
      "v_lead_board",
    );
    const byId = new Map(rows.map((r) => [r.account_id, r]));
    // v_lead_standing: the same parts for every account with any part; an account with none is not listed.
    const standing = expectData(await member.from("v_lead_standing").select("account_id, missing, lead_state").in("account_id", ids), "v_lead_standing");
    const standingBy = new Map(standing.map((r) => [r.account_id, r]));
    for (const id of ids) {
      const want = expected[id];
      if (!want) continue;
      const st = standingBy.get(id);
      if (id === nothing) {
        expect(st, "an account with no 9.12 part is not in v_lead_standing").toBeUndefined();
        expect([...NOT_LISTED_MISSING]).toEqual(want.missing);
        continue;
      }
      expect(st?.missing, `standing of ${id}`).toEqual(want.missing);
      expect(st?.lead_state ?? null).toBe(want.state);
      if (want.state !== "mql" && want.state !== "disqualified") expect(leadState({ leadStatus: null, tier: null, missing: want.missing })).toBe(want.state);
    }
    const now = new Date();
    for (const id of ids) {
      const want = expected[id];
      if (!want) throw new Error("unreachable");
      const row = byId.get(id);
      if (want.column === null) {
        expect(row, `account ${id} is off the board`).toBeUndefined();
        expect(boardColumn({ leadStatus: null, tier: 1, missing: want.missing, inActiveCampaign: false, hasOpenCrmDeal: false })).toBeNull();
        continue;
      }
      expect(row, `account ${id} is on the board`).toBeDefined();
      if (!row) continue;
      expect(row.lead_state).toBe(want.state);
      expect(row.board_column).toBe(want.column);
      expect(row.missing).toEqual(want.missing);
      // TS twin on the view's own inputs.
      const input = {
        leadStatus: (row.lead_status ?? null) as Parameters<typeof leadState>[0]["leadStatus"],
        tier: row.tier,
        missing: (row.missing ?? []) as LeadMissingPart[],
        inActiveCampaign: row.in_campaign ?? false,
        hasOpenCrmDeal: row.deal_crm_system !== null,
      };
      expect(leadState(input)).toBe(row.lead_state);
      expect(boardColumn(input)).toBe(row.board_column);
    }
    // missing parity with leadCandidate for the candidate (everything present) and the one-step account (no contact).
    expect(leadCandidate({ agencyAccountId: oneStep, dockClaims: [{ id: "d", subjectAccountId: oneStep, confidence: "verified", value: { vendor: "DJI" }, proofs: [{ quote: "The agency operates one DJI Dock 3.", publishDate: now }], eventDate: null }], champions: [], tier: 1, dockStage: null, now }).missing).toEqual(["approachable_champion"]);
    expect(
      leadCandidate({
        agencyAccountId: candidate.a,
        dockClaims: [{ id: "d", subjectAccountId: candidate.a, confidence: "verified", value: { vendor: "DJI" }, proofs: [{ quote: "The agency operates one DJI Dock 3.", publishDate: now }], eventDate: null }],
        champions: [{ id: "c", contactStatus: "champion", emails: [{ email: "x@y.z", status: "valid", suppressed: false }], employment: { endDate: null, lastVerifiedAt: now }, accountSuppressed: false }],
        tier: 1,
        dockStage: null,
        now,
      }).missing,
    ).toEqual([]);
  });
});
