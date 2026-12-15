import { stageOf, type StageInput } from "./stage";

// Ideas by content pillar (S-local-124): one column per active pillar. Open posts (Idea, Creative made)
// on top, soonest post date first, undated last, then oldest first; Posted folded at the bottom, newest first.

export type BoardPost = StageInput & { id: string; pillarId: string; postDate: string | null; postTime: string | null; createdAt: string };
export type BoardPillar = { id: string; sortOrder: number; archivedAt: string | null };

export type BoardColumn<P, T> = { pillar: P; open: T[]; posted: T[] };

function openOrder(a: BoardPost, b: BoardPost): number {
  const ad = a.postDate ?? "9999-12-31";
  const bd = b.postDate ?? "9999-12-31";
  if (ad !== bd) return ad < bd ? -1 : 1;
  const at = a.postTime ?? "99:99";
  const bt = b.postTime ?? "99:99";
  if (at !== bt) return at < bt ? -1 : 1;
  return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
}

function postedOrder(a: BoardPost, b: BoardPost): number {
  const ad = `${a.postDate ?? ""} ${a.postTime ?? ""}`;
  const bd = `${b.postDate ?? ""} ${b.postTime ?? ""}`;
  return ad < bd ? 1 : ad > bd ? -1 : 0;
}

export function boardColumns<P extends BoardPillar, T extends BoardPost>(pillars: readonly P[], posts: readonly T[]): BoardColumn<P, T>[] {
  return [...pillars]
    .filter((p) => p.archivedAt === null)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((pillar) => {
      const mine = posts.filter((p) => p.pillarId === pillar.id);
      return {
        pillar,
        open: mine.filter((p) => stageOf(p) !== "posted").sort(openOrder),
        posted: mine.filter((p) => stageOf(p) === "posted").sort(postedOrder),
      };
    });
}
