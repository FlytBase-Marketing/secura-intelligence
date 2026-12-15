import "server-only";
// Server entry of the social module (S-local-124): queries and the page panel.
// Client code must import `@/modules/social` instead.
export { getSocialBoard } from "./server/queries";
export { SocialCalendarPanel } from "./server/panels";
export type { SocialBoardData, SocialPillarView, SocialPostView } from "./server/types";
export { runBufferSync, BUFFER_SYNC_JOB } from "./server/buffer-sync";
