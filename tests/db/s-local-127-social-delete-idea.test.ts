import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, expectData, loose, runDbTests, serviceClient, signInAs, token, type Db } from "./helpers";

/**
 * S-local-127: an idea can be archived and restored, or deleted. Delete keeps the row (no hard deletes), marks it and
 * its creatives deleted, returns the file paths, and can never be restored. Anon cannot delete.
 */
const pillars = new Set<string>();
const posts = new Set<string>();

describe.skipIf(!runDbTests)("S-local-127 Social Calendar: delete an idea", { timeout: 90_000 }, () => {
  let member: Db;
  const svc = serviceClient();
  let pillar = "";

  beforeAll(async () => {
    member = await signInAs("member");
    pillar = expectData(await loose(member).rpc("create_social_pillar", { p_name: `Test pillar ${token()}`, p_color: "teal" }), "pillar");
    pillars.add(pillar);
  }, 60_000);

  afterAll(async () => {
    const s = loose(svc);
    await s.from("audit_log").delete().in("entity_id", [...posts, ...pillars]);
    await s.from("social_post_media").delete().in("post_id", [...posts]);
    if (posts.size) await s.from("social_post").delete().in("id", [...posts]);
    if (pillars.size) await s.from("social_pillar").delete().in("id", [...pillars]);
  }, 60_000);

  const newPost = async (title: string) => {
    const id = expectData(await loose(member).rpc("create_social_post", { p_pillar_id: pillar, p_title: title }), "post");
    posts.add(id);
    return id;
  };

  it("anon cannot delete an idea", async () => {
    const id = await newPost("Anon test");
    const { error } = await loose(anonClient()).rpc("delete_social_post", { p_id: id });
    expect(error).not.toBeNull();
  });

  it("archive then restore", async () => {
    const id = await newPost("Archive test");
    expect((await loose(member).rpc("archive_social_post", { p_id: id, p_archived: true })).error).toBeNull();
    expect(expectData(await loose(svc).from("social_post").select("archived_at").eq("id", id).single(), "row").archived_at).not.toBeNull();
    expect((await loose(member).rpc("archive_social_post", { p_id: id, p_archived: false })).error).toBeNull();
    expect(expectData(await loose(svc).from("social_post").select("archived_at").eq("id", id).single(), "row").archived_at).toBeNull();
  });

  it("delete keeps the row, marks creatives deleted, returns paths, and cannot be restored", async () => {
    const id = await newPost("Delete test");
    const path = `${id}/${token()}.png`;
    expect((await loose(member).rpc("attach_social_media", { p_post_id: id, p_file_path: path, p_file_name: "a.png", p_file_type: "image/png", p_size_bytes: 10 })).error).toBeNull();
    const out = expectData(await loose(member).rpc("delete_social_post", { p_id: id }), "deleted") as { paths: string[]; buffer_post_id: string | null };
    expect(out.paths).toEqual([path]);
    expect(out.buffer_post_id).toBeNull();
    const row = expectData(await loose(svc).from("social_post").select("archived_at, deleted_at").eq("id", id).single(), "row");
    expect(row.deleted_at).not.toBeNull();
    expect(row.archived_at).not.toBeNull();
    const media = expectData(await loose(svc).from("social_post_media").select("removed_at, deleted_at").eq("post_id", id), "media");
    expect(media.every((m: { deleted_at: string | null; removed_at: string | null }) => m.deleted_at && m.removed_at)).toBe(true);
    const { error } = await loose(member).rpc("archive_social_post", { p_id: id, p_archived: false });
    expect(error?.code).toBe("P0002");
  });
});
