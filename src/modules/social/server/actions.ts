"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { MEDIA_EXTS, detectMedia } from "../rules/media";
import { SLOTS_PER_SAVE, moveBlocker, todayIn } from "../rules/slots";
import { PILLAR_COLORS, SOCIAL_CHANNELS, SOCIAL_MEDIA_MAX_BYTES, SOCIAL_STAGES } from "../rules/vocab";
import { SOCIAL_BUCKET } from "./queries";
import { createAdminClient } from "@/shared/supabase/admin";
import { bufferBlockers, type BufferBlocker } from "../rules/buffer";
import { bufferConfigured, bufferPostStatus, deleteBufferPost, saveBufferDraft } from "./buffer";
import type { SocialActionResult } from "./types";

// Server Actions for the Social Calendar (S-local-124). Every change goes through an audited RPC.
// Buffer: drafts only (S-local-126); nothing is scheduled or published from the app.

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
    case "slots":
      return `Pick a date for every slot, up to ${SLOTS_PER_SAVE} at a time.`;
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

const idSchema = z.object({ id: z.uuid() });

/** Moves a post to another day (drag and drop). Everything else stays as it is; Buffer is not called. */
const moveSchema = z.object({ id: z.uuid(), postDate: dateSchema });
export async function moveSocialPostAction(input: z.input<typeof moveSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = moveSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Pick a post date." };
    if (p.data.postDate < todayIn(new Date())) return { ok: false, message: "Pick today or a later day." };
    const supabase = await createClient();
    const { data: row, error: readError } = await supabase
      .from("social_post")
      .select("pillar_id, title, notes, owner_id, channels, post_time, creative_made_at, posted_at, buffer_post_id, buffer_status")
      .eq("id", p.data.id)
      .is("archived_at", null)
      .maybeSingle();
    if (readError || !row) return { ok: false, message: "It was not found. Reload the page." };
    const blocked = moveBlocker({ creativeMadeAt: row.creative_made_at, postedAt: row.posted_at, bufferStatus: row.buffer_status });
    if (blocked === "posted") return { ok: false, message: "This post is already posted, so it stays on its day." };
    if (blocked === "in_buffer") return { ok: false, message: "This post is scheduled in Buffer. Change the day in Buffer first." };
    const { error } = await supabase.rpc("update_social_post", {
      p_id: p.data.id,
      p_pillar_id: row.pillar_id,
      p_title: row.title,
      p_notes: row.notes ?? "",
      p_owner_id: row.owner_id as string,
      p_channels: row.channels,
      p_post_date: p.data.postDate,
      p_post_time: row.post_time as string,
    });
    if (error) return { ok: false, message: plain(error, "Could not move the post.") };
    if (row.buffer_post_id && row.buffer_status === "draft") {
      return { ...done("Moved. The Buffer draft still has the old date: click Update Buffer draft on the idea."), notice: true };
    }
    return done("Moved.");
  } catch (err) {
    return failed(err, "move the post");
  }
}

const slotsSchema = z.array(z.object({ date: dateSchema, pillarId: z.uuid() })).min(1).max(SLOTS_PER_SAVE);
/** Plan slots and Add slot: all of them, or none. */
export async function createSocialSlotsAction(input: z.input<typeof slotsSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = slotsSchema.safeParse(input);
    if (!p.success) return { ok: false, message: `Pick a date and a pillar for every slot, up to ${SLOTS_PER_SAVE} at a time.` };
    const today = todayIn(new Date());
    if (p.data.some((s) => s.date < today)) return { ok: false, message: "Pick today or a later day." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("create_social_slots", { p_slots: p.data.map((s) => ({ date: s.date, pillar_id: s.pillarId })) });
    if (error) return { ok: false, message: plain(error, "Could not add the slots.") };
    return done("Slots added.");
  } catch (err) {
    return failed(err, "add the slots");
  }
}

const updateSlotSchema = z.object({ id: z.uuid(), date: dateSchema, pillarId: z.uuid() });
export async function updateSocialSlotAction(input: z.input<typeof updateSlotSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = updateSlotSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Pick a date and a pillar." };
    if (p.data.date < todayIn(new Date())) return { ok: false, message: "Pick today or a later day." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("update_social_slot", { p_id: p.data.id, p_slot_date: p.data.date, p_pillar_id: p.data.pillarId });
    if (error) return { ok: false, message: plain(error, "Could not change the slot.") };
    return done("Saved.");
  } catch (err) {
    return failed(err, "change the slot");
  }
}

