import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, cleanupRun, expectData, loose, runDbTests, serviceClient, signInAs, token, type Db } from "./helpers";

/** S-local-123: set_edition_booth_rates saves an edition's booth rates (who and when, audited); empty clears; anon cannot call it. */
const series = new Set<string>();

describe.skipIf(!runDbTests)("S-local-123 booth rates", { timeout: 90_000 }, () => {
  let member: Db;
  const svc = serviceClient();
  let ed = "";

  beforeAll(async () => {
    member = await signInAs("member");
    const s = expectData(await member.rpc("create_event_series", { p_name: `Booth Show ${token()}`, p_usual_month: 5 }), "series");
    series.add(s);
    ed = expectData(await member.rpc("create_edition", { p_series_id: s, p_edition_label: "2099", p_year: 2099 }), "edition");
  }, 60_000);

  afterAll(async () => {
    const s = loose(svc);
    if (ed) await s.from("audit_log").delete().eq("entity_id", ed);
    if (series.size) {
      await s.from("event_edition").delete().in("series_id", [...series]);
      await s.from("audit_log").delete().in("entity_id", [...series]);
      await s.from("event_series").delete().in("id", [...series]);
    }
    await cleanupRun();
  }, 60_000);

  it("anon cannot set booth rates", async () => {
    expect((await loose(anonClient()).rpc("set_edition_booth_rates", { p_edition_id: ed, p_booth_rates: "€1" })).error).not.toBeNull();
  });

  it("saves with who and when, clears on empty, and is audited", async () => {
    expect((await loose(member).rpc("set_edition_booth_rates", { p_edition_id: ed, p_booth_rates: "  €450 per m² (space only)  " })).error).toBeNull();
    let row = expectData(await loose(svc).from("event_edition").select("booth_rates, booth_rates_by, booth_rates_at").eq("id", ed).single(), "row");
    expect(row.booth_rates).toBe("€450 per m² (space only)");
    expect(row.booth_rates_by).not.toBeNull();
    expect(row.booth_rates_at).not.toBeNull();

    // The same text again writes nothing.
    expect((await loose(member).rpc("set_edition_booth_rates", { p_edition_id: ed, p_booth_rates: "€450 per m² (space only)" })).error).toBeNull();

    expect((await loose(member).rpc("set_edition_booth_rates", { p_edition_id: ed, p_booth_rates: "" })).error).toBeNull();
    row = expectData(await loose(svc).from("event_edition").select("booth_rates, booth_rates_by, booth_rates_at").eq("id", ed).single(), "row");
    expect(row.booth_rates).toBeNull();
    expect(row.booth_rates_by).toBeNull();

    const audit = expectData(await loose(svc).from("audit_log").select("field").eq("entity_id", ed).eq("field", "booth_rates"), "audit");
    expect(audit.length).toBe(2);
  });

  it("too long and unknown editions are refused", async () => {
    expect((await loose(member).rpc("set_edition_booth_rates", { p_edition_id: ed, p_booth_rates: "x".repeat(501) })).error).not.toBeNull();
    expect((await loose(member).rpc("set_edition_booth_rates", { p_edition_id: "00000000-0000-0000-0000-000000000000", p_booth_rates: "€1" })).error).not.toBeNull();
  });
});
