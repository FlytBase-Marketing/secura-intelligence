// Social Calendar vocab (S-local-124). Every list must match the DB CHECK lists exactly (parity test).

export const SOCIAL_STAGES = ["idea", "creative_made", "posted"] as const;
export type SocialStage = (typeof SOCIAL_STAGES)[number];

export const SOCIAL_CHANNELS = ["linkedin", "x", "instagram", "facebook", "youtube", "tiktok"] as const;
export type SocialChannel = (typeof SOCIAL_CHANNELS)[number];

/** Pillar colours: palette keys stored in `social_pillar.color`; the hex values live in the module's CSS. */
export const PILLAR_COLORS = ["indigo", "blue", "teal", "orange", "purple", "red", "amber", "green", "cyan", "pink", "slate"] as const;
export type PillarColor = (typeof PILLAR_COLORS)[number];

/** Creative uploads: up to 100 MB a file (matches the `size_bytes` CHECK). */
export const SOCIAL_MEDIA_MAX_BYTES = 100 * 1024 * 1024;

export function isSocialChannel(v: string): v is SocialChannel {
  return (SOCIAL_CHANNELS as readonly string[]).includes(v);
}

/** The first colour no active pillar uses yet (the Add pillar dialog's default). */
export function nextFreeColor(used: readonly string[]): PillarColor {
  return PILLAR_COLORS.find((c) => !used.includes(c)) ?? PILLAR_COLORS[0];
}
