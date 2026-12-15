import type { PillarColor, SocialChannel, SocialStage } from "../rules/vocab";

export type SocialPillarView = { id: string; name: string; color: PillarColor; sortOrder: number; archivedAt: string | null };

export type SocialMediaView = { id: string; fileName: string; fileType: string; isVideo: boolean; url: string | null };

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
  stage: SocialStage;
  media: SocialMediaView[];
};

export type SocialBoardData = {
  pillars: SocialPillarView[];
  posts: SocialPostView[];
  users: Array<{ id: string; name: string }>;
  meId: string;
  /** YYYY-MM-DD (UTC). */
  today: string;
  year: number;
  month: number;
};

export type SocialActionResult = { ok: boolean; message: string; id?: string };
