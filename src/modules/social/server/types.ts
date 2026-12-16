import type { PillarColor, SocialChannel, SocialStage } from "../rules/vocab";

export type SocialPillarView = { id: string; name: string; color: PillarColor; sortOrder: number; archivedAt: string | null };

export type SocialMediaView = { id: string; fileName: string; fileType: string; isVideo: boolean; url: string | null; sizeBytes: number; altText: string | null };

export type SocialPostView = {
  id: string;
  pillarId: string;
  title: string;
  notes: string | null;
  ownerId: string | null;
  ownerName: string | null;
  channels: SocialChannel[];
  postDate: string | null;
  /** "HH:MM" or null. */
  postTime: string | null;
  creativeMadeAt: string | null;
  postedAt: string | null;
  createdAt: string;
  /** The LinkedIn post text and first comment (S-local-126). */
  postText: string | null;
  firstComment: string | null;
  /** Sent to Buffer as a draft (S-local-126). */
  buffer: { postId: string; status: "draft" | "scheduled" | "sent" | "error" | "removed"; error: string | null; syncedAt: string | null } | null;
  linkedinUrl: string | null;
  /** How it was posted: through Buffer, or by a person on LinkedIn. */
  postedVia: "buffer" | "self" | null;
  stage: SocialStage;
  media: SocialMediaView[];
};

/** A posting slot (S-local-128): a day and a pillar. Open or filled is derived (rules/slots.ts). */
export type SocialSlotView = { id: string; date: string; pillarId: string };

/** The two views of /social: ?view=calendar, else the content pillars. */
export type SocialPageView = "pillars" | "calendar";

export type SocialBoardData = {
  pillars: SocialPillarView[];
  posts: SocialPostView[];
  /** Slots of active pillars, soonest first. */
  slots: SocialSlotView[];
  users: Array<{ id: string; name: string }>;
  meId: string;
  /** YYYY-MM-DD, India time. */
  today: string;
  year: number;
  month: number;
  /** BUFFER_ACCESS_TOKEN is set. */
  bufferReady: boolean;
  /** Archived ideas (not deleted), newest first, up to 200 (S-local-127). */
  archived: SocialArchivedView[];
};

export type SocialArchivedView = { id: string; title: string; pillarId: string; archivedAt: string; postDate: string | null; posted: boolean };

/** `notice`: a success the person should still read. */
export type SocialActionResult = { ok: boolean; message: string; id?: string; notice?: boolean };
