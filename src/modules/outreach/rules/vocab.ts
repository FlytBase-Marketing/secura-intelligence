/**
 * Closed lists of the outreach tracker (S-local-121). The SQL CHECK lists are the same; screen words come from
 * src/shared/ui/words.ts (owner rule: no invented labels).
 */
export const TOUCH_CHANNELS = ["email", "linkedin", "call", "meeting", "event", "other"] as const;
export const TOUCH_DIRECTIONS = ["out", "in"] as const;
export const TOUCH_OUTCOMES = ["no_reply", "replied", "meeting_booked", "bounced", "not_interested"] as const;
export const CLOSE_REASONS = ["not_interested", "no_response", "not_a_fit", "other"] as const;
export const ROUTE_TYPES = ["reseller", "works_with", "integrator", "partner"] as const;
export const OUTREACH_SOURCES = ["ui", "ai_agent"] as const;

export type CloseReason = (typeof CLOSE_REASONS)[number];
export type RouteType = (typeof ROUTE_TYPES)[number];
export type OutreachSource = (typeof OUTREACH_SOURCES)[number];
