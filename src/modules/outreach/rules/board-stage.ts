/**
 * The Outreach board's columns (S-local-123, the 25 Nov 2026 plan). One definition for the board, the move dialog and
 * the tests; SQL twin `outreach_set_stage` / `outreach_close_account` / `outreach_mark_sent`.
 * Order is the board order; Dead (= closed) sits off to the side. A person makes every move, except the first
 * outbound activity (Target list → Outreach sent), Close (→ Dead) and Reopen (Dead → Outreach sent or Target list).
 */
export const BOARD_STAGES = ["target", "sent", "replied", "meeting", "converted", "dead"] as const;
export type BoardStage = (typeof BOARD_STAGES)[number];

const ORDER: Record<Exclude<BoardStage, "dead">, number> = { target: 0, sent: 1, replied: 2, meeting: 3, converted: 4 };

export function isBoardStage(v: unknown): v is BoardStage {
  return typeof v === "string" && (BOARD_STAGES as readonly string[]).includes(v);
}

/** Moving back, or out of Dead, needs a reason. Into Dead goes through Close (its own reason list). */
export function moveNeedsReason(from: BoardStage, to: BoardStage): boolean {
  if (to === "dead" || from === "dead") return true;
  return ORDER[to] < ORDER[from];
}

/** Meeting set needs the meeting date. */
export function moveNeedsMeetingDate(to: BoardStage): boolean {
  return to === "meeting";
}

/** How a move is made: nothing to do, straight away, a dialog for a reason or date, or the Close dialog. */
export type MoveKind = "none" | "direct" | "ask" | "close";

export function moveKind(from: BoardStage, to: BoardStage): MoveKind {
  if (from === to) return to === "meeting" ? "ask" : "none";
  if (to === "dead") return "close";
  return moveNeedsReason(from, to) || moveNeedsMeetingDate(to) ? "ask" : "direct";
}
