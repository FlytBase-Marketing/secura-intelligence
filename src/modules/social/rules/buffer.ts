/**
 * Sending a Social Calendar post to Buffer as a DRAFT (owner, 15 Dec 2026; S-local-126). Pure.
 * The app never schedules or publishes: a person posts from Buffer, or posts on LinkedIn and marks it Posted.
 * Only LinkedIn (the Secura by FlytBase page) is in use; the other channels stay in the list but are not allowed.
 */
import type { SocialChannel } from "./vocab";

/** Channels the app may use now (owner: "we are currently only using linkedin"). */
export const ACTIVE_CHANNELS: readonly SocialChannel[] = ["linkedin"];
export const isActiveChannel = (c: string): boolean => (ACTIVE_CHANNELS as readonly string[]).includes(c);

/** LinkedIn and Buffer limits (Buffer docs, 15 Dec 2026). */
export const LINKEDIN_TEXT_MAX = 3000;
export const LINKEDIN_FIRST_COMMENT_MAX = 1250;
export const BUFFER_IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const BUFFER_UPLOAD_MAX_BYTES = 100 * 1024 * 1024;
/** Post times are planned in the team's and the channel's time zone. */
export const SOCIAL_TIME_ZONE = "Asia/Kolkata";

export type BufferMediaInput = { id: string; fileName: string; fileType: string; sizeBytes: number; altText: string | null };
export type BufferReadyInput = { channels: readonly string[]; postText: string | null; firstComment: string | null; media: readonly BufferMediaInput[] };

/** What stops a post going to Buffer; empty = ready. */
export type BufferBlocker =
  | { code: "linkedin_not_selected" }
  | { code: "no_post_text" }
  | { code: "post_text_too_long"; length: number }
  | { code: "first_comment_too_long"; length: number }
  | { code: "image_needs_alt_text"; fileName: string }
  | { code: "image_too_large"; fileName: string }
  | { code: "file_too_large"; fileName: string };

/** Length the way Buffer counts it: UTF-16 code units, every URL as 24. */
export function bufferLength(text: string): number {
  return text.replace(/https?:\/\/\S+/g, "x".repeat(24)).length;
}

export function bufferBlockers(p: BufferReadyInput): BufferBlocker[] {
  const out: BufferBlocker[] = [];
  if (!p.channels.includes("linkedin")) out.push({ code: "linkedin_not_selected" });
  const text = (p.postText ?? "").trim();
  if (!text) out.push({ code: "no_post_text" });
  else if (bufferLength(text) > LINKEDIN_TEXT_MAX) out.push({ code: "post_text_too_long", length: bufferLength(text) });
  const comment = (p.firstComment ?? "").trim();
  if (comment && bufferLength(comment) > LINKEDIN_FIRST_COMMENT_MAX) out.push({ code: "first_comment_too_long", length: bufferLength(comment) });
  for (const m of p.media) {
    const image = m.fileType.startsWith("image/");
    if (image && !(m.altText ?? "").trim()) out.push({ code: "image_needs_alt_text", fileName: m.fileName });
    if (image && m.sizeBytes > BUFFER_IMAGE_MAX_BYTES) out.push({ code: "image_too_large", fileName: m.fileName });
    if (m.sizeBytes > BUFFER_UPLOAD_MAX_BYTES) out.push({ code: "file_too_large", fileName: m.fileName });
  }
  return out;
}

/** Offset of a time zone from UTC at a given instant, in minutes (e.g. Asia/Kolkata = +330). */
function offsetMinutes(timeZone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(at);
  const n = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return Math.round((Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second")) - at.getTime()) / 60000);
}

/** The planned local date + time as Buffer's `dueAt` (ISO, UTC). No date → null; a date without time → 10:00. */
export function dueAtUtc(postDate: string | null, postTime: string | null, timeZone: string = SOCIAL_TIME_ZONE): string | null {
  if (!postDate || !/^\d{4}-\d{2}-\d{2}$/.test(postDate)) return null;
  const [h, m] = (postTime && /^\d{2}:\d{2}/.test(postTime) ? postTime : "10:00").split(":").map(Number);
  const [y, mo, d] = postDate.split("-").map(Number);
  const naive = Date.UTC(y as number, (mo as number) - 1, d as number, h as number, m as number);
  const off = offsetMinutes(timeZone, new Date(naive));
  return new Date(naive - off * 60000).toISOString();
}

/** Buffer's post status → ours. */
export type BufferStatus = "draft" | "scheduled" | "sent" | "error" | "removed";
export function mapBufferStatus(status: string | null | undefined): BufferStatus {
  switch (status) {
    case "draft":
    case "needs_approval":
      return "draft";
    case "scheduled":
    case "sending":
      return "scheduled";
    case "sent":
      return "sent";
    case "error":
      return "error";
    default:
      return "removed";
  }
}
