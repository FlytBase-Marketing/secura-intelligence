"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { MEDIA_EXTS, detectMedia } from "../rules/media";
import { PILLAR_COLORS, SOCIAL_CHANNELS, SOCIAL_MEDIA_MAX_BYTES, SOCIAL_STAGES } from "../rules/vocab";
import { SOCIAL_BUCKET } from "./queries";
import type { SocialActionResult } from "./types";

// Server Actions for the Social Calendar (S-local-124). Every change goes through an audited RPC.
// Plan only: nothing is sent to Buffer or any channel.

type DbError = { code?: string | null; message?: string | null; hint?: string | null };
function plain(e: DbError, fallback: string): string {
  if (e.code === "42501") return "You don't have permission to do this.";
  switch (e.hint) {
    case "duplicate":
      return "A pillar with this name already exists.";
    case "name":
      return "Give the pillar a name.";
    case "title":
      return "Give the idea a title.";
    case "time":
      return "Pick a date for this time.";
    case "taken":
      return "Someone already picked this up. Reload the page.";
    case "owner":
      return "Pick an owner from the team.";
    case "path":
      return "The file could not be attached. Try again.";
  }
  if (e.code === "P0002") return "It was not found. Reload the page.";
  if (e.code === "23514") return "Check the fields and try again.";
  return fallback;
}

const failed = (err: unknown, what: string): SocialActionResult => {
  unstable_rethrow(err);
  console.error(`social: ${what} failed`, err);
  return { ok: false, message: `Could not ${what}. Try again.` };
};

const done = (message: string, id?: string): SocialActionResult => {
  revalidatePath("/social");
  return { ok: true, message, id };
};

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const timeSchema = z.string().regex(/^\d{2}:\d{2}$/);

const createPostSchema = z.object({ pillarId: z.uuid(), title: z.string().trim().min(1).max(300) });
export async function createSocialPostAction(input: z.input<typeof createPostSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = createPostSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Give the idea a title." };
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("create_social_post", { p_pillar_id: p.data.pillarId, p_title: p.data.title });
    if (error) return { ok: false, message: plain(error, "Could not add the idea.") };
    return done("Idea added.", data ?? undefined);
  } catch (err) {
    return failed(err, "add the idea");
  }
}

const updatePostSchema = z.object({
  id: z.uuid(),
  pillarId: z.uuid(),
  title: z.string().trim().min(1).max(300),
  notes: z.string().max(5000),
  ownerId: z.uuid().nullable(),
  channels: z.array(z.enum(SOCIAL_CHANNELS)).max(SOCIAL_CHANNELS.length),
  postDate: dateSchema.nullable(),
  postTime: timeSchema.nullable(),
});
export async function updateSocialPostAction(input: z.input<typeof updatePostSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = updatePostSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Check the fields: the idea needs a title, and a time needs a date." };
    if (p.data.postTime && !p.data.postDate) return { ok: false, message: "Pick a date for this time." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("update_social_post", {
      p_id: p.data.id,
      p_pillar_id: p.data.pillarId,
      p_title: p.data.title,
      p_notes: p.data.notes,
      // The generated types mark the nullable arguments as plain strings; the RPC takes null (no owner, no date, no time).
      p_owner_id: p.data.ownerId as string,
      p_channels: p.data.channels,
      p_post_date: p.data.postDate as string,
      p_post_time: p.data.postTime as string,
    });
    if (error) return { ok: false, message: plain(error, "Could not save the idea.") };
    return done("Saved.");
  } catch (err) {
    return failed(err, "save the idea");
  }
}

const scheduleSchema = z.object({
  id: z.uuid(),
  postDate: dateSchema,
  postTime: timeSchema.nullable(),
  channels: z.array(z.enum(SOCIAL_CHANNELS)).max(SOCIAL_CHANNELS.length),
});
/** Schedule post: the date, time and channels, without touching the other fields. */
export async function scheduleSocialPostAction(input: z.input<typeof scheduleSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = scheduleSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Pick a post date." };
    const supabase = await createClient();
    const { data: row, error: readError } = await supabase.from("social_post").select("pillar_id, title, notes, owner_id").eq("id", p.data.id).maybeSingle();
    if (readError || !row) return { ok: false, message: "It was not found. Reload the page." };
    const { error } = await supabase.rpc("update_social_post", {
      p_id: p.data.id,
      p_pillar_id: row.pillar_id,
      p_title: row.title,
      p_notes: row.notes ?? "",
      p_owner_id: row.owner_id as string,
      p_channels: p.data.channels,
      p_post_date: p.data.postDate,
      p_post_time: p.data.postTime as string,
    });
    if (error) return { ok: false, message: plain(error, "Could not schedule the post.") };
    return done("Scheduled. It's on the calendar.");
  } catch (err) {
    return failed(err, "schedule the post");
  }
}

const stageSchema = z.object({ id: z.uuid(), stage: z.enum(SOCIAL_STAGES) });
export async function setSocialPostStageAction(input: z.input<typeof stageSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = stageSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Unknown stage." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_social_post_stage", { p_id: p.data.id, p_stage: p.data.stage });
    if (error) return { ok: false, message: plain(error, "Could not change the stage.") };
    return done("Saved.");
  } catch (err) {
    return failed(err, "change the stage");
  }
}

const idSchema = z.object({ id: z.uuid() });
export async function pickUpSocialPostAction(input: z.input<typeof idSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = idSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Unknown idea." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("pick_up_social_post", { p_id: p.data.id });
    if (error) return { ok: false, message: plain(error, "Could not pick this up.") };
    return done("It's yours.");
  } catch (err) {
    return failed(err, "pick this up");
  }
}

