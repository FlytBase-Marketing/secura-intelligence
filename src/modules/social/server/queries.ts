import "server-only";
import { z } from "zod";
import { listAppUsers } from "@/modules/admin/server";
import { requireUser } from "@/shared/auth/session";
import { inChunks, selectAll, selectIn } from "@/shared/paging";
import { createClient } from "@/shared/supabase/server";
import { parseMonth } from "../rules/calendar";
import { isVideoType } from "../rules/media";
import { todayIn } from "../rules/slots";
import { stageOf } from "../rules/stage";
import { PILLAR_COLORS, SOCIAL_CHANNELS } from "../rules/vocab";
import { bufferConfigured } from "./buffer";
import type { SocialBoardData, SocialMediaView, SocialPillarView, SocialPostView, SocialSlotView } from "./types";

// Reads for the Social Calendar (S-local-124, S-local-126). Buffer is called only from server/buffer.ts.

export const SOCIAL_BUCKET = "social_media";
const LINK_SECONDS = 60 * 60;

const pillarRow = z.object({ id: z.uuid(), name: z.string(), color: z.enum(PILLAR_COLORS), sort_order: z.number(), archived_at: z.string().nullable() });
const postRow = z.object({
  id: z.uuid(),
  pillar_id: z.uuid(),
  title: z.string(),
  notes: z.string().nullable(),
  owner_id: z.uuid().nullable(),
  channels: z.array(z.enum(SOCIAL_CHANNELS)),
  post_date: z.string().nullable(),
  post_time: z.string().nullable(),
  creative_made_at: z.string().nullable(),
  posted_at: z.string().nullable(),
  created_at: z.string(),
  post_text: z.string().nullable(),
  first_comment: z.string().nullable(),
  buffer_post_id: z.string().nullable(),
  buffer_status: z.enum(["draft", "scheduled", "sent", "error", "removed"]).nullable(),
  buffer_error: z.string().nullable(),
  buffer_synced_at: z.string().nullable(),
  linkedin_url: z.string().nullable(),
  posted_via: z.enum(["buffer", "self"]).nullable(),
});
const slotRow = z.object({ id: z.uuid(), slot_date: z.string(), pillar_id: z.uuid() });
const mediaRow = z.object({ id: z.uuid(), post_id: z.uuid(), file_path: z.string(), file_name: z.string(), file_type: z.string(), size_bytes: z.number(), alt_text: z.string().nullable() });

export async function getSocialBoard(input: { month?: string | null }): Promise<SocialBoardData> {
  const me = await requireUser();
  const supabase = await createClient();
  const today = todayIn(new Date());
  const { year, month } = parseMonth(input.month, today);
  const [pillars, posts, users, archived, slots] = await Promise.all([
    supabase.from("social_pillar").select("id, name, color, sort_order, archived_at").order("sort_order").limit(200),
    selectAll(
      (from, to) =>
        supabase
          .from("social_post")
          .select("id, pillar_id, title, notes, owner_id, channels, post_date, post_time, creative_made_at, posted_at, created_at, post_text, first_comment, buffer_post_id, buffer_status, buffer_error, buffer_synced_at, linkedin_url, posted_via")
          .is("archived_at", null)
          .order("id")
          .range(from, to),
      { what: "social posts", cap: 5000 },
    ),
    listAppUsers(),
    supabase
      .from("social_post")
      .select("id, title, pillar_id, archived_at, post_date, posted_at")
      .not("archived_at", "is", null)
      .is("deleted_at", null)
      .order("archived_at", { ascending: false })
      .limit(200),
    selectAll((from, to) => supabase.from("social_slot").select("id, slot_date, pillar_id").is("removed_at", null).order("slot_date").order("id").range(from, to), { what: "posting slots", cap: 10000 }),
  ]);
  if (pillars.error) throw new Error(`social: pillars: ${pillars.error.message}`);
  if (archived.error) throw new Error(`social: archived ideas: ${archived.error.message}`);
  const postRows = z.array(postRow).parse(posts);

  const ids = postRows.map((p) => p.id);
  const mediaByPost = new Map<string, SocialMediaView[]>();
  if (ids.length) {
    const media = await selectIn(
      ids,
      (chunk, from, to) => supabase.from("social_post_media").select("id, post_id, file_path, file_name, file_type, size_bytes, alt_text").in("post_id", chunk).is("removed_at", null).order("id").range(from, to),
      { what: "creative files" },
    );
    const rows = z.array(mediaRow).parse(media);
    const signed = await inChunks(
      rows.map((r) => r.file_path),
      async (paths) => {
        const { data, error } = await supabase.storage.from(SOCIAL_BUCKET).createSignedUrls(paths, LINK_SECONDS);
        if (error) throw new Error(`social: file links: ${error.message}`);
        return data;
      },
      { size: 100 },
    );
    const urlByPath = new Map(signed.map((s) => [s.path, s.signedUrl]));
    for (const r of rows) {
      const list = mediaByPost.get(r.post_id) ?? [];
      list.push({ id: r.id, fileName: r.file_name, fileType: r.file_type, isVideo: isVideoType(r.file_type), url: urlByPath.get(r.file_path) ?? null, sizeBytes: r.size_bytes, altText: r.alt_text });
      mediaByPost.set(r.post_id, list);
    }
  }

  const names = new Map(users.map((u) => [u.id, u.display_name ?? u.email]));
  const pillarViews: SocialPillarView[] = z
    .array(pillarRow)
    .parse(pillars.data)
    .map((p) => ({ id: p.id, name: p.name, color: p.color, sortOrder: p.sort_order, archivedAt: p.archived_at }));
  const postViews: SocialPostView[] = postRows.map((p) => {
    const base = { creativeMadeAt: p.creative_made_at, postedAt: p.posted_at };
    return {
      id: p.id,
      pillarId: p.pillar_id,
      title: p.title,
      notes: p.notes,
      ownerId: p.owner_id,
      ownerName: p.owner_id ? (names.get(p.owner_id) ?? null) : null,
      channels: p.channels,
      postDate: p.post_date,
      postTime: p.post_time ? p.post_time.slice(0, 5) : null,
      ...base,
      createdAt: p.created_at,
      postText: p.post_text,
      firstComment: p.first_comment,
      buffer: p.buffer_post_id ? { postId: p.buffer_post_id, status: p.buffer_status ?? "draft", error: p.buffer_error, syncedAt: p.buffer_synced_at } : null,
      linkedinUrl: p.linkedin_url,
      postedVia: p.posted_via,
      stage: stageOf(base),
      media: mediaByPost.get(p.id) ?? [],
    };
  });

  const active = new Set(pillarViews.filter((p) => p.archivedAt === null).map((p) => p.id));
  const slotViews: SocialSlotView[] = z
    .array(slotRow)
    .parse(slots)
    .filter((s) => active.has(s.pillar_id))
    .map((s) => ({ id: s.id, date: s.slot_date, pillarId: s.pillar_id }));

  return {
    pillars: pillarViews,
    posts: postViews,
    slots: slotViews,
    users: users.filter((u) => u.active).map((u) => ({ id: u.id, name: u.display_name ?? u.email })),
    meId: me.id,
    today,
    year,
    month,
    bufferReady: bufferConfigured(),
    archived: (archived.data ?? []).map((a) => ({ id: a.id, title: a.title, pillarId: a.pillar_id, archivedAt: a.archived_at as string, postDate: a.post_date, posted: a.posted_at !== null })),
  };
}