export async function removeSocialSlotAction(input: z.input<typeof idSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = idSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Unknown slot." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("remove_social_slot", { p_id: p.data.id });
    if (error) return { ok: false, message: plain(error, "Could not remove the slot.") };
    return done("Slot removed.");
  } catch (err) {
    return failed(err, "remove the slot");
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

// ---------------------------------------------------------------------------------------------------------------
// S-local-126: post text, alt text, deleting creatives, Buffer drafts, "I posted it myself".
// Buffer gets drafts only; a person posts from Buffer or LinkedIn.
// ---------------------------------------------------------------------------------------------------------------

const copySchema = z.object({ id: z.uuid(), postText: z.string().max(5000), firstComment: z.string().max(3000) });
export async function setSocialPostCopyAction(input: z.input<typeof copySchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = copySchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Check the post text." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_social_post_copy", { p_id: p.data.id, p_post_text: p.data.postText, p_first_comment: p.data.firstComment });
    if (error) {
      if (error.hint === "post_text") return { ok: false, message: "The post text is longer than LinkedIn's 3,000 characters." };
      if (error.hint === "first_comment") return { ok: false, message: "The first comment is longer than 1,250 characters." };
      return { ok: false, message: plain(error, "Could not save the post text.") };
    }
    return done("Post text saved.");
  } catch (err) {
    return failed(err, "save the post text");
  }
}

const altSchema = z.object({ id: z.uuid(), altText: z.string().max(1000) });
export async function setSocialMediaAltAction(input: z.input<typeof altSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = altSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Alt text can be up to 1,000 characters." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_social_media_alt", { p_id: p.data.id, p_alt_text: p.data.altText });
    if (error) return { ok: false, message: plain(error, "Could not save the alt text.") };
    return done("Alt text saved.");
  } catch (err) {
    return failed(err, "save the alt text");
  }
}

/** Delete a creative: recorded on the row, and the file is removed from storage so the space is freed. */
export async function deleteSocialMediaAction(input: z.input<typeof idSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = idSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Unknown file." };
    const supabase = await createClient();
    const { data: path, error } = await supabase.rpc("delete_social_media", { p_id: p.data.id });
    if (error) return { ok: false, message: plain(error, "Could not delete the file.") };
    const { error: se } = await createAdminClient().storage.from(SOCIAL_BUCKET).remove([path as string]);
    if (se) return { ok: false, message: `Marked as deleted, but the file could not be removed from storage: ${se.message}` };
    return done("Creative deleted.");
  } catch (err) {
    return failed(err, "delete the file");
  }
}

/** Send to Buffer as a draft (or update the draft while it is still one). Never schedules or publishes. */
export async function sendToBufferAction(input: z.input<typeof idSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = idSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Unknown idea." };
    if (!bufferConfigured()) return { ok: false, message: "Buffer is not set up (BUFFER_ACCESS_TOKEN)." };
    const supabase = await createClient();
    const { data: post, error } = await supabase
      .from("social_post")
      .select("id, channels, post_text, first_comment, post_date, post_time, buffer_post_id, archived_at")
      .eq("id", p.data.id)
      .maybeSingle();
    if (error || !post || post.archived_at) return { ok: false, message: "The idea was not found. Reload the page." };
    const { data: media, error: me } = await supabase
      .from("social_post_media")
      .select("id, file_path, file_name, file_type, size_bytes, alt_text")
      .eq("post_id", post.id)
      .is("removed_at", null)
      .order("uploaded_at")
      .limit(20);
    if (me) return { ok: false, message: "Could not read the creatives." };
    const blockers = bufferBlockers({
      channels: post.channels,
      postText: post.post_text,
      firstComment: post.first_comment,
      media: (media ?? []).map((m) => ({ id: m.id, fileName: m.file_name, fileType: m.file_type, sizeBytes: m.size_bytes, altText: m.alt_text })),
    });
    if (blockers.length) return { ok: false, message: blockerText(blockers[0] as BufferBlocker) };
    const id = await saveBufferDraft({
      bufferPostId: post.buffer_post_id,
      postText: (post.post_text ?? "").trim(),
      firstComment: post.first_comment?.trim() || null,
      postDate: post.post_date,
      postTime: post.post_time ? post.post_time.slice(0, 5) : null,
      media: (media ?? []).map((m) => ({ path: m.file_path, fileName: m.file_name, fileType: m.file_type, altText: m.alt_text })),
    });
    if (!post.buffer_post_id) {
      const { error: re } = await supabase.rpc("record_social_buffer_draft", { p_id: post.id, p_buffer_post_id: id });
      if (re) return { ok: false, message: `The draft was made in Buffer, but not recorded here: ${re.message}` };
      return done("Sent to Buffer as a draft on Secura by FlytBase. Post it from Buffer when it's ready.");
    }
    const { error: se } = await supabase.rpc("record_social_buffer_status", { p_id: post.id, p_status: "draft" });
    if (se) return { ok: false, message: plain(se, "The Buffer draft was updated, but not recorded here.") };
    return done("Buffer draft updated.");
  } catch (err) {
    unstable_rethrow(err);
    console.error("social: send to Buffer failed", err);
    return { ok: false, message: err instanceof Error ? err.message : "Could not send to Buffer. Try again." };
  }
}

