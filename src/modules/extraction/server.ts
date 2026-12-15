// Server-only public entry of the extraction module (P10a): the provider,
// the page reader, the second reader, the worker, settings. Client code
// imports `@/modules/extraction` instead.
import "server-only";

export { aiProviderConfig, chatJson, modelFor, AiOffError, AiCallError, type AiProviderConfig, type AiJsonResult, type AiStep } from "./server/provider";
export { readPage, type ReadPageResult } from "./server/reader";
export { verifyPage, type VerifyPageResult } from "./server/verifier";
export { readAndVerify, type ReadAndVerifyResult } from "./server/read-and-verify";
export { judgeRelevance, type RelevanceVerdict } from "./server/relevance";
export { runResearch, playbookText, isPlaybook, type ResearchTools, type ResearchContext, type ResearchRunResult, type ToolResult } from "./server/research/agent";
export { runDiscovery, loadDiscoveryCaps, type DiscoveryCountry, type DiscoveryTools, type DiscoveryResult } from "./server/research/discovery";
export { parseAsk } from "./server/research/ask";
export { translatePage, type TranslateResult } from "./server/translate";
export { runExtractJob, loadAiBudget, loadAiUsage, AI_EXTRACT_JOB, type ExtractJobResult } from "./server/worker";
export { livePrompt, promptFile } from "./server/prompts";
export { beginRun, finishRun, type DroppedRow } from "./server/runs";
export { readSnapshot, type Db } from "./server/db";
export { getAiRuns, getAiSettings, STEP_WORDS } from "./server/queries";
export {
  createPromptVersionAction,
  markPromptReviewedAction,
  readPageWithAiAction,
  resolveAiAlertAction,
  retirePromptVersionAction,
  runExtractNowAction,
  setAiSwitchAction,
  setPromptLiveAction,
} from "./server/actions";
export { AiFeaturesPanel, AiLogsPanel, AiMonitoringPanel, AiPromptsPanel } from "./ui/panels";
// S-local-51 (owner decision 23): the Auto-accept job.
export { runAutoAcceptJob, AUTO_ACCEPT_JOB, AUTO_ACCEPT_EMAIL, AUTO_ACCEPT_SWITCHES, type AutoAcceptJobOptions, type AutoAcceptJobResult, type AutoAcceptAccountReport } from "./server/auto-accept";
export { planContactStatuses, type ContactStatusPlan, type ContactStatusPlanItem, type SimulatedFact } from "./server/contact-status-plan";
export { planEventFacts, simulatedFactsOf, writeEventFact, eventGroupKey, type EventFactItem, type EventFactPlanResult } from "./server/event-facts";
export { runAiQualityJob, runDriftJob, AI_QUALITY_JOB, AI_DRIFT_JOB, type QualityJobResult } from "./server/quality";
// V7-10 AI text fields (S-local-43): writer, job, screen getters, Write now.
export { writeAiText, buildInput, callTextModel, type WriteTextResult } from "./server/ai-text/generate";
export { runAiTextJob, AI_TEXT_JOB, type AiTextJobResult } from "./server/ai-text/job";
export { getEnglish, runTextTranslateJob, textHash, TEXT_TRANSLATE_JOB, type TextTranslateResult } from "./server/text-translations";
export {
  getAccountBriefText,
  getSignalSummaries,
  getSignalSummaryText,
  getContactSummaryText,
  getCountrySummaryText,
  getEventWhyGo,
  getEventSynopses,
  type EventSynopsisText,
  type AccountBriefText,
  type CountrySummaryText,
} from "./server/ai-text/read";
export { writeAiTextNowAction } from "./server/ai-text/actions";
export { WriteNowButton } from "./ui/write-now-button";
export { agencyIdentities } from "./server/verifier-identity";
