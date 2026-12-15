import "server-only";
import { z } from "zod";
import { listAppUsers } from "@/modules/admin/server";
import { requireUser } from "@/shared/auth/session";
import { inChunks, selectAll, selectIn } from "@/shared/paging";
import { createClient } from "@/shared/supabase/server";
import { parseMonth } from "../rules/calendar";
import { isVideoType } from "../rules/media";
import { stageOf } from "../rules/stage";
import { PILLAR_COLORS, SOCIAL_CHANNELS } from "../rules/vocab";
import type { SocialBoardData, SocialMediaView, SocialPillarView, SocialPostView } from "./types";

// Reads for the Social Calendar (S-local-124). Plan only: nothing here talks to Buffer or any channel.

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
});
const mediaRow = z.object({ id: z.uuid(), post_id: z.uuid(), file_path: z.string(), file_name: z.string(), file_type: z.string() });

export async function getSocialBoard(input: { month?: string | null }): Promise<SocialBoardData> {
  const me = await requireUser();
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const { year, month } = parseMonth(input.month, today);
  const [pillars, posts, users] = await Promise.all([
    supabase.from("social_pillar").select("id, name, color, sort_order, archived_at").order("sort_order").limit(200),
    selectAll(
      (from, to) =>
        supabase
          .from("social_post")
          .select("id, pillar_id, title, notes, owner_id, channels, post_date, post_time, creative_made_at, posted_at, created_at")
          .is("archived_at", null)
          .order("id")
          .range(from, to),
      { what: "social posts", cap: 5000 },
    ),
    listAppUsers(),
  ]);
  if (pillars.error) throw new Error(`social: pillars: ${pillars.error.message}`);
  const postRows = z.array(postRow).parse(posts);

  const ids = postRows.map((p) => p.id);
  const mediaByPost = new Map<string, SocialMediaView[]>();
  if (ids.length) {
    const media = await selectIn(
      ids,
      (chunk, from, to) => supabase.from("social_post_media").select("id, post_id, file_path, file_name, file_type").in("post_id", chunk).is("removed_at", null).order("id").range(from, to),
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
      list.push({ id: r.id, fileName: r.file_name, fileType: r.file_type, isVideo: isVideoType(r.file_type), url: urlByPath.get(r.file_path) ?? null });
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
      stage: stageOf(base),
      media: mediaByPost.get(p.id) ?? [],
    };
  });

  return {
    pillars: pillarViews,
    posts: postViews,
    users: users.filter((u) => u.active).map((u) => ({ id: u.id, name: u.display_name ?? u.email })),
    meId: me.id,
    today,
    year,
    month,
  };
}
