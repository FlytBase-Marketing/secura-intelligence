import type { SocialStage } from "./vocab";

// Stage of a post (S-local-124). Derived, never stored; mirrors set_social_post_stage in SQL:
// Posted if posted_at, else Creative made if creative_made_at, else Idea.

export type StageInput = { creativeMadeAt: string | null; postedAt: string | null };

export function stageOf(p: StageInput): SocialStage {
  if (p.postedAt) return "posted";
  if (p.creativeMadeAt) return "creative_made";
  return "idea";
}

/** The stage after ticking or unticking one of the two boxes on a card. */
export function stageAfterTick(current: SocialStage, box: "creative_made" | "posted", ticked: boolean): SocialStage {
  if (box === "posted") return ticked ? "posted" : "creative_made";
  if (ticked) return current === "idea" ? "creative_made" : current;
  return "idea";
}

/**
 * Ticking Creative made on a post with no date asks for the schedule (owner, 15 Dec 2026:
 * "as soon as … creative is made it should ask when to post").
 */
export function asksForSchedule(current: SocialStage, next: SocialStage, hasDate: boolean): boolean {
  return current === "idea" && next === "creative_made" && !hasDate;
}
