// Client-safe public entry of the accounts module: rules, vocab, types.
// Server-only queries and page panels live in ./server.ts (`@/modules/accounts/server`).
export {
  DEFAULT_SCORING_PARAMS,
  LEVEL_OF_TYPE,
  scoreFitIntent,
  tierOf,
  type FitIntentInput,
  type FitIntentScore,
  type ScoreFact,
  type ScoreItem,
  type ScoringParams,
} from "./rules/fit-intent";
export {
  AGENCY_TYPES,
  PRIVATE_SECURITY_TYPES,
  isPrivateSecurityType,
  type PrivateSecurityType,
  suggestAgencyType,
  suggestAgencyTypes,
  type AgencyType,
  type AgencyTypeSuggestion,
} from "./rules/agency-type";
export { TRACKED_ACCOUNT_KINDS, isTrackedAccountKind, type TrackedAccountKind } from "@/shared/tracked-kinds";
export { canWriteField, pickSurvivor, type FieldCandidate } from "./rules/survivorship";
export {
  checkSuppression,
  defaultExpiry,
  emailHash,
  isRowActive,
  reasonExpires,
  DEFAULT_SUPPRESSION_PARAMS,
  SUPPRESSION_REASONS,
  type SuppressionCheck,
  type SuppressionReason,
  type SuppressionRow,
} from "./rules/suppression";
export { dockStanding } from "./server/dock-standing";
export {
  findDisagreements,
  type Disagreement,
  type DisagreementFact,
  type DisagreementInput,
  type DisagreementProof,
  type DisagreementSide,
} from "./rules/disagreements";
export type * from "./server/types";
export { ACCOUNT_KINDS, ACCOUNT_SORTS } from "./server/types";
export { AGENCY_TYPE_LABELS, KIND_LABELS } from "./ui/labels";
export {
  ANSWER_ORIGINS,
  REJECT_REASONS,
  REVIEW_QUESTIONS,
  VERIFIER_VERDICTS,
  agreedGroups,
  answerScalar,
  canonicalField,
  conflictingGroupKeys,
  draftFromGroup,
  groupAnswers,
  readAnswerDate,
  type AnswerGroup,
  type AnswerOrigin,
  type FactDraft,
  type RejectReason,
  type ReviewAnswer,
  type ReviewQuestion,
  type VerifierVerdict,
} from "./rules/answers";
export { RESEARCH_STATUSES } from "./server/types";
export { CLUSTER_STATUSES, clusterFacts, clusterSummary, type ClusterStatus, type FactCluster, type KnownFact } from "./rules/fact-clusters";