const archiveSchema = z.object({ id: z.uuid(), archived: z.boolean() });
export async function archiveSocialPostAction(input: z.input<typeof archiveSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = archiveSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Unknown idea." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("archive_social_post", { p_id: p.data.id, p_archived: p.data.archived });
    if (error) return { ok: false, message: plain(error, "Could not archive the idea.") };
    return done(p.data.archived ? "Idea archived." : "Idea restored.");
  } catch (err) {
    return failed(err, "archive the idea");
  }
}

const createPillarSchema = z.object({ name: z.string().trim().min(1).max(80), color: z.enum(PILLAR_COLORS) });
export async function createSocialPillarAction(input: z.input<typeof createPillarSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = createPillarSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Give the pillar a name." };
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("create_social_pillar", { p_name: p.data.name, p_color: p.data.color });
    if (error) return { ok: false, message: plain(error, "Could not add the pillar.") };
    return done("Pillar added.", data ?? undefined);
  } catch (err) {
    return failed(err, "add the pillar");
  }
}

const updatePillarSchema = z.object({ id: z.uuid(), name: z.string().trim().min(1).max(80).optional(), color: z.enum(PILLAR_COLORS).optional(), archived: z.boolean().optional() });
export async function updateSocialPillarAction(input: z.input<typeof updatePillarSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = updatePillarSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Give the pillar a name." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("update_social_pillar", {
      p_id: p.data.id,
      p_name: p.data.name,
      p_color: p.data.color,
      p_archived: p.data.archived,
    });
    if (error) return { ok: false, message: plain(error, "Could not save the pillar.") };
    return done(p.data.archived ? "Pillar archived. Its ideas are kept." : "Saved.");
  } catch (err) {
    return failed(err, "save the pillar");
  }
}

// ---------------------------------------------------------------------------
// Creative files. The browser uploads straight to the private bucket with a one-time signed upload link
// (hosted functions cap request bodies at a few MB, too small for video). The file is attached only after
// the server has checked its size and its first bytes.
// ---------------------------------------------------------------------------

const uploadLinkSchema = z.object({ postId: z.uuid(), fileName: z.string().min(1).max(200), size: z.number().int().positive(), ext: z.enum(MEDIA_EXTS) });
export async function socialUploadLinkAction(input: z.input<typeof uploadLinkSchema>): Promise<SocialActionResult & { path?: string; url?: string }> {
  try {
    await requireUser();
    const p = uploadLinkSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "We take images (JPEG, PNG, GIF, WebP, HEIC) and video (MP4, MOV, WebM)." };
    if (p.data.size > SOCIAL_MEDIA_MAX_BYTES) return { ok: false, message: "That file is larger than 100 MB." };
    const supabase = await createClient();
    const { data: post, error: postError } = await supabase.from("social_post").select("id").eq("id", p.data.postId).is("archived_at", null).maybeSingle();
    if (postError) return { ok: false, message: "Could not check the idea. Try again." };
    if (!post) return { ok: false, message: "It was not found. Reload the page." };
    const path = `${p.data.postId}/${crypto.randomUUID()}.${p.data.ext}`;
    const { data, error } = await supabase.storage.from(SOCIAL_BUCKET).createSignedUploadUrl(path);
    if (error || !data) return { ok: false, message: `The upload could not start: ${error?.message ?? "no link"}` };
    return { ok: true, message: "Ready.", path, url: data.signedUrl };
  } catch (err) {
    return failed(err, "start the upload");
  }
}

const attachSchema = z.object({ postId: z.uuid(), path: z.string().min(1).max(300), fileName: z.string().min(1).max(200) });
export async function attachSocialMediaAction(input: z.input<typeof attachSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = attachSchema.safeParse(input);
    if (!p.success || !p.data.path.startsWith(`${p.data.postId}/`)) return { ok: false, message: "The file could not be attached. Try again." };
    const supabase = await createClient();
    const name = p.data.path.slice(p.data.postId.length + 1);
    const listed = await supabase.storage.from(SOCIAL_BUCKET).list(p.data.postId, { search: name, limit: 5 });
    const object = listed.data?.find((o) => o.name === name);
    const size = Number(object?.metadata?.size ?? 0);
    if (!object || size <= 0) return { ok: false, message: "The upload did not finish. Try again." };
    if (size > SOCIAL_MEDIA_MAX_BYTES) return { ok: false, message: "That file is larger than 100 MB." };
    // Read only the first bytes to check what the file really is.
    const link = await supabase.storage.from(SOCIAL_BUCKET).createSignedUrl(p.data.path, 60);
    if (link.error || !link.data) return { ok: false, message: "The file could not be checked. Try again." };
    const head = await fetch(link.data.signedUrl, { headers: { Range: "bytes=0-63" } });
    const kind = detectMedia(new Uint8Array(await head.arrayBuffer()).slice(0, 64));
    if (!kind) return { ok: false, message: "We take images (JPEG, PNG, GIF, WebP, HEIC) and video (MP4, MOV, WebM)." };
    const { error } = await supabase.rpc("attach_social_media", {
      p_post_id: p.data.postId,
      p_file_path: p.data.path,
      p_file_name: p.data.fileName,
      p_file_type: kind.mime,
      p_size_bytes: size,
    });
    if (error) return { ok: false, message: plain(error, "Could not attach the file.") };
    return done("Creative added.");
  } catch (err) {
    return failed(err, "attach the file");
  }
}

export async function removeSocialMediaAction(input: z.input<typeof idSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = idSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Unknown file." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("remove_social_media", { p_id: p.data.id });
    if (error) return { ok: false, message: plain(error, "Could not remove the file.") };
    return done("Removed.");
  } catch (err) {
    return failed(err, "remove the file");
  }
}
