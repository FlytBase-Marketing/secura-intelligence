// Public, client-safe entry of the social module (S-local-124): vocab and pure rules.
// Server-only queries and the page panel live in ./server.ts (`@/modules/social/server`).
export * from "./rules/vocab";
export { asksForSchedule, stageAfterTick, stageOf, type StageInput } from "./rules/stage";
export { byTime, monthGrid, monthKey, onCalendar, parseMonth, shiftMonth, type CalendarDay, type CalendarPost } from "./rules/calendar";
export { boardColumns, type BoardColumn, type BoardPillar, type BoardPost } from "./rules/board";
export { MEDIA_EXTS, detectMedia, isVideoType, type MediaExt, type MediaKind } from "./rules/media";
