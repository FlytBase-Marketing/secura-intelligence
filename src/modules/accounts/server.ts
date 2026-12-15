// Server-only public entry of the accounts module (queries, page panels).
// Client code must import `@/modules/accounts` instead.
import "server-only";

export {
  getAccount,
  getAccountClaims,
  getAccountCore,
  getAccountPeople,
  getAccountRelations,
  getDockStanding,
  listAccountCountries,
  listAccounts,
  getAccountOverview,
  parseAccountListParams,
  MAX_PAGE_SIZE,
  type AccountLookup,
} from "./server/queries";
export { AccountNotFound } from "./ui/skeletons";
export {
  loadScoringRules,
  refreshAllScores,
  refreshScore,
  refreshScoreWith,
  scoreAllAccountsJob,
  scoreAccountsWith,
  type RefreshScoreResult,
  type ScoreRunResult,
} from "./server/scoring";
export { recheckAllScoresAction, recheckScoreAction, setWayInAction, type ScoreActionResult } from "./server/score-actions";
export { ScoresSettingsPanel } from "./ui/panels";
export {
  searchParentCandidatesAction,
  setParentAction,
  type ParentActionResult,
  type ParentCandidate,
} from "./server/parent-actions";
export { getAgencyReview, listReviewQueue, REVIEW_QUEUE_PAGE_SIZE } from "./server/review";
export { getAccountFactGroups, type AccountFactGroups, type FactGroupView } from "./server/fact-groups";
export { acceptFactGroupAction, addFactGroupAsProofAction, type FactGroupActionResult } from "./server/fact-group-actions";
export type {
  AgencyReviewLookup,
  AgencyReviewView,
  ReviewQueuePage,
  ReviewQueueRow,
} from "./server/review-types";
export {
  acceptAllAgreedAction,
  acceptAnswerGroupAction,
  rejectAnswerGroupAction,
  setResearchStatusAction,
  type ReviewActionResult,
} from "./server/review-actions";
export { AgencyReviewPanel } from "./ui/review/panel";
export { AgencyReviewSkeleton } from "./ui/review/skeleton";
export { PageFindingsCard, PageFindingsPanel } from "./ui/review/page-findings-card";
export { getPageFindings, type PageFindings, type PageFactRow } from "./server/page-findings";
// V7-2 (owner decision 18): Accounts list, Account record tabs, the Kundli document, CSV export.
export { AccountsListV7Panel, AccountRecordPanel, KundliDocumentPanel, type AccountTab } from "./server/v7-panels";
export { accountsCsv } from "./server/export-csv";
export { accountViewCounts, dockAccountIds } from "./server/queries";
export { getKundliStatus, type KundliStatus } from "./server/v7-queries";
export { getApproachableContacts, getDockSummaries } from "./server/v7-queries";
export { DockAtAccountCell } from "./server/v7-panels";
// The account History tab's audit rows, read by the Researcher (get_history).
export { getAccountHistory, type HistoryRow } from "./server/v7-queries";
// S-local-51 (owner decision 23): the shared accept path, the Auto-accept job's plan, Added automatically.
export {
  acceptGroupWith,
  planAccountFacts,
  pageTextWith,
  type AcceptDb,
  type AcceptResult,
  type AccountPlan,
  type PlannedGroup,
} from "./server/accept-core";
export {
  getPendingAutoAccept,
  getPendingAutoQualified,
  listAccountsWithPendingBatches,
  listAutoAcceptAccounts,
  type PendingAutoQualified,
  type PendingReviewRow,
  AUTO_ACCEPT_ITEM_KINDS,
  type AccountWithPendingBatches,
  type AutoAcceptBatch,
  type AutoAcceptItem,
  type AutoAcceptItemKind,
  type AutoAcceptReviewState,
} from "./server/auto-accept-queries";
export {
  keepAllAutoAcceptAction,
  keepAutoAcceptBatchAction,
  keepAutoAcceptItemAction,
  undoAutoAcceptBatchAction,
  undoAllAutoAcceptAction,
  undoAutoAcceptItemAction,
  type AutoAcceptActionResult,
} from "./server/auto-accept-actions";
export { AddedAutomaticallyCard, AddedAutomaticallyTable } from "./server/auto-accept-panels";
export { AutoQualifiedLine } from "./ui/auto-accept";
// Owner decision 31 (S-local-112): SSP research and account status.
export { SspAccountsPanel } from "./server/ssp-panels";
export { getSspDetail, listSspRows, REVIEW_STATUSES, EVIDENCE_LEVELS, type SspRow, type SspDetail, type ReviewStatus, type EvidenceLevel } from "./server/ssp-queries";
export { setAccountReviewStatusAction } from "./server/ssp-actions";
