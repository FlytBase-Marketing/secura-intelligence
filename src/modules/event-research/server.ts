import "server-only";
// Server entry of the event-research module: the page panels. The events database client stays inside the module.
export { EventResearchListPanel, EventResearchRecordPanel } from "./server/panels";
export { EventResearchHome, EventResearchEventPanel } from "./server/event-panels";
export { eventsDbConfigured } from "./server/client";
