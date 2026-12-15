import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, expectData, loose, runDbTests, serviceClient, signInAs, token, type Db } from "./helpers";

/**
 * S-local-126: Social Calendar posts go to Buffer as drafts only. Post text and first comment, alt text, deleting a
 * creative (row kept, marked deleted), recording the Buffer draft and its status (sent = Posted via Buffer, from a
 * person or the job), and "I posted it myself" (Posted via self). Anon can call none of it.
 */
const pillars = new Set<string>();
const posts = new Set<string>();

describe.skipIf(!runDbTests)("S-local-126 Social Calendar: Buffer drafts", { timeout: 90_000 }, () => {
  let member: Db;
  const svc = serviceClient();
  let post = "";
  const read = async (id = post) =>
    expectData(
      await loose(svc).from("social_post").select("post_text, first_comment, buffer_post_id, buffer_status, buffer_error, posted_at, posted_via, linkedin_url, creative_made_at").eq("id", id).single(),
      "post",
    );

  beforeAll(async () => {
    member = await signInAs("member");
    const pillar = expectData(await loose(member).rpc("create_social_pillar", { p_name: `Test pillar ${token()}`, p_color: "cyan" }), "pillar");
    pillars.add(pillar);
    post = expectData(await loose(member).rpc("create_social_post", { p_pillar_id: pillar, p_title: "Buffer test" }), "post");
    posts.add(post);
  }, 60_000);

  afterAll(async () => {
    const s = loose(svc);
    await s.from("audit_log").delete().in("entity_id", [...posts, ...pillars]);
    await s.from("social_post_media").delete().in("post_id", [...posts]);
    if (posts.size) await s.from("social_post").delete().in("id", [...posts]);
    if (pillars.size) await s.from("social_pillar").delete().in("id", [...pillars]);
  }, 60_000);

  it("anon can call none of the new functions", async () => {
    const anon = loose(anonClient());
    for (const [fn, args] of [
      ["set_social_post_copy", { p_id: post, p_post_text: "x", p_first_comment: null }],
      ["record_social_buffer_draft", { p_id: post, p_buffer_post_id: "abc" }],
      ["mark_social_post_posted", { p_id: post }],
      ["delete_social_media", { p_id: post }],
    ] as const)
      expect((await anon.rpc(fn, args)).error, fn).not.toBeNull();
  });

  it("post text and first comment, with LinkedIn's limits", async () => {
    expect((await loose(member).rpc("set_social_post_copy", { p_id: post, p_post_text: "a".repeat(3001), p_first_comment: null })).error?.hint).toBe("post_text");
    expect((await loose(member).rpc("set_social_post_copy", { p_id: post, p_post_text: "Our dock in the rain", p_first_comment: "More: link" })).error).toBeNull();
    expect(await read()).toMatchObject({ post_text: "Our dock in the rain", first_comment: "More: link" });
  });

  it("alt text, then deleting a creative keeps the row and returns the file path", async () => {
    const path = `${post}/${token()}.png`;
    const media = expectData(await loose(member).rpc("attach_social_media", { p_post_id: post, p_file_path: path, p_file_name: "a.png", p_file_type: "image/png", p_size_bytes: 10 }), "media");
    expect((await loose(member).rpc("set_social_media_alt", { p_id: media, p_alt_text: "A dock on a roof" })).error).toBeNull();
    expect(expectData(await loose(member).rpc("delete_social_media", { p_id: media }), "delete")).toBe(path);
    const row = expectData(await loose(svc).from("social_post_media").select("alt_text, removed_at, deleted_at").eq("id", media).single(), "media row");
    expect(row.alt_text).toBe("A dock on a roof");
    expect(row.removed_at).not.toBeNull();
    expect(row.deleted_at).not.toBeNull();
    expect((await loose(member).rpc("set_social_media_alt", { p_id: media, p_alt_text: "x" })).error?.code).toBe("P0002");
  });

  it("a Buffer draft, then the status Buffer reports; sent makes it Posted via Buffer", async () => {
    expect((await loose(member).rpc("record_social_buffer_status", { p_id: post, p_status: "draft" })).error?.code).toBe("P0002");
    expect((await loose(member).rpc("record_social_buffer_draft", { p_id: post, p_buffer_post_id: `buf-${token()}` })).error).toBeNull();
    expect(await read()).toMatchObject({ buffer_status: "draft", posted_at: null });
    expect((await loose(member).rpc("record_social_buffer_status", { p_id: post, p_status: "error", p_error: "Asset is still processing" })).error).toBeNull();
    expect(await read()).toMatchObject({ buffer_status: "error", buffer_error: "Asset is still processing" });
    // The job (service role) reports it sent, with the LinkedIn link.
    expect((await loose(svc).rpc("record_social_buffer_status", { p_id: post, p_status: "sent", p_linkedin_url: "https://www.linkedin.com/feed/update/urn:li:activity:1" })).error).toBeNull();
    const r = await read();
    expect(r).toMatchObject({ buffer_status: "sent", buffer_error: null, posted_via: "buffer", linkedin_url: "https://www.linkedin.com/feed/update/urn:li:activity:1" });
    expect(r.posted_at).not.toBeNull();
    expect(r.creative_made_at).not.toBeNull();
  });

  it("I posted it myself: Posted via self, LinkedIn links only; Undo clears how it was posted", async () => {
    const pillar = [...pillars][0] as string;
    const p2 = expectData(await loose(member).rpc("create_social_post", { p_pillar_id: pillar, p_title: "Posted by hand" }), "post 2");
    posts.add(p2);
    expect((await loose(member).rpc("mark_social_post_posted", { p_id: p2, p_linkedin_url: "https://example.com/x" })).error?.hint).toBe("linkedin_url");
    expect((await loose(member).rpc("mark_social_post_posted", { p_id: p2, p_linkedin_url: "https://www.linkedin.com/posts/secura_x" })).error).toBeNull();
    expect(await read(p2)).toMatchObject({ posted_via: "self", linkedin_url: "https://www.linkedin.com/posts/secura_x" });
    expect((await loose(member).rpc("set_social_post_stage", { p_id: p2, p_stage: "creative_made" })).error).toBeNull();
    expect(await read(p2)).toMatchObject({ posted_at: null, posted_via: null });
  });
});
