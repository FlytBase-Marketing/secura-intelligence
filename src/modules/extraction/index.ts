// Public entry of the extraction module. Other modules and routes import only this.
export * from "./rules/vocab";
export {
  checkQuote,
  normalizeForMatch,
  type NormalizedText,
  type QuoteCheckInput,
  type QuoteCheckResult,
} from "./rules/quote-check";
export {
  CITED_LINE_MAX_WORDS,
  CITED_SECTION_MAX,
  CITED_SECTIONS,
  CITED_DROP_REASONS,
  citedLinesPromptRules,
  oneFact,
  validateCitedLines,
  type CitedLine,
  type CitedLinesInput,
  type CitedLinesLimits,
  type CitedLinesResult,
  type CitedSection,
  type CodeDisagreement,
  type DroppedLine,
} from "./rules/cited-lines";
export {
  allowedPrecisions,
  dateAtPrecision,
  foldForMatch,
  isRelativeDateWords,
  NO_DATE_WORDS,
  parseStatedDate,
  statedDateMatches,
  valueInWords,
  type GroundedKind,
  type NoStatedDateReason,
  type StatedDate,
  type StatedDatePrecision,
  type StatedDateResult,
} from "./rules/grounding";
export {
  ANSWER_CHAMPION_ROLES,
  ANSWER_FIELDS,
  ANSWER_FILE_MAX_BYTES,
  ANSWER_FILE_MAX_SETS,
  ANSWER_PROOF_TYPES,
  ANSWER_QUESTIONS,
  ANSWER_STAGES,
  CHOSEN_FIELDS,
  PAGE_PUBLISHERS,
  answerFileSchema,
  answerRowSchema,
  answerSetJsonSchema,
  answerSetSchema,
  type AnswerQuestion,
  type AnswerRow,
  type AnswerSet,
  type PagePublisher,
} from "./rules/answer-schema";
export {
  ANSWER_REJECT_REASONS,
  ANSWER_REJECT_WORDS,
  answerSetUrls,
  checkAnswerSet,
  parseProofQuoteParams,
  type AnswerCheckResult,
  type ProofQuoteParams,
  type AnswerRejectReason,
  type CheckedAnswer,
  type RejectedAnswer,
} from "./rules/answer-check";
export { decideDockCount, normaliseDockCounts, readCount, type DockCountBasis, type DockCountChange, type DockCountDecision } from "./rules/dock-counts";
export { notAgencyKind, type NotAgencyKind, type NotAgencyVerdict } from "./rules/not-agency";
export {
  READER_JSON_SCHEMA,
  VERIFIER_JSON_SCHEMA,
  VERIFIER_JSON_SCHEMA_V2,
  readerAgencyToAnswerSet,
  readerOutputSchema,
  verifierOutputSchema,
  type ReaderAgency,
  type ReaderOutput,
  type VerifierOutput,
} from "./rules/reader-output";
export { ReadWithAiButton } from "./ui/read-with-ai-button";
// Owner decision 29: every screen in English, translated in the browser by Chrome's built-in Translator.
// The components live in @/shared/ui/english (any module can use them); re-exported for existing imports.
export { EnglishText, PageEnglishStatus, QuoteText, QuoteTranslate, usePageEnglish, type PageEnglishState } from "@/shared/ui/english";
export type * from "./server/types";
export { RESEARCH_TOOLS, PLAYBOOKS, PLAYBOOK_WORDS, researchStepSchema, agentCapsSchema, agentStopReason, availableTools, discoveryCapsSchema, askPlanSchema, type ResearchTool, type Playbook, type ResearchStep, type AgentCaps, type AgentUsage, type DiscoveryCaps, type AskPlan } from "./rules/research-step";
export { checkKundliDoc, citedPageIds, stripCrmLines, quotedPassages, KUNDLI_CITE, type KundliCheck, type KundliPage, type CrmStrip } from "./rules/kundli-doc";
export { countryFromUrl } from "./rules/country-from-url";
// S-local-51 (owner decision 23): Auto-accept rules (pure).
export {
  factEligibility,
  dockRowsProblem,
  AUTO_ACCEPT_POLICY,
  contactStatusEligibility,
  jobCheckFromPage,
  nameAutoLink,
  looksLikeDock,
  isGenericAgencyName,
  undoRatePause,
  NAME_LINK_MIN,
  CONTACT_STATUSES_AUTO,
  type AutoAcceptSkip,
  type AutoAcceptPolicy,
  type Eligibility,
  type FactCandidate,
  type NameCandidate,
  type NameDecision,
  type ReviewedBatch,
  type UndoPauseDecision,
  type UndoPauseParams,
} from "./rules/auto-accept";
export {
  matchHeadTitle,
  suggestContactStatus,
  spokeAtDroneEvent,
  showsDroneWork,
  jobCheckFact,
  jobNeedsCheck,
  contactStatusRank,
  SPEAKER_MONTHS,
  type StatusFact,
  type StatusSuggestion,
  type StatusSkip,
} from "./rules/contact-status-rule";
export { stageGuard, namesDrone, autoAcceptDateProblem, type StageGuardRefusal, type StageGuardResult, type StageKind, type DateRefusal } from "./rules/stage-guard";
export { moneyGuard, namesDroneForMoney, isTenderRegisterUrl, DRONE_CPV_CODES, type MoneyGuardRefusal, type MoneyGuardResult, type MoneyNotice } from "./rules/money-guard";
export { rotationOrder, isFresh, type QueueCandidate, type Look, type LookOutcome } from "./rules/auto-accept-queue";
export {
  VERIFIER_REASONS,
  VERIFIER_V2_FROM_VERSION,
  identityLines,
  verifierUserMessage,
  verifierVerdictsV2Schema,
  type AgencyIdentity,
  type VerifierProposal,
  type VerifierReason,
  type VerifierVerdictV2,
} from "./rules/verifier-input";