/** Read what Buffer says about the post now (Sync now). */
export async function syncBufferPostAction(input: z.input<typeof idSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = idSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Unknown idea." };
    const supabase = await createClient();
    const { data: post } = await supabase.from("social_post").select("buffer_post_id").eq("id", p.data.id).maybeSingle().throwOnError();
    if (!post?.buffer_post_id) return { ok: false, message: "This idea was not sent to Buffer." };
    const s = await bufferPostStatus(post.buffer_post_id);
    const { error } = await supabase.rpc("record_social_buffer_status", { p_id: p.data.id, p_status: s.status, p_error: s.error ?? undefined, p_linkedin_url: s.link ?? undefined });
    if (error) return { ok: false, message: plain(error, "Could not record the Buffer status.") };
    return done(s.status === "sent" ? "Buffer says it's posted. Marked as Posted." : `Buffer status: ${s.status}.`);
  } catch (err) {
    unstable_rethrow(err);
    console.error("social: Buffer sync failed", err);
    return { ok: false, message: err instanceof Error ? err.message : "Could not read Buffer. Try again." };
  }
}

const postedSchema = z.object({ id: z.uuid(), linkedinUrl: z.string().max(500).optional(), postedOn: dateSchema.optional() });
/** "I posted it myself": Posted, with the LinkedIn link when given. */
export async function markPostedSelfAction(input: z.input<typeof postedSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = postedSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Check the link and date." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("mark_social_post_posted", { p_id: p.data.id, p_linkedin_url: p.data.linkedinUrl?.trim() || undefined, p_posted_on: p.data.postedOn });
    if (error) {
      if (error.hint === "linkedin_url") return { ok: false, message: "That is not a LinkedIn link." };
      if (error.hint === "posted_on") return { ok: false, message: "The posted date must be today or earlier." };
      return { ok: false, message: plain(error, "Could not mark it as posted.") };
    }
    return done("Marked as posted.");
  } catch (err) {
    return failed(err, "mark it as posted");
  }
}

function blockerText(b: BufferBlocker): string {
  switch (b.code) {
    case "linkedin_not_selected":
      return "Pick LinkedIn as the channel first.";
    case "no_post_text":
      return "Write the post text first (Edit idea).";
    case "post_text_too_long":
      return `The post text is ${b.length} characters; LinkedIn allows 3,000.`;
    case "first_comment_too_long":
      return `The first comment is ${b.length} characters; LinkedIn allows 1,250.`;
    case "image_needs_alt_text":
      return `Add alt text to ${b.fileName} first.`;
    case "image_too_large":
      return `${b.fileName} is over Buffer's 10 MB image limit.`;
    case "file_too_large":
      return `${b.fileName} is over 100 MB.`;
  }
}

const deletedSchema = z.object({ paths: z.array(z.string()), buffer_post_id: z.string().nullable(), buffer_status: z.string().nullable() });
/** Delete an idea (S-local-127): the row is kept but hidden for good; its creatives are deleted from storage, and its
 * Buffer draft too while it is still a draft. Scheduled or sent Buffer posts are left alone. */
export async function deleteSocialPostAction(input: z.input<typeof idSchema>): Promise<SocialActionResult> {
  try {
    await requireUser();
    const p = idSchema.safeParse(input);
    if (!p.success) return { ok: false, message: "Unknown idea." };
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("delete_social_post", { p_id: p.data.id });
    if (error) return { ok: false, message: plain(error, "Could not delete the idea.") };
    const out = deletedSchema.parse(data);
    const problems: string[] = [];
    if (out.paths.length) {
      const { error: se } = await createAdminClient().storage.from(SOCIAL_BUCKET).remove(out.paths);
      if (se) problems.push(`the creatives could not be removed from storage (${se.message})`);
    }
    if (out.buffer_post_id && out.buffer_status === "draft" && bufferConfigured()) {
      try {
        await deleteBufferPost(out.buffer_post_id);
      } catch (e) {
        problems.push(`the Buffer draft could not be deleted (${e instanceof Error ? e.message : String(e)}); delete it in Buffer`);
      }
    }
    if (problems.length) {
      revalidatePath("/social");
      return { ok: false, message: `Idea deleted, but ${problems.join(" and ")}.` };
    }
    return done("Idea deleted.");
  } catch (err) {
    return failed(err, "delete the idea");
  }
}
