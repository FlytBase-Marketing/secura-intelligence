// Public entry of the outreach module (owner decision 32, S-local-121): client-safe rules only.
// Server reads, actions and panels live in `@/modules/outreach/server`.
export * from "./rules/eu-eea";
export * from "./rules/status";
export * from "./rules/account-type";
export * from "./rules/send-guard";
export * from "./rules/vocab";
export { recordGdprSignoffAction } from "./server/compliance-actions";
export type { ComplianceActionResult } from "./server/compliance-actions";
export { AddToOutreachButton } from "./ui/outreach-actions";
export * from "./rules/board-stage";
