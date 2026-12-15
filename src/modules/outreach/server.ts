// Server-only public entry of the outreach module (owner decision 32).
import "server-only";

export { getGdprSignoff, type GdprSignoff } from "./server/compliance";
export { ComplianceSettingsPanel } from "./ui/compliance-panel";
export { AccountOutreachHeaderAction, AccountOutreachTab, OutreachAccountsPanel, OutreachBoardPanel, OutreachMapPanel, OutreachTasksPanel } from "./server/panels";
export { getOutreachBoard, isInOutreach, todayIn } from "./server/queries";
export { OutreachActivityPanel, outreachActivityCsv } from "./server/activity";
export { outreachAccountReport, outreachReport, type OutreachReportRow } from "./server/report";
export { gmailCallback, gmailConnect } from "./server/gmail/oauth";
export { runGmailSync, GMAIL_SYNC_JOB } from "./server/gmail/sync";
export { EmailSettingsPanel } from "./server/gmail-panels";
