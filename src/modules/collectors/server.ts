// Server-only public entry of the collectors module (P9b): the feed tools, the
// runner and scheduler, reads, actions and page panels. Client code imports
// `@/modules/collectors` instead.
import "server-only";

export { runFeed, type FeedRunResult, type RunFeedOptions } from "./server/runner";
export { runDueFeeds } from "./server/scheduler";
export { ensureAccountWatches, ensureSiteWatches, ensureCountryNewsFeeds, ensureRegisterFeeds } from "./server/watches";
// Owner decision 20 (12 Nov 2026): the radar (scheduled searching of every account); the worker is scripts/radar/worker.mts.
export { RADAR_LANES, RADAR_JOB, loadRadarParams, applyRadarPace, radarDueLists, runRadarFeed, radarHeartbeat, getScheduledJobs, type RadarLane, type DueFeed, type ScheduledJobsView } from "./server/radar";
export { newsSearch, resolveGoogleNewsLink } from "./server/google-news";
export { tenderSearchTed } from "./server/ted";
export { openAndSave, saveRendered, backfillRegisterExtras, type SaveContext, type SaveOutcome } from "./server/save";
export { savePastedPage } from "./server/save-pasted";
export { getFeedsPage, getFeed, getAccountWatch, listWatches } from "./server/queries";
export * from "./server/actions";
export { ResearchPanel, FeedPanel, AccountWatchPanel, AccountResearchPanel, RegistersPanel } from "./server/panels";
export { listRegisters, type RegisterView } from "./server/registers";
export { researchAccount, researchDueAgencies, researcherWebTools, type ResearcherWebTools, listResearchRuns, getAccountResearch, planResearch, discoverCountries, type ResearchRunRow, type ResearchStepRow, type AccountResearchView, type UnlinkedName, type AskResult } from "./server/research";
export type * from "./server/types";
// V7-7 (S-local-40): Settings › Research sources tree and Add source; Review queue › Processing errors.
export { addSourceAction, runSourceNowFormAction, setSourceEnabledFormAction, setAllResearchFormAction, retryUnreadablePagesAction, type SourceActionResult } from "./server/source-actions";
export { getSourceTree, listUnreadableBySource, type SourceTree, type SourceLevelRow, type SourceFeedRow, type UnreadableSource } from "./server/source-tree";
export { SourcesSettingsView, AddSourceView } from "./ui/sources-v7"; // V7-7
