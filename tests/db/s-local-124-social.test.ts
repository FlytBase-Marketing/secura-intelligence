import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PILLAR_COLORS, SOCIAL_CHANNELS } from "@/modules/social";
import { anonClient, expectData, loose, runDbTests, serviceClient, signInAs, token, userIdOf, type Db } from "./helpers";

/**
 * S-local-124: the Social Calendar. Members plan posts through audited RPCs; stage stamps follow
 * set_social_post_stage; nothing is readable or callable by anon; the channel and colour CHECKs match the vocab.
 */
const pillars = new Set<string>();
const posts = new Set<string>();

describe.skipIf(!runDbTests)("S-local-124 Social Calendar", { timeout: 90_000 }, () => {
  let member: Db;
  let approver: Db;
  const svc = serviceClient();
  let pillar = "";
  let post = "";
  const read = async () =>
    expectData(await loose(svc).from("social_post").select("owner_id, channels, post_date, post_time, creative_made_at, posted_at, notes, archived_at").eq("id", post).single(), "post");

  beforeAll(async () => {
    member = await signInAs("member");
    approver = await signInAs("approver");
    pillar = expectData(await loose(member).rpc("create_social_pillar", { p_name: `Test pillar ${token()}`, p_color: "green" }), "pillar");
    pillars.add(pillar);
    post = expectData(await loose(member).rpc("create_social_post", { p_pillar_id: pillar, p_title: "Test idea" }), "post");
    posts.add(post);
  }, 60_000);

  afterAll(async () => {
    const s = loose(svc);
    await s.from("audit_log").delete().in("entity_id", [...posts, ...pillars]);
    await s.from("social_post_media").delete().in("post_id", [...posts]);
    if (posts.size) await s.from("social_post").delete().in("id", [...posts]);
    if (pillars.size) await s.from("social_pillar").delete().in("id", [...pillars]);
  }, 60_000);

  it("anon can neither read nor write", async () => {
    const anon = loose(anonClient());
    expect((await anon.rpc("create_social_post", { p_pillar_id: pillar, p_title: "x" })).error).not.toBeNull();
    const { data } = await anon.from("social_post").select("id").limit(1);
    expect(data ?? []).toEqual([]);
  });

  it("members cannot write tables directly", async () => {
    expect((await loose(member).from("social_post").update({ title: "hack" }).eq("id", post).select()).data ?? []).toEqual([]);
  });

  it("a pillar name is unique among active pillars", async () => {
    const name = expectData(await loose(svc).from("social_pillar").select("name").eq("id", pillar).single(), "name").name as string;
    const { error } = await loose(member).rpc("create_social_pillar", { p_name: name.toUpperCase(), p_color: "red" });
    expect(error?.hint).toBe("duplicate");
  });

  it("saves the fields; a time needs a date; unknown channels are refused", async () => {
    const base = { p_id: post, p_pillar_id: pillar, p_title: "Test idea", p_notes: "Carousel", p_owner_id: null, p_channels: ["x", "linkedin", "x"] };
    expect((await loose(member).rpc("update_social_post", { ...base, p_post_date: null, p_post_time: "09:00" })).error?.hint).toBe("time");
    expect((await loose(member).rpc("update_social_post", { ...base, p_channels: ["myspace"], p_post_date: null, p_post_time: null })).error).not.toBeNull();
    expect((await loose(member).rpc("update_social_post", { ...base, p_post_date: "2031-05-06", p_post_time: "09:30" })).error).toBeNull();
    expect(await read()).toMatchObject({ channels: ["linkedin", "x"], post_date: "2031-05-06", post_time: "09:30:00", notes: "Carousel" });
  });

  it("pick up sets the caller as owner, once", async () => {
    expect((await loose(member).rpc("pick_up_social_post", { p_id: post })).error).toBeNull();
    expect((await read()).owner_id).toBe(await userIdOf("member"));
    expect((await loose(approver).rpc("pick_up_social_post", { p_id: post })).error?.hint).toBe("taken");
  });

  it("stages: creative made, posted, back to idea; posted with no date takes today", async () => {
    expect((await loose(member).rpc("set_social_post_stage", { p_id: post, p_stage: "creative_made" })).error).toBeNull();
    let row = await read();
    expect(row.creative_made_at).not.toBeNull();
    expect(row.posted_at).toBeNull();
    expect((await loose(member).rpc("set_social_post_stage", { p_id: post, p_stage: "idea" })).error).toBeNull();
    row = await read();
    expect(row).toMatchObject({ creative_made_at: null, posted_at: null });

    const undated = expectData(await loose(member).rpc("create_social_post", { p_pillar_id: pillar, p_title: "Undated" }), "undated");
    posts.add(undated);
    expect((await loose(member).rpc("set_social_post_stage", { p_id: undated, p_stage: "posted" })).error).toBeNull();
    const u = expectData(await loose(svc).from("social_post").select("post_date, creative_made_at, posted_at").eq("id", undated).single(), "undated row");
    expect(u.post_date).not.toBeNull();
    expect(u.creative_made_at).not.toBeNull();
    expect(u.posted_at).not.toBeNull();
  });

  it("a file is attached only under its own post's folder", async () => {
    expect((await loose(member).rpc("attach_social_media", { p_post_id: post, p_file_path: `someone-else/${token()}.png`, p_file_name: "a.png", p_file_type: "image/png", p_size_bytes: 10 })).error?.hint).toBe("path");
    const id = expectData(await loose(member).rpc("attach_social_media", { p_post_id: post, p_file_path: `${post}/${token()}.png`, p_file_name: "a.png", p_file_type: "image/png", p_size_bytes: 10 }), "media");
    expect((await loose(member).rpc("remove_social_media", { p_id: id })).error).toBeNull();
    const m = expectData(await loose(svc).from("social_post_media").select("removed_at").eq("id", id).single(), "media row");
    expect(m.removed_at).not.toBeNull();
  });

  it("archive keeps the row; every change is audited", async () => {
    expect((await loose(member).rpc("archive_social_post", { p_id: post, p_archived: true })).error).toBeNull();
    expect((await read()).archived_at).not.toBeNull();
    const audit = expectData(await loose(svc).from("audit_log").select("field").eq("entity_table", "social_post").eq("entity_id", post), "audit");
    expect(audit.length).toBeGreaterThanOrEqual(5);
  });

  it("parity: the DB accepts every channel and colour in the vocab", async () => {
    const p = expectData(await loose(member).rpc("create_social_pillar", { p_name: `Parity ${token()}`, p_color: PILLAR_COLORS[PILLAR_COLORS.length - 1] }), "parity pillar");
    pillars.add(p);
    for (const color of PILLAR_COLORS) {
      expect((await loose(member).rpc("update_social_pillar", { p_id: p, p_color: color })).error).toBeNull();
    }
    const q = expectData(await loose(member).rpc("create_social_post", { p_pillar_id: p, p_title: "Parity" }), "parity post");
    posts.add(q);
    const { error } = await loose(member).rpc("update_social_post", { p_id: q, p_pillar_id: p, p_title: "Parity", p_notes: "", p_owner_id: null, p_channels: [...SOCIAL_CHANNELS], p_post_date: null, p_post_time: null });
    expect(error).toBeNull();
  });
});
