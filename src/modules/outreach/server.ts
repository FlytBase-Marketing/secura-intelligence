// Server-only public entry of the outreach module (owner decision 32).
import "server-only";

export { getGdprSignoff, type GdprSignoff } from "./server/compliance";
export { ComplianceSettingsPanel } from "./ui/compliance-panel";
export { AccountOutreachHeaderAction, AccountOutreachTab, OutreachAccountsPanel, OutreachBoardPanel, OutreachTasksPanel } from "./server/panels";
export { getOutreachBoard, isInOutreach, todayIn } from "./server/queries";
