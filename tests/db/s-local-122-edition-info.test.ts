import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, cleanupRun, expectData, loose, runDbTests, serviceClient, signInAs, token, type Db } from "./helpers";

/** S-local-122: set_edition_info edits an edition's website, dates, city and country (Edit details); audited; anon cannot call it. */
const series = new Set<string>();
const editions = new Set<string>();

describe.skipIf(!runDbTests)("S-local-122 edit an edition's website, dates and place", { timeout: 90_000 }, () => {
  let member: Db;
  const svc = serviceClient();
  let edition = "";
  const read = async () =>
    expectData(
      await loose(svc).from("event_edition").select("url, start_date, end_date, date_precision, year, city, country_code, status").eq("id", edition).single(),
      "edition",
    );

  beforeAll(async () => {
    member = await signInAs("member");
    const s = expectData(await member.rpc("create_event_series", { p_name: `Edit Details Expo ${token()}`, p_usual_month: 5 }), "series");
    series.add(s);
    edition = expectData(await loose(member).rpc("create_edition", { p_series_id: s, p_edition_label: "2031", p_year: 2031, p_status: "expected" }), "edition");
    editions.add(edition);
  }, 60_000);

  afterAll(async () => {
    const s = loose(svc);
    await s.from("audit_log").delete().in("entity_id", [...editions, ...series]);
    if (editions.size) await s.from("event_edition").delete().in("id", [...editions]);
    if (series.size) await s.from("event_series").delete().in("id", [...series]);
    await cleanupRun();
  }, 60_000);

  it("anon cannot edit", async () => {
    expect((await loose(anonClient()).rpc("set_edition_info", { p_edition_id: edition, p_url: "https://example.org" })).error).not.toBeNull();
  });

  it("saves website, city and country without touching the dates", async () => {
    expect((await loose(member).rpc("set_edition_info", { p_edition_id: edition, p_url: "https://expo.example.org", p_city: "Lyon", p_country_code: "fr" })).error).toBeNull();
    const row = await read();
    expect(row).toMatchObject({ url: "https://expo.example.org", city: "Lyon", country_code: "FR", start_date: null, status: "expected" });
  });

  it("day dates confirm the edition; empty fields clear; audited", async () => {
    expect((await loose(member).rpc("set_edition_info", { p_edition_id: edition, p_start: "2031-05-06", p_end: "2031-05-08" })).error).toBeNull();
    const row = await read();
    expect(row).toMatchObject({ url: null, city: null, country_code: null, start_date: "2031-05-06", end_date: "2031-05-08", date_precision: "day", year: 2031, status: "confirmed" });
    const audit = expectData(await loose(svc).from("audit_log").select("field").eq("entity_id", edition).eq("field", "info"), "audit");
    expect(audit.length).toBe(2);
  });

  it("refuses a bad website, an end before the start and an unknown edition", async () => {
    expect((await loose(member).rpc("set_edition_info", { p_edition_id: edition, p_url: "expo.example.org" })).error?.code).toBe("22023");
    expect((await loose(member).rpc("set_edition_info", { p_edition_id: edition, p_start: "2031-05-08", p_end: "2031-05-06" })).error?.code).toBe("22023");
    expect((await loose(member).rpc("set_edition_info", { p_edition_id: "00000000-0000-0000-0000-000000000000" })).error?.code).toBe("P0002");
  });
});
