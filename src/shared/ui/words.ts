/**
 * Words on screen (owner decision, 30 Oct 2026: plain English everywhere).
 *
 * The code, database and docs keep their technical names (claim, evidence,
 * mention, tier…). Every user-visible label comes from here, so the screens
 * stay consistent and nobody sees rule numbers, FR ids, phase names or
 * internal codes. See docs/design.md › "Words on screen".
 */

/** Nouns used across the app. */
export const WORDS = {
  claim: "fact",
  claims: "facts",
  Claim: "Fact",
  Claims: "Facts",
  evidence: "proof",
  Evidence: "Proof",
  mention: "name",
  mentions: "names",
  resolve: "match",
  Resolve: "Match",
  triage: "follow-up",
  Triage: "Follow-up",
  override: "set by hand",
  snapshot: "saved text",
  sourceItem: "saved page",
  sourceItems: "saved pages",
  origin: "original page",
} as const;

/** Confidence labels (rule 9.2) and what each means in one line. */
export const CONFIDENCE_WORDS = {
  verified: { label: "Verified", hint: "Backed by the agency's own source, or by two independent trusted sources." },
  likely: { label: "Likely", hint: "One trusted source so far. One more independent source makes it verified." },
  single_weak_source: { label: "Single weak source", hint: "Only weak sources so far. Find the agency's own page or trusted press." },
  sources_disagree: { label: "Sources disagree", hint: "A source as strong as the best support says otherwise. Decide on the fact page." },
} as const satisfies Record<"verified" | "likely" | "single_weak_source" | "sources_disagree", { label: string; hint: string }>;

export const DISPUTED_WORDS = {
  label: "A weaker source disagrees",
  hint: "A less reliable source says otherwise. The fact still stands; both quotes are shown side by side.",
} as const;

export const MANUAL_WORDS = { label: "Set by hand", hint: "An approver set this, not the sources." } as const;

/** DFR stages (rule 9.3) in plain words. The technical name is kept for tooltips. */
export const STAGE_WORDS = {
  intent: { label: "Thinking about it", technical: "Intent" },
  pilot: { label: "Testing (pilot)", technical: "Pilot" },
  procurement: { label: "Buying", technical: "Procurement" },
  deployed: { label: "Using it", technical: "Deployed" },
  expanded: { label: "Expanding", technical: "Expanded" },
  ended: { label: "Stopped", technical: "Ended" },
} as const satisfies Record<"intent" | "pilot" | "procurement" | "deployed" | "expanded" | "ended", { label: string; technical: string }>;

/** Source tiers (rule 9.1) as the reader thinks of them. */
export const TIER_WORDS = {
  primary: { label: "Agency's own source", hint: "The agency's site or press release, a tender portal, a regulator, council minutes." },
  strong: { label: "Trusted press", hint: "Established news or trade press with a named author; a DJI partner case study." },
  weak: { label: "Weak source", hint: "Blogs, aggregators, vendor marketing, forums. A lead to check, never proof on its own." },
} as const satisfies Record<"primary" | "strong" | "weak", { label: string; hint: string }>;

/** "Who published this?" — the one question asked when saving a page. */
export const PUBLISHER_CHOICES = [
  { value: "agency", label: "The agency itself", hint: "Its own website, press release or official document.", tier: "primary", isPrimaryPublisher: true },
  { value: "press", label: "News or trade press", hint: "A newspaper, trade magazine or a DJI partner case study.", tier: "strong", isPrimaryPublisher: false },
  { value: "weak", label: "Blog, vendor or forum", hint: "Anything less reliable. Useful as a lead; counts like a news article.", tier: "strong", isPrimaryPublisher: false }, // S-local-81: saved as Strong
] as const;
export type PublisherChoice = (typeof PUBLISHER_CHOICES)[number]["value"];

/** Evidence stance. */
export const STANCE_WORDS = {
  supports: { label: "Agrees", verb: "agrees with" },
  contradicts: { label: "Disagrees", verb: "disagrees with" },
} as const;

/** Copy / translation / summary of another page. */
export const DERIVATION_WORDS = {
  copy: "Copy of another page",
  translation: "Translation of another page",
  summary: "Summary of another page",
} as const;

/** Mention kinds and their resolution states. */
export const NAME_KIND_WORDS = {
  account: "Organisation",
  person: "Person",
  event: "Event",
} as const;

export const NAME_STATUS_WORDS = {
  proposed: "Not matched yet",
  review: "Needs a match",
  auto_linked: "Matched automatically",
  linked: "Matched",
  created: "Added as new",
  dismissed: "Not relevant",
} as const;

/** Fact (claim) follow-up status. */
export const FACT_STATUS_WORDS = {
  new: "Not checked yet",
  reviewed: "Checked",
  archived: "Set aside",
} as const;

/**
 * A name-similarity score (0–1) in match-review words (Informatica / Talend match review; thresholds from
 * CLAUDE.md › Matching: 0.6 or more a candidate, 0.4–0.6 review). The raw score never shows (design.md §7).
 */
export function matchStrength(score: number): string {
  return score >= 0.6 ? "Strong match" : score >= 0.4 ? "Possible match" : "Weak match";
}

/** The same words in lower case for a sentence, e.g. "(strong match)". */
export function alikePercent(score: number): string {
  return matchStrength(score).toLowerCase();
}

/**
 * What a card says in its own place right after you finish it, before it
 * fades away (To do inbox). Short, past tense, names the thing.
 */
export const DONE_WORDS = {
  factChecked: "Marked as checked.",
  factSetAside: "Set aside as not relevant.",
  nameMatched: (name: string, target: string) => `Matched “${name}” to ${target}.`,
  nameNotRelevant: (name: string) => `Got it. “${name}” is marked not relevant.`,
} as const;

/** Seniority levels (P6a rank ladders, ≈ Dock Radar CXO / BU head / Operational). */
export const LEVEL_WORDS = {
  agency_head: { label: "Agency head", hint: "Runs the whole agency: chief, commissioner, director-general." },
  command_staff: { label: "Command staff", hint: "Senior leadership under the head: deputy chiefs, commanders, colonels." },
  unit_lead: { label: "Unit lead", hint: "Leads a unit or team: captains, lieutenants, unit heads." },
  operator: { label: "Operator", hint: "Does the work: officers, pilots, technicians, firefighters." },
  civilian: { label: "Civilian staff", hint: "Non-sworn staff: analysts, IT, procurement, communications." },
} as const satisfies Record<"agency_head" | "command_staff" | "unit_lead" | "operator" | "civilian", { label: string; hint: string }>;

/** Where a seniority level came from. */
export const LEVEL_SOURCE_WORDS = {
  ladder: "From the country's rank list",
  title_pattern: "Guessed from the job title",
  manual: "Set by hand",
} as const;

/** Champion status ladder in plain words. */
export const CHAMPION_STATUS_WORDS = {
  candidate: { label: "Possible champion", hint: "A proven fact shows they work on the drone program." },
  engaged: { label: "In touch", hint: "They have replied or met us." },
  champion: { label: "Champion", hint: "An approver confirmed they push for us inside the agency." },
  lost: { label: "No longer a champion", hint: "They said no or left the role." },
} as const satisfies Record<"candidate" | "engaged" | "champion" | "lost", { label: string; hint: string }>;

/** Their part in the drone program. */
export const PROGRAM_ROLE_WORDS = {
  researching: "Looking into drones",
  evaluating: "Testing or comparing drones",
  running: "Runs the drone program",
} as const;

/** Buying roles in sales words (owner, 30 Oct 2026: MEDDICC-style). DB values stay PRD 9.6. */
export const BUYING_ROLE_WORDS = {
  champion: { label: "Internal advocate", hint: "Has a say in the decision and sells Secura inside the agency." },
  coach: { label: "Coach", hint: "Gives us inside information (budget timing, who decides) but won't push for us." },
  influencer: { label: "Influencer", hint: "Shapes opinion from the side: consultant, integrator, association leader." },
  economic_buyer: { label: "Economic buyer", hint: "Signs off the budget." },
  user: { label: "End user", hint: "Flies the drones every day; may have no say in buying." },
} as const satisfies Record<"champion" | "coach" | "influencer" | "economic_buyer" | "user", { label: string; hint: string }>;

/** The "?" explainer next to every Buying role field. */
export const BUYING_ROLE_HELP = {
  title: "Buying roles",
  intro: "The part this person plays when their agency decides to buy. “Internal advocate” is not the same as the Champion status.",
  items: Object.values(BUYING_ROLE_WORDS),
} as const;

export const EMAIL_STATUS_WORDS = {
  valid: "Works",
  risky: "Not checked",
  bounced: "Bounced",
} as const;

export const APPEARANCE_ROLE_WORDS = {
  speaker: "Speaker",
  panellist: "Panellist",
  attendee: "Attendee",
  exhibitor: "Exhibitor",
  organiser: "Organiser",
} as const;

/** Champion profile sections (the per-person view of accepted facts). */
export const PROFILE_ITEM_WORDS = {
  person_role: "Role",
  "kundali.statement": "Said in public",
  "kundali.past_work": "Past work",
  "kundali.team": "Team",
  "kundali.network_path": "Warm introductions", // § 2b
  appearance: "Events",
  membership: "Communities",
} as const;

/** P6a confirmations shown in place. */
export const PEOPLE_DONE_WORDS = {
  emailAdded: "Email added.",
  jobVerified: (day: string | null) => (day ? `Role last confirmed: ${day}.` : "Role confirmed."),
  jobEnded: "Job ended. Their champion record here is now closed.",
  moved: (org: string) => `Moved to ${org}. Their old job stays in the history.`,
  levelSet: "Level set by hand.",
  championCreated: (name: string) => `${name} is now a possible champion.`,
  championPromoted: (name: string) => `${name} is now a champion.`,
  championLost: "Marked as no longer a champion.",
  appearanceAdded: "Event added.",
  membershipAdded: "Community added.",
  ladderSaved: "Rank list saved as a draft.",
  ladderApproved: "Rank list approved. Levels are being updated.",
} as const;

/** Sources that are not web pages (S-local-11): what to show instead of a link. */
export const CAPTURE_WORDS = {
  pasted_text: "Pasted text",
  file: "Uploaded file",
  team_note: "Our team's note",
  crm: "Argus CRM",
  // Decision 24: a photo or a video's key frames read from a saved page (Zotero item types Image / Video).
  image: "Image",
  video: "Video",
} as const;

/**
 * For an internal source address (`secura://<kind>/<hash>`) the plain label,
 * e.g. "Our team's note"; null for a real web address (show a link).
 */
export function internalSourceLabel(url: string | null | undefined): string | null {
  const m = /^secura:\/\/([a-z_-]+)\//.exec(url ?? "");
  if (!m) return null;
  const kind = (m[1] ?? "").replace(/-/g, "_");
  return CAPTURE_WORDS[kind as keyof typeof CAPTURE_WORDS] ?? CRM_RECORD_CAPTURE_WORDS[kind as keyof typeof CRM_RECORD_CAPTURE_WORDS] ?? "Saved text";
}

/**
 * S-local-82 (owner decision 19 Nov 2026): FlytForce calls and notes, `secura://crm-call|crm-note/<record id>`.
 * Standard CRM activity types (Salesforce Activity "Call"; HubSpot activity types Call and Note).
 */
export const CRM_RECORD_CAPTURE_WORDS = {
  crm_call: "Call",
  crm_note: "Note",
} as const;

/**
 * Account score (owner decision 25, rule 9.7 v2): Fit and Intent, 0–100 each (HubSpot "Fit" and 6sense / Demandbase
 * "Intent"); tiers as in account-based marketing.
 */
export const SCORE_WORDS = {
  fit: { label: "Fit", hint: "Who the account is: segment, national / regional / local, country priority and a proven drone programme. 0–100." },
  intent: { label: "Intent", hint: "How close it is to buying: DJI dock, dock tender, pilot or procurement, grant, permit, a champion. Recent, verified signals count most. 0–100." },
} as const;

export const ACCOUNT_TIER_WORDS = {
  1: { label: "Tier 1", hint: "High Fit and high Intent. Can become a lead." },
  2: { label: "Tier 2", hint: "High Intent, or high Fit with some Intent. Can become a lead." },
  3: { label: "Tier 3", hint: "Neither yet. Not a lead; cannot be qualified." },
} as const;

/**
 * The account Overview's Score card (remediation plan Phase 5 item 2). "Score", "Fit" and "Intent": HubSpot (Lead
 * score, Fit), 6sense / Demandbase (Fit and Intent). "Re-check score" and "Set by hand" are this app's existing words
 * (Settings › Scoring, the precedence ladder in CLAUDE.md). "Reason" and "Save": standard form words.
 */
export const SCORE_CARD_WORDS = {
  title: "Score",
  of100: (n: number) => `${n} / 100`,
  notScored: "Not scored yet",
  lastScored: (day: string) => `Last scored ${day}`,
  cutoff: (n: number, intentAboveWithFit = 0) =>
    intentAboveWithFit < 0
      ? `Tier 1 when Fit and Intent are both ${n} or more, Tier 2 when one of them is, Tier 3 when neither is.`
      : `Tier 1 when Fit and Intent are both ${n} or more. Tier 2 when Intent is ${n} or more, or Fit is ${n} or more and Intent is above ${intentAboveWithFit}. Tier 3 otherwise.`,
  noReasons: "No reasons recorded yet. Re-check score works them out from the accepted facts.",
  noSignals: "No buying signal yet.",
  recheck: "Re-check score",
  setByHand: "Set by hand",
  setByLine: (by: string | null, day: string | null) => `Set by hand${by ? ` by ${by}` : ""}${day ? ` on ${day}` : ""}`,
  computed: (tier: number | null) => (tier ? `Computed: Tier ${tier}` : "Computed: not scored yet"),
  modalTitle: "Set tier by hand",
  modalBody: "A tier set by hand stays until a person changes it. Scoring keeps working out Fit and Intent but never changes this tier.",
  tierLabel: "Tier",
  computedOption: (tier: number | null) => (tier ? `Computed tier (Tier ${tier})` : "Computed tier"),
  reasonLabel: "Reason",
  save: "Save",
  reasonNeeded: "Give a reason of at least 3 characters.",
  notAllowed: "Only an approver or admin can set the tier by hand.",
  setDone: (tier: number) => `Tier set by hand to Tier ${tier}.`,
  resetDone: "Tier is back to the computed tier.",
} as const;

/** Blocking (owner decision 6). */
export const BLOCK_STRENGTH_WORDS = {
  block: { label: "Blocked", action: "Block", hint: "If it comes back (a new page, an import, AI) it waits in To do › Came back for you to decide." },
  never: { label: "Never", action: "Never", hint: "Dropped silently whenever it comes back. Only counted." },
} as const;

export const BLOCK_TARGET_WORDS = {
  person: "Person",
  account: "Organisation",
  name_spelling: "Name spelling",
  website: "Website",
} as const;

export const BLOCK_REASON_WORDS = {
  wrong_entity: "Wrong one (not who we mean)",
  not_relevant: "Not relevant to us",
  duplicate: "Duplicate",
  competitor: "Competitor",
  removed_from_agency: "No longer at this agency",
  other: "Other",
} as const;

export const BLOCK_DONE_WORDS = {
  blocked: (label: string) => `Blocked “${label}”. If it comes back it waits in To do.`,
  never: (label: string) => `“${label}” is set to Never. It will be dropped silently.`,
  unblocked: (label: string) => `Unblocked “${label}”.`,
  keptBlocked: "Kept blocked.",
  letThrough: "Let through this once. It is now in Match names.",
} as const;

/** Leads (rule 9.12) and the Champion Brief (9.10), in plain words. */
export const LEAD_WORDS = {
  status: {
    qualified: "Qualified",
    contacted: "Contacted",
    interested: "Interested",
    meeting: "Meeting",
    pipeline_entry: "Pipeline entry",
    disqualified: "Disqualified",
  },
  missing: {
    confirmed_dji_dock: "a Proven DJI dock fact",
    // S-local-64 (owner, 18 Nov 2026): the dock must be live and its newest proof at most 24 months old.
    dji_dock_not_live: "a DJI dock at Pilot, Deployed or Expanded (a planned or ended dock does not count)",
    dji_dock_too_old: "a DJI dock proof published in the last 24 months",
    approachable_champion: "a Champion or Decision maker we can approach (job checked in the last 12 months, not suppressed)",
    tier: "a Tier 1 or Tier 2 score",
  },
  // FR-LOOP-6 lead re-check; "Flagged" is the § 2b word.
  flagged: "Flagged",
  recheck: {
    dock_not_proven: "the dock fact is no longer Proven",
    champion_lost: "the contact is no longer a Champion or Decision maker",
    champion_not_verified: "the champion's job was not verified in 12 months",
  },
  notApproachable: {
    not_champion_or_decision_maker: "status is not Champion or Decision maker",
    email_opted_out: "email opted out",
    employment_ended: "left the job",
    not_verified_recently: "job not checked in 12 months",
    account_suppressed: "agency suppressed",
  },
  disqualify: {
    wrong_unit: "Wrong unit",
    dock_decommissioned: "Dock decommissioned",
    champion_unreachable: "Champion unreachable",
    existing_relationship: "Existing relationship",
    other: "Other",
    // S-local-51: an MQL qualified automatically and then undone by a person.
    undone: "Undone",
  },
} as const;

export const BRIEF_WORDS = {
  status: { draft: "Draft", ready: "Ready", archived: "Archived" },
  pathType: { warm_intro: "Warm intro", shared_event: "Shared event", partner: "Partner", cold: "Cold" },
  readiness: {
    missing_owner: "Assign an owner.",
    missing_next_action: "Add a next action.",
    missing_due_date: "Set a due date.",
    suppressed: "The agency or the champion's email is suppressed.",
    champion_not_verified: "The champion's job was not checked in the last 12 months.",
  },
} as const;

export const SUPPRESSION_WORDS = {
  customer: "Customer",
  open_deal: "Open deal",
  do_not_contact: "Do not contact",
  opt_out: "Opted out",
  other_crm: "In another CRM",
} as const;

/**
 * Account page › Research and News alerts (1 Nov 2026, owner: "what do these do, where does the output go?").
 * Conventions: "News alerts" (Google Alerts), "Pending review" / "AI suggestions" (ux-audit § 2b), "Save for later".
 */
export const ACCOUNT_RESEARCH_WORDS = {
  researchTitle: "Research",
  researchAbout:
    "Click Research now: the AI searches the web for this account, saves the pages it finds and reads them. What it finds becomes AI suggestions for you to approve under Pending review; nothing becomes a fact until you approve it. The Kundli goal also writes a research document.",
  goal: "Research goal",
  run: "Research now",
  running: "Searching and saving pages. This takes one to three minutes; the steps appear below when it finishes.",
  pendingReview: (n: number) => `${n} AI suggestion${n === 1 ? "" : "s"} pending review`,
  openReview: "Review now",
  noPending: "No AI suggestions waiting for this account.",
  unlinkedTitle: "Names found on this account's pages, not linked yet",
  unlinkedHelp:
    "The pages spell the agency differently from our record, so their AI suggestions are on hold under that name. If a name is this agency, link it: its suggestions move here and the spelling is kept, so the next page links by itself. Other agencies stay in Inbox › Match review.",
  unlinkedLine: (pages: number, parked: number) => `on ${pages} page${pages === 1 ? "" : "s"} · ${parked} AI suggestion${parked === 1 ? "" : "s"} on hold`,
  linkHere: "Same agency, link it",
  runLine: (pages: number, suggestions: number) => `${pages} page${pages === 1 ? "" : "s"} saved · ${suggestions} AI suggestion${suggestions === 1 ? "" : "s"} from them`,
  alertsTitle: "News alerts",
  alertsAbout:
    "When switched on, searches the news for this agency in its own language every few days and saves new pages. They go to the Inbox like any page, and the AI reads them. Off by default.",
  alertsOn: "Alerts on",
  alertsOff: "Alerts off",
  alertsLine: (days: number, pages: number) => `every ${days} days · ${pages} page${pages === 1 ? "" : "s"} found by alerts`,
  alertsNever: "Not switched on yet, so it has found nothing.",
} as const;

/** Feeds (P9b, S-10): plain words for Research › Feeds and the cards they produce. */
export const FEED_WORDS = {
  kind: {
    account_watch: "News alerts",
    topic: "Topic search",
    register: "Official register",
    site: "Agency website",
    feed_url: "Newsroom feed",
  },
  lane: { register: "Official registers", news: "News", agency_site: "Agency websites" },
  // Decision 30 table headers (Jenkins / cron "Last run"; the Reports page's "Pages this month", "With a fact", "Cost this month").
  columns: { feed: "Feed", type: "Type", country: "Country", status: "Last run", pagesWeek: "Pages this week", withFacts: "With a fact", costMonth: "Cost this month", actions: "Actions", page: "Page", triage: "Status" },
  switch: {
    feeds: "All feeds",
    feed_register: "Official registers (TED)",
    feed_news: "News per agency (Google News)",
    feed_agency_site: "Agency websites",
  },
  wordSort: { relevant: "Looks relevant", maybe: "Mentions drones", noise: "Hidden as noise" },
  triage: { to_read: "To read", added: "Added", watching: "Saved for later", dismissed: "Dismissed" },
  stop: {
    budget: "Stopped: budget used up",
    searches_cap: "Stopped: search cap",
    pages_cap: "Stopped: pages cap for this run",
    tokens_cap: "Stopped: token cap",
    cooldown: "Skipped: cooling down after a block",
    switch_off: "Skipped: switched off",
    lock_taken: "Skipped: already running",
    error: "Failed",
    done: "Done",
  },
  run: { running: "Running", succeeded: "Succeeded", failed: "Failed", skipped: "Skipped" },
  unreadable: "This page may not have saved properly",
  judge: { 0: "Unrelated", 1: "Drones in passing", 2: "A drone programme", 3: "A docked programme" },
} as const;

/** Standard CRM / review-tool vocabulary (ux-audit § 2b): never coin a phrase, name the convention. */
export const ORIGIN_WORDS = { ai: "Source: AI", import: "Source: Import", manual: "Source: Manual" } as const;
export const SUGGESTION_WORDS = {
  one: "AI suggestion",
  many: "AI suggestions",
  status: { proposed: "Pending review", accepted: "Approved", edited: "Approved with changes", rejected: "Rejected", undone: "Undone" },
  verdict: { ok: "Verification agrees", wrong: "Flagged by verification", not_supported: "Flagged: not supported", missed: "Found by verification" },
} as const;
export const INBOX_WORDS = {
  title: "Inbox",
  pendingReview: "Pending review",
  matchReview: "Match review",
  processingErrors: "Processing errors",
  cameBack: "Came back",
  qualification: { would: "Would qualify", none: "—" },
  addSelected: "Approve selected",
  addAll: "Add all shown",
  needsReview: "Needs a look",
  notRelevant: "Not relevant",
  existing: "Existing account…",
} as const;

/** The Accounts page (S-local-18): pipeline stages and saved views, in standard CRM terms. */
export const ACCOUNTS_OVERVIEW_WORDS = {
  pipeline: "Pipeline",
  steps: {
    universe: { label: "All accounts", help: "Every account in the list" },
    facts: { label: "Researched", help: "At least one accepted fact" },
    dji: { label: "DJI dock confirmed", help: "A confirmed DJI Dock deployment on the account itself (a parent's dock does not count)" },
    champion: { label: "Champion identified", help: "At least one candidate or champion" },
    tier12: { label: "Tier 1–2", help: "Tier 1 or 2 (Fit and Intent)" },
    qualified: { label: "Qualified leads", help: "Accounts with a qualified lead" },
  },
  views: { all: "All accounts", ready: "Ready to qualify", new: "Added this week", pending: "Pending review", not_researched: "Not researched", vendor_unknown: "Dock vendor unknown" }, // vendor_unknown: CRM picklist "Unknown"
  breakdown: "Breakdown",
  byStage: "Stage",
  byTier: "Tier",
  byCountry: "Country",
  addedWeekly: "Added per week",
  hiddenCrm: (n: number) => `${n} accounts in a hidden CRM are not counted`,
  groupByParent: "Group by parent",
  units: (n: number) => `${n} ${n === 1 ? "unit" : "units"}`,
  unitsMatch: (m: number, n: number) => `${m} of ${n} units match`,
  showAllUnits: (n: number) => `Show all ${n} units`,
  showUnits: (n: number, name: string) => `Show ${n} units of ${name}`,
  hideUnits: (name: string) => `Hide the units of ${name}`,
  unitsPending: (n: number) => `${n} pending review`,
  unitsDji: (n: number) => `${n} with a DJI dock`,
  unitsBestTier: (t: number) => `best Tier ${t}`,
} as const;

/**
 * Tenders page (P9c, owner decision 13). Every label comes from a named
 * convention (owner rule, ux-audit § 2b): OCDS stages, TED / eForms notice
 * types, UK Find a Tender fields and statuses, Salesforce relative dates,
 * ZoomInfo / HG Insights technographics, and the § 2b app vocabulary.
 */
export const TENDER_WORDS = {
  title: "Tenders", // Find a Tender
  description: "Tender notices from your data sources: planning, open, awarded and cancelled notices, with Bid/No-Bid decisions and win/loss.",
  tabs: { notices: "Notices", bids: "Bids" }, // Find a Tender "Notices"; Shipley "Bids"
  allTenders: "All tenders", // back link from one opened tender (`?record=`)
  recordGone: "This tender is no longer in the list. It may have been merged with a newer notice.",
  status: "Status", // Find a Tender status filter
  allStatuses: "All statuses",
  // Status values: OCDS stage `planning` (TED prior information notice); Find a Tender Open / Closed / Awarded / Cancelled;
  // "Closing date: next 14 days" = Find a Tender "Closing date" + Salesforce relative date "Next 14 days".
  lanes: {
    early: { label: "Planning", hint: "Prior information and market engagement notices" },
    closing_soon: { label: "Act now", hint: "Open, closing date within 14 days" }, // owner's word (2 Nov 2026), Dock Radar Tender Radar
    open: { label: "Open", hint: "Open notices" },
    closed: { label: "Closed", hint: "Closing date passed; no award notice yet" },
    awarded: { label: "Awarded", hint: "Contract award notices" },
    cancelled: { label: "Cancelled", hint: "Cancelled notices" },
  },
  kpi: {
    closing: "Act now", // owner's word (2 Nov 2026), Dock Radar Tender Radar
    bidPending: "Bid/No-Bid pending", // Shipley
    bidPendingHint: "Open notices without a Bid/No-Bid decision",
    planning: "Planning notices", // OCDS planning / TED PIN
    planningHint: "Prior information and market engagement notices",
    unmatched: "Unmatched buyers", // § 2b Match review
    unmatchedHint: "Buyers not matched to an account",
    added: "Added this week", // § 2b Accounts view
  },
  closesIn: (n: number) => (n === 0 ? "Closes today" : n === 1 ? "Closes in 1 day" : `Closes in ${n} days`), // Find a Tender "Closing date"
  closingDate: (d: string) => `Closing date ${d}`,
  closingNotStated: "Closing date: not stated",
  awardedOn: (d: string | null) => (d ? `Awarded ${d}` : "Awarded"),
  publishedOn: (d: string) => `Published ${d}`, // Find a Tender "Published date"
  awardedSupplier: "Awarded supplier", // Find a Tender
  awardedSuppliers: "Awarded suppliers (last 12 months)",
  awardedSuppliersHint: "From contract award notices. Technologies are shown only where a notice mentions them, with its words.",
  contractEnd: (d: string) => `Contract end ${d}`, // OCDS contractPeriod.endDate
  awards: (n: number) => `${n} ${n === 1 ? "award" : "awards"}`,
  technologies: "Technologies mentioned", // ZoomInfo / HG Insights technographics
  unmatched: "Unmatched", // § 2b
  viewNotice: "View notice", // Find a Tender / TED
  sourceAi: "Source: AI", // § 2b
  sourceIntegration: "Source: Integration", // HubSpot property source
  lowRelevance: "Low relevance", // search relevance scoring
  dismissed: "Dismissed", // GitHub / Gmail
  aiSuggestions: "AI suggestions: tenders", // § 2b
  aiSuggestionsHint: "Tender details the AI found on sources that are not tender notices. Review them on the account.",
  reviewOnAccount: "Review",
  bidNoBid: "Bid/No-Bid", // Shipley
  empty: "No tender notices yet. Add a data source in Settings › Data sources.",
  emptyTitle: "No tender notices",
  noMatchTitle: "No results",
  noMatch: "Change or clear the filters.",
  truncated: "Showing the newest 1,000 notices. Filter by country or status.",
  showMore: (n: number) => `Show more (${n})`, // Dock Radar board columns
  // P9c audit (2 Nov 2026): board, card, filter bar. Conventions: Blade / Jira / Trello board and card
  // ("More actions", "Expand", "Collapse"), Accounts quick views and filter chips (§ 2b), TED notices.
  views: {
    all: "All", // Blade QuickFilter, Accounts quick views
    act_now: "Act now", // owner's word
    bid_pending: "Bid/No-Bid pending", // Shipley
    planning: "Planning", // OCDS
    unmatched: "Unmatched buyers", // § 2b
    added: "Added this week", // § 2b
  },
  chips: {
    country: "Country",
    buyer: "Buyer", // OCDS / Find a Tender
    matched: "Matched", // § 2b
    unmatched: "Unmatched",
    technology: "Technology mentioned", // technographics
    anyDock: "Any dock",
    none: "None",
    source: "Source", // § 2b Source: Integration / AI
    integration: "Integration",
    ai: "AI",
    hidden: "Hidden", // GitHub / Gmail "show hidden"
    show: "Show",
  },
  moreActions: "More actions", // Blade / Jira card menu
  expand: (column: string) => `Expand ${column}`, // Jira collapsed column
  collapse: (column: string) => `Collapse ${column}`,
  noticeCount: (n: number) => `${n} notices`, // TED: a procedure's notices
  noticesOfProcedure: "Notices",
  originalTitle: "Original title", // translation convention (Google Translate "original")
  lowRelevanceWhy: (reason: string) => `Low relevance: ${reason}`,
  saveForLater: "Save for later", // § 2b
  dismiss: "Dismiss",
  undo: "Undo",
  supplierTable: { supplier: "Supplier", awards: "Awards", countries: "Countries", technologies: "Technologies mentioned" }, // Find a Tender, technographics
  moreSuppliers: (n: number) => `+${n}`,
  columnEmpty: "No notices",
  board: "Notices by status",
  accountCard: "Notices where this account is the buyer.",
  accountEmpty: "No notices with this account as buyer.",
  filters: {
    country: "Country",
    allCountries: "All countries",
    buyer: "Buyer", // OCDS / Find a Tender
    all: "All",
    matched: "Matched", // § 2b
    unmatched: "Unmatched",
    technology: "Technology mentioned: any dock",
    added: "Added this week",
    showHidden: (n: number) => `Show hidden (${n})`, // GitHub / Gmail
    search: "Search",
    searchPlaceholder: "Title, buyer, supplier, reference",
  },
} as const;

/** Bids (S-local-21): Shipley Bid/No-Bid, Salesforce opportunity stages and fields, win/loss analysis. Nothing goes to a CRM. */
export const BID_WORDS = {
  title: "Bids",
  bidNoBid: "Bid/No-Bid", // Shipley
  decision: "Bid/No-Bid decision",
  stages: {
    undecided: "Bid/No-Bid pending", // Shipley
    no_bid: "No bid",
    bid: "Bid",
    preparing: "Proposal", // Salesforce opportunity stage
    submitted: "Submitted",
    won: "Closed won", // Salesforce / HubSpot
    lost: "Closed lost",
    withdrawn: "Withdrawn", // RFP standard
  },
  // Salesforce Path: the button names the stage it moves to.
  reasonLabel: { no_bid: "No-bid reason", lost: "Closed lost reason", withdrawn: "Withdrawal reason" },
  reasons: {
    not_a_fit: "Poor fit", // Shipley no-bid criteria
    no_dji_option: "Requirements not met",
    too_short: "Insufficient time",
    price: "Price", // Salesforce Closed Lost Reason
    partner_declined: "Partner declined",
    other: "Other",
  },
  note: "Note",
  bidder: "Bidder", // RFP / procurement
  bidders: { secura: "Secura", partner: "Partner" },
  partner: "Partner",
  owner: "Owner",
  noOwner: "No owner",
  clarificationDeadline: "Clarification deadline", // eForms "deadline for clarification requests"
  submissionDeadline: "Submission deadline",
  bidAmount: "Bid amount", // Salesforce "Amount"
  currency: "Currency",
  edit: "Edit",
  editTitle: (t: string) => `Edit bid: ${t}`,
  editSubtitle: "Internal. Not sent to AI or to any CRM.",
  closerOnly: "Only an approver or admin can set Closed won, Closed lost or Withdrawn.",
  kpi: {
    due: "Submission deadline: next 14 days", // Salesforce relative date
    dueHint: "Bids in Bid/No-Bid pending, Bid or Proposal",
    winRate: "Win rate", // win/loss analysis
    decided: "Bid/No-Bid decided",
  },
  sections: { open: "Open bids", winLoss: "Win/loss", closed: "Closed bids" }, // Salesforce "Open opportunities"; win/loss analysis
  columns: { notice: "Notice", account: "Account", stage: "Stage", actions: "Actions" }, // decision 30 table: Find a Tender "Notice"; Salesforce Opportunity "Stage"
  sectionHints: { open: "Soonest submission deadline first", winLoss: "From bids set to Closed won or Closed lost", closed: "No bid, Closed won, Closed lost, Withdrawn" },
  lossReasons: "Loss reasons", // win/loss analysis
  wonLost: (won: number, lost: number) => `${won} closed won · ${lost} closed lost`,
  files: "Files", // Salesforce / HubSpot
  filesHint: "PDF, Word, Excel, PowerPoint, PNG or JPEG, up to 15 MB. Internal; not sent to AI.",
  addFile: "Add file",
  upload: "Upload",
  noFiles: "No files",
  empty: "No bids yet. Open a notice and choose Bid/No-Bid.",
  emptyTitle: "No bids",
  dueBadge: (n: number) => (n < 0 ? "Submission deadline passed" : n === 0 ? "Due today" : n === 1 ? "Due in 1 day" : `Due in ${n} days`),
  dueCount: (n: number) => `${n} due in next 14 days`,
  accountCard: "Bids on this account's notices.",
  save: "Save",
  cancel: "Cancel",
} as const;

/** Settings › Data sources (S-local-20): Airbyte / Fivetran connector vocabulary, OCDS `publisher`, compliance review. */
export const DATA_SOURCE_WORDS = {
  title: "Data sources", // Airbyte / Fivetran / Looker
  description: "Tender notice data sources by country or portal. A data source syncs once its terms of use are reviewed and it is switched on.",
  settingsHint: "The tender data sources the Tenders page reads. Add one by choosing a connector; it stays off until its terms of use are reviewed.",
  open: "Open data sources",
  connector: "Connector", // Airbyte / Fivetran
  connectors: {
    ted: "TED (EU)",
    ocds: "OCDS API",
    rss_atom: "RSS / Atom",
    list_page: "Web page list",
    faa_part107: "FAA Part 107 waivers",
    find_a_tender: "Find a Tender (UK)",
    boamp: "BOAMP (France)",
  },
  connectorHelp: {
    find_a_tender: "UK public procurement notices (OCDS API, Open Government Licence, no key).",
    ted: "EU, Norway, Switzerland and UK notices on Tenders Electronic Daily (no key).",
    ocds: "Any portal that publishes OCDS release packages.",
    rss_atom: "Sources only; the AI suggests the tender details (Source: AI).",
  },
  add: "Add data source",
  addButton: "Add",
  edit: "Edit data source",
  editButton: "Edit",
  addHint: "Choose a connector. Most portals use one of these, so a new country needs settings, not code.",
  listHint: "Each data source syncs on its frequency when switched on. Every change and review is logged.",
  name: "Name",
  publisher: "Publisher", // OCDS `publisher`
  country: "Country",
  apiEndpoint: "API endpoint", // Airbyte / Fivetran
  apiEndpointHint: "The portal's OCDS release package endpoint",
  noticeUrl: "Notice URL template",
  noticeUrlHint: "{id} is replaced by the notice ID",
  sourceId: "Source ID", // Airbyte
  sourceIdHint: "Lower case, e.g. canada_buys",
  keywords: "Keywords",
  keywordsHint: "Comma-separated, in the portal's language. Empty = drone, drones, UAV, UAS, unmanned aerial, RPAS, drone in a box, BVLOS. CPV 35613000 is always included.",
  feedUrl: "Feed URL",
  frequency: "Sync frequency (days)", // Fivetran
  syncNow: "Sync now", // Fivetran / Airbyte
  lastSync: (d: string) => `Last sync ${d}`,
  neverSynced: "Not synced yet",
  lastSyncFailed: "Last sync failed",
  notices: (n: number) => `${n} ${n === 1 ? "notice" : "notices"}`,
  terms: { reviewed: "Terms of use: Reviewed", notReviewed: "Terms of use: Not reviewed" }, // compliance review
  termsOfUse: "Terms of use",
  reviewTerms: "Review terms of use",
  reviewTitle: (name: string) => `Review terms of use: ${name}`,
  reviewSubtitle: "Check the site's terms of use before switching a data source on.",
  reviewNotes: "Review notes",
  reviewNotesPlaceholder: "Open data under the Open Government Licence; no API key.",
  markReviewed: "Mark as reviewed",
  termsNote: (t: string) => `Review notes: ${t}`,
  close: "Close",
  save: "Save",
  emptyTitle: "No data sources",
  empty: "Add a data source to start collecting tender notices.",
  // Health and status (2 Nov 2026 audit): Fivetran / Airbyte connector states.
  status: {
    active: "Active",
    paused: "Paused",
    failing: "Failing",
    overdue: "Overdue",
    needs_review: "Needs review",
    not_synced: "Not synced yet",
  },
  statusHint: {
    active: "Syncing on schedule.",
    paused: "Switched off. Nothing is collected.",
    failing: "The last sync failed.",
    overdue: "The next sync is more than a day late. Check that the scheduled job is running.",
    needs_review: "Review the terms of use before it can be switched on.",
    not_synced: "Switched on, waiting for its first sync.",
  },
  columns: { source: "Data source", countries: "Countries", status: "Status", lastSync: "Last sync", nextSync: "Next sync", notices: "Notices" },
  thisWeek: (n: number) => `+${n} this week`,
  never: "Never",
  notScheduled: "—",
  moreActions: "More actions",
  viewDetails: "View details",
  syncHistory: "Sync history", // Fivetran
  viewNotices: "View notices",
  details: "Details",
  searchTerms: "Search terms",
  cpvCodes: "CPV codes",
  every: (n: number) => (n === 1 ? "Every day" : `Every ${n} days`),
  termsReviewedBy: (who: string, when: string) => `Reviewed by ${who} on ${when}`,
  fetched: "Fetched",
  saved: "Saved",
  started: "Started",
  noRuns: "No syncs yet.",
  stopReason: { done: "Completed", budget: "Stopped: budget", pages_cap: "Stopped: page limit", restricted: "Stopped: blocked by the site", cooldown: "Skipped: waiting after a block", error: "Error" } as Record<string, string>,
  countriesCount: (n: number) => `${n} ${n === 1 ? "country" : "countries"}`,
  // Coverage (where we are blind)
  coverageTitle: "Coverage gaps",
  coverageHint: "Countries with accounts but no tender data source. Notices from these countries are not collected.",
  coverageAccounts: (n: number) => `${n} ${n === 1 ? "account" : "accounts"}`,
  coverageOnTed: "Available on TED",
  coverageNoConnector: "Needs its own portal",
  coverageNone: "Every country with accounts has a data source.",
  addTedFor: (cc: string) => `Add TED for ${cc}`,
  coverageMore: (n: number) => `Show ${n} more`,
  // Add flow: connector catalogue
  chooseConnector: "Choose a connector",
  comingSoon: "Coming soon",
  connectorCards: {
    find_a_tender: "UK public procurement notices. Open Government Licence, no key.",
    ted: "EU, EEA and Swiss notices on Tenders Electronic Daily. Choose countries.",
    ocds: "Any portal that publishes OCDS release packages.",
    rss_atom: "Any RSS or Atom feed. The AI suggests the tender details.",
    list_page: "A published list page or CSV file, such as a regulator's drone operator list.",
    faa_part107: "US flight waivers (Part 107).",
    boamp: "French public procurement notices (BOAMP open data, no key).",
  },
  tedCountries: "Countries",
  addCountries: "Add countries",
  frequencyLabel: "Sync frequency",
  tedCountriesHint: "One data source per country. Countries that already have one are not listed.",
  addCount: (n: number) => (n === 1 ? "Add 1 data source" : `Add ${n} data sources`),
  // How a notice flows
  flowTitle: "What happens to a notice",
  flowSteps: [
    "Each sync fetches new notices that match the search terms and saves each one as a primary source.",
    "Its status, buyer, closing date, value and awarded supplier are read by code and shown on the Tenders board.",
    "Notices with no drone words are marked low relevance and hidden on the board; non-English titles are translated.",
    "The AI reads each notice and suggests facts for review on the buyer's account. Organisation names it finds go to Match review.",
    "Nothing becomes an account, contact or fact until a person approves it.",
  ],
  manageInSettings: "Manage in Settings",
  researchRegisterHint: "Tender data sources are managed in Settings › Data sources.",
} as const;

/**
 * Settings (ux-audit § 3.12, 2 Nov 2026): a sub-navigation in groups, one page per item.
 * Labels follow GitHub / Linear / Vercel / HubSpot settings conventions (ux-audit § 2b).
 */
export const SETTINGS_WORDS = {
  title: "Settings",
  navLabel: "Settings sections",
  groups: { account: "Account", workspace: "Workspace", data: "Data", ai: "AI", integrations: "Integrations", admin: "Administration" },
  profile: { title: "Profile", description: "Your name, email and role." }, // GitHub / Linear "Profile"
  members: { title: "Members", description: "Everyone who can sign in, and their role. Admins can change roles." }, // GitHub / Linear / Slack "Members"
  imports: { title: "Imports", description: "Add accounts or research in bulk from a file." }, // HubSpot "Imports"
  dataSources: { title: "Data sources", description: "Where tender notices come from." }, // Airbyte / Fivetran
  scoring: { title: "Scoring", description: "How accounts are scored (Fit and Intent) and tiered." }, // HubSpot / Salesforce "Lead scoring"
  rankLists: { title: "Rank lists", description: "Each country's police and fire ranks, and the level each rank means." },
  ai: { title: "AI features", description: "Turn AI features on or off and watch usage. Nothing the AI suggests counts until a person approves it." },
  logs: { title: "Logs", description: "Every AI run: what it read, what it suggested and what failed validation." }, // Vercel / OpenAI "Logs"
  prompts: { title: "Prompts", description: "The instructions each AI feature uses, with versions." }, // OpenAI / LangSmith "Prompts"
  skills: { title: "Skills", description: "Instructions the Researcher loads for recurring tasks, with versions. It sees only live skills." }, // Agent Skills (Anthropic / OpenAI) "Skills"
  auditLog: { title: "Audit log", description: "Every change: who or what made it (a person, a job, the AI), what changed and why. Approvers and admins only." }, // Salesforce / GitHub "Audit log"
  jobs: { title: "Jobs", description: "Scheduled jobs: their switch, last run and failures in the last 7 days." }, // Vercel / GitHub Actions "Jobs"
  ruleVersions: { title: "Rule versions", description: "Every threshold the rules use, with its versions. A change closes the current version and opens a new one." }, // FR-LOOP-3
  monitoring: { title: "Monitoring", description: "Approval rate of AI suggestions, alerts, and each live prompt's test-set score." }, // LangSmith / Datadog "Monitoring"
  integrations: { title: "CRM", description: "Read-only sync with our CRMs: find warm introductions and keep existing customers out of leads." }, // HubSpot "Integrations"
  apiKeys: { title: "API keys", description: "Connect your own AI agent to this app's data through the MCP server. Read only." }, // GitHub / OpenAI / Stripe "API keys"; MCP = Model Context Protocol
  // Profile
  email: "Email",
  name: "Name",
  role: "Role",
  status: "Status",
  active: "Active",
  deactivated: "Deactivated",
  noName: "No name set",
  roles: { admin: "Admin", approver: "Approver", member: "Member" },
  roleStale: "Your role changed. Sign out and back in to apply it.",
  roleMissing: "Your role is not in your session yet. Sign out and back in; if it stays, ask an admin.",
  noRecordTitle: "No team record found",
  noRecord: "You are signed in, but you have no team record yet. Ask an admin.",
  // Imports
  importAccounts: { title: "Import accounts", format: "CSV", hint: "A list of agencies to research. You approve each new account.", action: "Import accounts" },
  importResearch: { title: "Import research", format: "JSON", hint: "Answers from your research pipeline. Each one is checked against its source.", action: "Import research" },
  backToImports: "Back to Imports",
  // Scoring
  scoringHint: "Each account gets a Fit score (who it is) and an Intent score (how close it is to buying), 0–100 each, from its verified facts. Tier 1 = both high, Tier 2 = high Intent, or high Fit with some Intent. Scores are re-checked every night and whenever a fact or contact changes.",
  tiers: "Tier 1: Fit and Intent both 60 or more · Tier 2: Intent 60 or more, or Fit 60 or more and Intent above 0 · Tier 3: the rest. Only Tier 1 and 2 can be qualified as leads.",
  recalculate: "Recalculate scores", // HubSpot / Salesforce
  // Data sources / rank lists
  openDataSources: "Manage data sources",
  // AI
  provider: "Provider",
  connected: "Connected",
  notConfigured: "Not configured",
  technicalDetails: "Technical details",
  baseUrl: "Base URL",
  models: "Models",
  features: "Features",
  allFeatures: "All AI features",
  allFeaturesHint: "Switching this off stops every AI feature. Suggestions already made stay in review.",
  changedBy: (who: string, when: string | null) => `Changed by ${who}${when ? ` on ${when}` : ""}`,
  usage: "Usage & limits", // OpenAI / Vercel
  monthlySpend: "Monthly spend",
  runsToday: "Runs today",
  pendingReview: "Pending review",
  unread: "Unread sources",
  unreadHint: (n: number) => `${n} per run`,
  approvalRate: "Approval rate",
  approvalRateHint: "Last 30 days",
  notMeasured: "—",
  processNow: "Process unread sources",
  // Logs
  logStatus: { running: "Running", succeeded: "Succeeded", failed: "Failed", skipped: "Skipped" },
  feature: "Feature",
  source: "Source",
  suggestions: "Suggestions",
  failedValidation: "Failed validation", // ux-audit § 2b
  cost: "Cost",
  time: "Time",
  allFeaturesFilter: "All features",
  allStatuses: "All statuses",
  noLogs: "No AI runs yet.",
  previous: "Previous",
  next: "Next",
  pageOf: (from: number, to: number, total: number) => `${from}–${to} of ${total}`,
  // Prompts
  liveVersion: "Live version",
  versions: "Versions",
  noPrompts: "Each feature's first prompt is added the first time it runs.",
  // Integrations
  readOnly: "Read-only",
  syncEnabled: "Sync enabled",
  syncOff: "Not configured",
  lastSynced: "Last synced",
  never: "Never",
  syncNow: "Sync now",
  excludeFromLeads: "Exclude from leads", // HubSpot / Salesforce exclusion lists
  excludeLabel: "Companies that can never become a lead",
  hideFromLists: "Hide from lists",
  hideFromListsHint: (crm: string) => `Hide accounts that are in ${crm} from every list. Each list has a Show link.`,
  syncedRecords: "Synced records",
  customers: "Customers",
  partners: "Partners",
  prospects: "Prospects",
  contacts: "Contacts",
  matching: "Matching",
  matched: "Matched",
  needsReview: "Needs review",
  unmatched: "Unmatched",
  howItWorks: "How CRM sync works",
  howItWorksBody:
    "We only read from our CRMs. Nothing is created or changed from a CRM, and CRM data never goes into an AI prompt. Matches become suggestions on account pages; a person decides.",
  recalcWarmIntros: "Recalculate warm introductions", // ux-audit § 2b
  recalcWarmIntrosHint: "Uses the records already synced; does not call a CRM.",
} as const;

/** AI features (Settings › AI features, Logs, Prompts). Labels per ux-audit § 2b; Kundli is the owner's word. */
export const AI_FEATURE_WORDS = {
  reader: { label: "Extraction", hint: "Reads each new source and suggests facts for review." },
  verifier: { label: "Verification", hint: "A second check that flags doubtful suggestions." },
  relevance: { label: "Relevance scoring", hint: "Sorts new sources into relevant and low relevance." },
  research: { label: "Research", hint: "Runs a research goal on one account." },
  discovery: { label: "Discovery", hint: "Finds new accounts in a region." },
  ask: { label: "Ask", hint: "Turns a typed request into a research plan." },
  translate: { label: "Translation", hint: "Translates sources into English for reading." },
  chat: { label: "Researcher", hint: "The chat assistant. Every change it proposes needs your approval." },
  kundli: { label: "Kundli", hint: "The research dossier for one account, on request." },
  account_brief: { label: "Account Brief", hint: "The summary card built from approved facts." },
  signal_summary: { label: "Signal summary", hint: "Adds one cited line to each signal." },
  contact_summary: { label: "Contact summary", hint: "The contact's Summary, from accepted facts." },
  country_summary: { label: "Country summary", hint: "The country Summary and Procurement summary, from accepted country facts." },
  event_why_go: { label: "Event summary", hint: "Why an edition is worth attending, from who presented or exhibited." },
  event_synopsis: { label: "Event synopsis", hint: "The event page Synopsis: what the event is, partners and accounts attending, and any drone talks, from saved records." },
  personal_fields: { label: "Opening line and Trigger event", hint: "No longer used: campaigns were removed on 27 Nov 2026." },
  vision: { label: "Image and video analysis", hint: "Reads the photos and video frames on saved pages and describes any dock, drone or control screen it sees." },
} as const;

/** Parent account on the account page (FR-ACCT-2). "Parent account" / "Units" follow CRM account-hierarchy convention (ux-audit § 2b). */
export const PARENT_WORDS = {
  partOf: "Part of",
  setParent: "Set parent account",
  change: "Change",
  modalTitle: "Parent account",
  modalHint: "Choose the body this account belongs to, in the same country. Its units stay with it.",
  searchLabel: "Search accounts",
  searchPlaceholder: "Type at least 2 letters of a name",
  noResults: "No account in this country matches. A parent must be in the same country, or be a parent body.",
  current: "Now part of",
  none: "No parent account",
  reasonLabel: "Why",
  reasonHelp: "For example: \"listed as a unit on the state police's organisation page\". At least 5 characters.",
  save: "Save parent",
  remove: "Remove parent",
  cancel: "Cancel",
  setByHand: (name: string, date: string) => `Set by hand by ${name} on ${date}. Imports will not change it.`,
} as const;

/** Settings › AI › Monitoring (P11a, FR-AIC-10, PRD 3.3 / 15.2). Every label names its convention. */
export const AI_MONITORING_WORDS = {
  approvalRate: "Approval rate", // same word as Settings › AI features (HubSpot / Salesforce "approval rate")
  window: (days: number) => `Last ${days} days`,
  byPrompt: "By prompt version", // LangSmith / OpenAI "prompt version"
  byClaimType: "By fact type", // PRD 3.3 "per claim type"; screen word "fact" (owner decision 5)
  bySource: "By source", // § 2b "Source"
  decided: "Reviewed", // review-queue convention
  approved: "Approved", // § 2b AI suggestion status
  rejected: "Rejected", // § 2b AI suggestion status
  topReason: "Top rejection reason", // Salesforce "Closed Lost Reason" pattern
  noDecisions: "No AI suggestions were reviewed in this window.",
  threshold: (pct: number, days: number, min: number) => `A source or AI feature whose approval rate stays below ${pct}% over ${days} days (at least ${min} reviewed) is paused automatically.`,
  alerts: "Alerts", // Datadog / PagerDuty "Alerts"
  noAlerts: "No open alerts.",
  alertKinds: { auto_pause: "Paused (approval rate below threshold)", drift: "Test-set score dropped", budget: "Budget" }, // FR-AIC-10; PRD 15.2 drift check
  resolve: "Resolve", // PagerDuty / Datadog "Resolve"
  resolved: "Resolved",
  resolveNote: "Resolution note",
  resumeHint: "Resume the paused source or feature with its switch in AI features.",
  raised: "Raised",
  testSet: "Test-set score", // PRD 10.7 / 15.2 "test-set score"
  noScore: "Not evaluated yet",
  precision: "Precision", // ML evaluation
  recall: "Recall", // ML evaluation
  quotesFound: "Quotes found", // PRD 10.7
  overstated: "Overstated stages", // PRD 10.7
  inventedDates: "Invented dates",
  checks: "Automatic checks", // PRD FR-AIC-8 gate
  checksPassed: "Passed",
  checksFailed: "Failed",
  evaluatedOn: "Evaluated",
  switchedOff: "Switched off", // standard toggle state
  noneOff: "Every AI feature and source is on.",
  reasons: {
    wrong_entity: "About another agency or person",
    not_in_text: "Not in the words on the page",
    overstated: "Says more than the page does",
    outdated: "Out of date",
    irrelevant: "Not relevant",
    duplicate: "Already known",
  }, // same words as the review screen's reject reasons (PRD FR-SIG-8 codes)
  factTypes: { dock: "Docks", stage: "Stage", money: "Money", people: "Champion", date: "Date" }, // same words as the review screen's questions
  noSource: "No source in the catalogue (pasted or found by a feed)",
} as const;

/** Priority accounts, Buying signals, Next best action (owner decision 14, P11b). Every label names its convention. */
export const PRIORITY_WORDS = {
  title: "Priority accounts", // ABM "priority / target accounts"
  about: "Accounts ranked by tier, how close they are to a lead, and how recent their buying signals are. Each row suggests one next step; nothing runs until you click it.",
  columns: { account: "Account", priority: "Priority", signals: "Buying signals", qualification: "Qualification", next: "Next best action" }, // Salesforce Priority; 6sense buying signals; MEDDIC qualification; Salesforce Einstein Next Best Action
  levels: { high: "High", medium: "Medium", low: "Low" }, // Salesforce / HubSpot Priority picklist
  qualification: (missing: number) => (missing === 0 ? "Would qualify" : missing === 1 ? "1 criterion missing" : `${missing} criteria missing`), // § 2b
  qualified: "Qualified", // Lead status
  actions: {
    write_brief: "Write the Champion Brief",
    qualify: "Qualify",
    bid_decision: "Bid/No-Bid decision", // Shipley
    review: "Review suggestions", // § 2b Review
    reverify: "Verify contact", // CRM data hygiene
    verify_vendor: "Verify dock vendor", // CRM data hygiene ("Verify …"), vendor = the dock's Unknown vendor
    find_dock: "Research: Find dock evidence", // research goal
    find_champion: "Research: Find champion", // research goal; MEDDIC Champion
    score: "Set the agency type to score", // Scoring card
  },
  noNextAction: "—",
  lowHidden: (n: number) => `${n} Low priority account${n === 1 ? "" : "s"} not shown.`,
  empty: "No account has a buying signal or a Tier 1–2 score yet.",
  // Buying signals card and lines
  signalsTitle: "Buying signals", // 6sense / ZoomInfo
  signalsAbout: "Everything that tells us this account is moving, newest first. Only accepted facts count as proof.",
  noSignals: "No buying signals yet.",
  origin: { fact: "Fact", ai_suggestion: "Pending review", integration: "Source: Integration", crm: "Warm introduction", research: "Research run", stale: "Stale", event: "Event", meeting: "Meeting" }, // § 2b; Event (P9e)
  kind: {
    stage: "Stage",
    tender: "Tender",
    grant: "Grant",
    initiative: "Initiative",
    dock_deployment: "Dock",
    person_role: "Contact role",
    ai_suggestion: "AI suggestions",
    tender_notice: "Tender notice",
    warm_intro: "Warm introduction",
    research_run: "Research run",
    stale_contact_role: "Contact role not verified in 12 months",
    stale_stage: "Deployed stage with no recent evidence",
    waiver: "Waiver",
    waiver_record: "Certificate of Waiver",
    event_person: "At an event",
    event_presence: "At an event",
    event_meeting: "Meeting", // S-local-38: a meeting at an event (Salesforce Activity: Meeting)
  },
  suggestionsOnPage: (n: number) => `${n} AI suggestion${n === 1 ? "" : "s"} on this source`,
  // Stale records (Inbox)
  staleTitle: "Stale records", // CRM data hygiene
  staleAbout: "Contacts whose role was not verified in the last 12 months, and Deployed stages with no recent evidence. A lead needs a contact verified within 12 months.",
  staleNone: "No stale records.",
} as const;

/** Events (P9e, owner decision 15). Event-platform words (Cvent, Bizzabo, HubSpot Marketing Events) and ABM target-account words. */
export const EVENT_WORDS = {
  title: "Events",
  description: "Events and communities where your champions, leads, customers and target accounts appear, from saved pages. Use it to choose which events to attend.",
  tabs: { events: "Events", communities: "Communities" },
  columns: {
    event: "Event",
    next: "Next edition",
    latest: "Latest edition",
    champions: "Champions",
    tier1: "Tier 1",
    leads: "Leads",
    customers: "Customers",
    targetAccounts: "Target accounts attending", // ABM
    people: "People",
    community: "Community",
    members: "Members",
  },
  status: { expected: "Expected", confirmed: "Confirmed", past: "Past", cancelled: "Cancelled" }, // PRD FR-EVT-5
  appearanceRoles: { speaker: "Speaker", panellist: "Panelist", attendee: "Attendee", exhibitor: "Exhibitor", organiser: "Organizer" }, // Cvent roles
  presenceRoles: { exhibitor: "Exhibitor", presenter: "Presenter", delegation: "Delegation", sponsor: "Sponsor", organiser: "Organiser" },
  noDate: "Dates not announced",
  empty: "No events yet. Add an event from a saved page on a person's page (Events and communities), or record an account at an event here.",
  emptyCommunities: "No communities yet. Add one on a person's page.",
  editions: "Editions",
  addExpected: "Add next edition (expected)", // FR-EVT-5
  addExpectedHint: "Creates next year's edition as Expected, in the event's usual month, so it can be planned before dates are announced.",
  setDates: "Set dates", // the organiser published them → Confirmed
  startDate: "Start date",
  endDate: "End date",
  city: "City",
  eventWebsite: "Event website",
  whoIsThere: "Attendees", // Cvent / Bizzabo "Attendees"
  noOneYet: "No one recorded at this edition yet.",
  addAccount: "Add account", // record an account at this edition
  accountLabel: "Account",
  roleLabel: "Role",
  pageLabel: "Saved page (its address or link)",
  pageHelp: "The page must already be in Saved pages, e.g. the exhibitor list.",
  wordsLabel: "Words on the page that show it",
  wordsHelp: "Copy them exactly; they are checked against the saved page.",
  viaPerson: (name: string, role: string) => `${name} · ${role}`,
  champion: "Champion",
  lead: "Lead",
  customer: "Customer",
  done: { expected: (label: string) => `Added ${label} as Expected.`, dates: "Dates saved. The edition is Confirmed.", presence: (account: string) => `Added ${account}.` },
} as const;

/** Waivers (P9d, owner decision 13). FAA Certificate of Waiver words; Salesforce relative dates; § 2b technographics and match review. */
export const WAIVER_WORDS = {
  title: "Waivers",
  description: "Certificates of Waiver issued to public-safety operators: who is cleared to fly beyond sight, at night or over people, and until when. Read as buying signals.",
  coverage: "The FAA publishes Part 107 waivers only. Police COAs (public aircraft operations) are not public, so an agency can fly drones without appearing here.",
  insights: {
    issued30: "Issued in the last 30 days",
    expiring: "Expiration date: next 90 days", // Salesforce relative date
    dji: "Technologies mentioned: DJI Dock", // § 2b technographics
    competitor: "Competitor dock named",
    unmatched: "Unmatched operators", // § 2b Match review
    nearCustomer: "Warm introduction or nearby customer", // § 2b Warm introductions
  },
  filters: { all: "All", issued30: "Issued in the last 30 days", expiring: "Expiration date: next 90 days", dock: "Technologies mentioned", unmatched: "Unmatched operators", matched: "In your accounts" },
  tags: { bvlos: "Beyond visual line of sight", multi_uas: "Multiple aircraft", over_people: "Over people", night: "Night", other: "Other" }, // 14 CFR 107 section titles
  columns: { operator: "Operator", waiver: "Waiver number", regulations: "Regulations waived", issued: "Issued", expires: "Expiration date", account: "Account", technologies: "Technologies mentioned", actions: "Actions" },
  viewCertificate: "View certificate", // the saved PDF text
  addFact: "Add as fact",
  addFactHint: "Records the waiver as a fact of the account, with the certificate's words as proof (Primary source).",
  factAdded: "Added as a fact of the account.",
  needsAccount: "Match the operator to an account first (open the certificate and match the name).",
  unmatchedChip: "Unmatched",
  expired: "Expired",
  empty: "No waivers yet. Add the FAA Part 107 data source in Settings › Data sources, review its terms of use, switch it on and Sync now.",
  connectorHint: "Only public-safety operators (police, sheriff, fire, rescue, emergency management…) are saved.",
} as const;

/** Reports (P12, PRD 15.2 report names). */
export const REPORT_WORDS = {
  title: "Reports",
  description: "Weekly output, claim quality, and AI and collectors, from the data as it is now. Each count links to its list.",
  tabs: { weekly: "Weekly output", quality: "Claim quality", ai: "AI and collectors" }, // PRD 15.2
  week: "Week of",
  weekly: {
    triaged: "Facts triaged",
    accepted: "AI suggestions approved",
    qualified: "Leads qualified",
    ready: "Briefs Ready",
    outreach: "Sent · Replies · Meetings",
    onHold: "On hold (outreach is not built: owner decision 1)",
  },
  quality: {
    precision: "Sample precision",
    precisionNotMeasured: "Not measured yet: the sample review (a second person re-checks Proven facts) is not built.",
    contradicted: "Facts with sources that disagree",
    staleStages: "Deployed stages with no recent evidence",
    tierMix: "Tier mix",
    tierLabel: (t: number | null) => (t ? `Tier ${t}` : "Not scored"),
  },
  ai: {
    decided: "AI suggestions reviewed (30 days)",
    approvalRate: "Approval rate",
    costPerApproved: "Cost per approved suggestion",
    switchesOff: "Switches off",
    feeds: "Data sources and feeds",
    feed: "Feed",
    pagesMonth: "Pages this month",
    withFacts: "With a fact",
    yield: "Yield", // PRD glossary
    costMonth: "Cost this month",
    details: "Approval rate by prompt version, fact type and source, alerts and test-set scores: Settings › AI › Monitoring.",
  },
} as const;

/* ------------------------------------------------------------------ */
/* V7 sections (owner decision 18, 10 Nov 2026). Words from the V7 boards. */
/* ------------------------------------------------------------------ */

/** V7 Contacts and Contact record (boards V7_Contacts, V7_Contact, V7_AccContacts; rule 9.6, S-local-33). */
export const V7_CONTACT_WORDS = {
  title: "Contacts",
  description: (n: number) => `${n.toLocaleString("en-GB")} people named on saved pages, with their public work role. Professional information only.`,
  addContact: "Add contact",
  status: {
    champion: "Champion",
    decision_maker: "Decision maker",
    drone_advocate: "Drone advocate",
    not_relevant: "Not relevant",
  },
  statusNotSet: "Not checked yet",
  statusHelp:
    "Champion: spoke for drones in public and can influence buying. Decision maker: can influence buying, no pro-drone statement yet. Drone advocate: spoke for drones, no say in buying. Not relevant.",
  statusChoiceHelp: {
    champion: "Spoke for drones in public and can influence buying. Needs a Verified fact about their drone work at this account.",
    decision_maker: "Can influence buying, no pro-drone statement yet.",
    drone_advocate: "Spoke for drones, no say in buying.",
    not_relevant: "Not a target.",
  },
  proposedByAi: "AI suggestion", // § 2b
  proposedByAiInline: "AI suggestion",
  setByHand: (who: string | null, day: string | null) => `Set by hand${who ? ` by ${who}` : ""}${day ? ` on ${day}` : ""}`,
  former: "Former",
  email: { verified: "Verified", unverified: "Unverified", not_found: "Not found" },
  notDated: "Not dated",
  noEventKnown: "No event known",
  quickViews: { tier12: "At Tier 1–2 accounts", champions: "Champions", decisionMakers: "Decision makers", all: "All" },
  filters: { country: "Country", account: "Account", status: "Status", search: "Search", searchPlaceholder: "Name or town" },
  columns: { name: "Name", title: "Title", account: "Account", status: "Status", email: "Email", roleLastConfirmed: "Role last confirmed", whereToMeet: "Next event" },
  sortNote: "sorted by status, select rows to add to a campaign or export",
  howToRead:
    "A person sets the status; AI only proposes it. Email shows Verified when a work email has been checked, Unverified when one is found but not checked, and Not found when none is found.",
  accHowToRead: "Titles are as the page writes them. A person sets the status; AI only proposes it.",
  accFoot: (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? "contact" : "contacts"} · select rows to add to a campaign or export`,
  empty: "No contacts match these filters.",
  emptyAll: "No contacts yet. People named on saved pages show here once their work role is recorded.",
  clearFilters: "Clear filters",
  export: "Export",
  // Record page
  confirmStatus: "Confirm status",
  block: "Block",
  tabs: { overview: "Overview", activity: "Activity", history: "History" },
  keyFields: { status: "Status", email: "Email", roleLastConfirmed: "Role last confirmed", whereToMeet: "Next event" },
  noEvent: "No event",
  noneKnown: "None known",
  sections: { summary: "Summary", facts: "Facts", nextStep: "Next step", jobs: "Employment history", events: "Events", account: "Account", otherAccounts: "Other accounts", colleagues: "Colleagues", activity: "Activity", history: "History" },
  current: "Current",
  colleaguesAt: (account: string) => `Colleagues at ${account}`,
  warmPath: "Warm introduction", // § 2b
  activityAbout: "Everything recorded about this person, newest first: accepted facts, event appearances and warm paths from our CRM.",
  askAgent: "Ask Researcher", // the chat's name (owner decision 12)
  noFacts: "No facts about this person yet.",
  noJobs: "No job recorded.",
  noEvents: "No event appearances recorded.",
  activityFoot: (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? "fact" : "facts"} · newest first, not dated last`,
  activityEmpty: "Nothing recorded for this person yet.",
  historyEmptyTitle: "No changes recorded yet",
  historyEmpty: "Status, title and email changes will show here with who made them and when.",
  confirmTitle: "Confirm status",
  confirmReason: "Reason (optional)",
  confirmSave: "Save status",
  confirmDone: (label: string) => `Status set to ${label}.`,
  blockTitle: "Block",
  blockReason: "Reason",
  blockNote: "Note (optional)",
  blockSave: "Block",
  noAccount: "Not at an account yet",
  source: (n: number) => `${n} ${n === 1 ? "source" : "sources"}`,
  // Verify job (S-local-61): from a fact (dated by its page) or checked today with a note.
  verifyJob: "Verify job",
  verifyJobTitle: "Verify job",
  verifyJobHelp: "Role last confirmed takes the date of the page that shows the job, or today if you checked it yourself. A job counts for an MQL when it was confirmed in the last 12 months.",
  verifyFromFact: (day: string) => `From this fact, page dated ${day}`,
  verifyFactUndated: "This fact's page has no date, so it can't confirm the job.",
  verifyFactOld: "Older than 12 months: it won't count for an MQL.",
  verifyCheckedToday: "Checked today",
  verifyCheckedTodayHelp: "You checked it yourself today, for example on the agency's website, by phone or by email.",
  verifyWhere: "Where you checked",
  verifySave: "Verify job",
} as const;

/** V7 Events (V7-6, S-local-38): words copied from boards V7_Events, V7_Series, V7_Edition*. */
export const V7_EVENT_WORDS = {
  title: "Events",
  description: "Where our accounts speak, exhibit and attend. Upcoming editions first, then every series.",
  addEvent: "Add event",
  upcoming: "Upcoming editions",
  series: "Series",
  col: {
    edition: "Edition",
    date: "Date",
    place: "Place",
    whyGo: "Summary",
    goNoGo: "Go/No-Go",
    series: "Series",
    cadence: "Cadence",
    editions: "Editions",
    lastTime: "Target accounts attending", // ABM
    champions: "Champions",
    leads: "Leads",
    customers: "Customers",
    status: "Status",
    agenciesThere: "Accounts attending", // Cvent / HubSpot Marketing Events
    contact: "Contact",
    account: "Account",
    roleAtEvent: "Role at the event",
    whatShowed: "Quote",
    dock: "Dock",
    when: "When",
    owner: "Owner",
    goal: "Goal",
    topic: "Topic",
  },
  howToRead: "Counts count editions. Programme and exhibitor lists come in as pasted text or files when an event app cannot be read.",
  rankHelp: "Contacts and accounts at the latest edition: champions, accounts with an open lead, and customers. Each count opens that list.",
  notFound: "Not found yet",
  noUpcoming: "No upcoming editions",
  noUpcomingText: "Add an event from a page, pasted text or a team note.",
  noSeries: "No events yet",
  agencies: (n: number) => `${n} ${n === 1 ? "agency" : "agencies"}`,
  decision: { undecided: "Not decided", go: "Go", maybe: "Maybe", no_go: "No-Go" },
  kind: { visit: "Visit only", exhibit: "Exhibit (stand)", talk: "Give a talk", sponsor: "Sponsor", not_attending: "Not attending" },
  cadence: { annual: "Yearly", biennial: "Every 2 years", irregular: "Irregular", one_off: "Once" },
  eventType: { conference: "Conference", expo: "Expo", webinar: "Webinar", roundtable: "Roundtable", summit: "Summit" },
  editionStatus: { expected: "Expected", confirmed: "Confirmed", past: "Past", cancelled: "Cancelled" },
  meetingStatus: { planned: "Planned", held: "Held", cancelled: "Cancelled" },
  // Series record
  seriesContext: "Event series",
  addEdition: "Add edition",
  nextEditionLine: (status: string, date: string) => `Next edition ${status.toLowerCase()}: ${date}`,
  noNextEdition: "No next edition known",
  kfEditions: "Editions",
  kfEditionsNote: "In our records",
  kfNextEdition: "Next edition",
  kfAgenciesLastTime: "Accounts attending",
  presentedIn: (label: string) => `Presented in ${label}`,
  kfReturning: "Repeat attendees", // event marketing (Cvent, Bizzabo); QA 11 Nov 2026
  kfReturningNote: "Across editions",
  returningHelp: "Contacts seen at two or more editions of this event.",
  editionsTitle: "Editions",
  notPublished: "Not published yet",
  presented: "presented",
  didNotAttend: "Secura did not attend",
  returningTitle: "Repeat attendees",
  noneYet: "None yet",
  returningEmpty: "A contact who attends two or more editions shows here.",
  organiser: "Organiser",
  // Edition record
  previousEdition: (label: string) => `Previous edition: ${label}`,
  previousEditionTitle: "Previous edition",
  seriesLink: (name: string) => `Series: ${name}`,
  goNoGoLine: { undecided: "Go/No-Go not decided", go: "Go", maybe: "Maybe", no_go: "No-Go" },
  decide: "Decide Go/No-Go",
  tabs: { overview: "Overview", accounts: "Accounts", exhibitors: "Exhibitors", notes: "Notes", programme: "Programme", attendees: "Attendees", meetings: "Meetings", outcome: "Outcome" },
  kfWithDock: "With a dock",
  kfContactsExpected: "Contacts attending",
  programmeNotPublished: "Programme not published",
  fromProgramme: "From the programme",
  kfCallForSpeakers: "Call for speakers closes",
  notFoundShort: "Not found",
  callForSpeakersNote: "Last day to propose a talk. Ask the organiser",
  noneFound: "None found",
  whyGo: "Summary",
  participation: "Participation",
  howTakePart: "Participation type", // event marketing
  participationHelp: "After you choose, you set who is responsible and the budget. Results (accounts met, meetings, deals moved) are logged on the Outcome tab after the event.",
  undecided: "Undecided",
  ownerLabel: "Owner",
  budgetLabel: "Budget",
  currencyLabel: "Currency",
  noteLabel: "Note",
  decidedBy: (who: string, day: string) => `Decided by ${who} on ${day}`,
  notSet: "Not set",
  exhibitorsIn: (label: string) => `Exhibitors in ${label}`,
  more: (n: number) => `+${n} more`,
  // Programme
  programme: "Programme",
  programmeEmptyText: (label: string) => `The organiser has not published the ${label} programme. A saved search on its site adds it when it appears; a pasted programme or PDF also works.`,
  addProgramme: "Add programme as a page",
  lastEdition: "Last edition",
  lastEditionLine: (label: string, n: number) => `${label}: ${n} ${n === 1 ? "demo or presentation" : "demos and presentations"}`,
  seeExhibitors: "See exhibitors",
  // Exhibitors
  exhibitors: "Exhibitors",
  showingEdition: (thisLabel: string, prevLabel: string) => `The ${thisLabel} list is not published yet. Showing the ${prevLabel} edition.`,
  agenciesAt: (n: number, label: string) => `${n} ${n === 1 ? "agency" : "agencies"} at the ${label} edition`,
  noExhibitors: "No exhibitors known yet",
  noExhibitorsText: "Exhibitor lists come in as a saved page, pasted text or a file.",
  marketLink: (country: string) => `${country} market`,
  // Attendees
  attendees: "Attendees",
  addAttendees: "Add attendees",
  noAttendees: "No attendees known yet",
  noAttendeesText: "Attendees come from the programme, a registration list or the team. Our contacts and target accounts are flagged when they appear.",
  targetExpected: "Target accounts attending", // § 2b Events
  noneKnownYet: "None known yet",
  views: { all: "All", champions: "Champions", leads: "Leads", customers: "Customers" },
  flags: { champion: "Champion", lead: "Lead", customer: "Customer", target: "Target account" },
  none: "None",
  // Meetings
  meetings: "Meetings",
  addMeeting: "Add meeting",
  noMeetings: "No meetings planned",
  noMeetingsText: "The team adds meetings before or during the event. Each one links to the contact and shows on the account Activity.",
  whoToMeet: "Target accounts", // ABM
  exhibitedLastTime: "Exhibited last time",
  markHeld: "Mark held",
  cancel: "Cancel meeting",
  // Outcome
  roi: "Event ROI",
  roiAbout: "Shown after the event, and only if the Go/No-Go is Attend, Exhibit, Speak or Sponsor. It compares what we spent with what came back.",
  cost: "Cost",
  costAbout: "From the budget set at Go/No-Go",
  accountsMet: "Accounts met",
  accountsMetAbout: "From meetings logged at the event",
  activitySince: "Activity since",
  activitySinceAbout: "New contacts, stage changes and inbound requests from those accounts",
  inbound: "Inbound requests",
  inboundAbout: "Requests that name this event as the source",
  status: "Status",
  notStarted: "Not started",
  notStartedUndecided: "The Go/No-Go is not decided, so there is nothing to measure yet.",
  notStartedBefore: "The event has not ended yet. Event ROI is shown after the event.",
  noGoText: "We are not attending, so there is no ROI.",
  completed: "Completed",
  completedText: "Measured from meetings marked held and records added since the event ended.",
  previousNoRoi: (label: string) => `${label}: Secura did not attend, so there is no ROI.`,
  previousRoi: (label: string, met: number) => `${label}: ${met} ${met === 1 ? "account" : "accounts"} met.`,
  noPrevious: "No previous edition",
  // Forms
  save: "Save",
  eventName: "Event name",
  year: "Year",
  city: "City (optional)",
  country: "Country (optional)",
  whereFrom: "Where is the event from?",
  sourcePage: "A web page",
  sourceText: "Pasted text",
  sourceNote: "Our team saw it",
  pageAddress: "Page address",
  textLabel: "Text that names the event",
  textFrom: "Where is this text from?",
  publisher: "Who published this?",
  howKnow: "How do you know?",
  startDate: "Start date (optional)",
  endDate: "End date (optional)",
  eventWebsite: "Event website (optional)",
  contactLabel: "Contact",
  searchContact: "Search contacts by name",
  accountLabel: "Account (optional)",
  accountHint: "Leave empty to use the contact's current account.",
  roleLabel: "Role at the event",
  topicLabel: "Topic (optional)",
  whenLabel: "When (optional)",
  goalLabel: "Goal (optional)",
  noMatches: "No contacts match.",
  done: {
    decided: "Go/No-Go saved.",
    meeting: "Meeting added. It shows on the account Activity.",
    meetingStatus: "Meeting updated.",
    attendee: "Attendee added.",
    edition: (label: string) => `Added the ${label} edition.`,
  },
} as const;

/** V7 Accounts list and Account record (boards V7_Accounts, V7_Acc*, V7_KundliView). Words copied from the boards. */
export const V7_ACCOUNT_WORDS = {
  title: "Accounts",
  playbookLabel: "Playbook", // board V7_AccOverview: "Playbook: …" under What to say
  description: (n: number, countries: number) =>
    `${n.toLocaleString("en-GB")} public-safety agencies in ${countries} ${countries === 1 ? "country" : "countries"}. The list opens on agencies with a dock; every agency is one tap away.`,
  addAccount: "Add account",
  quickViews: { dock: "With a dock", flytforce: "In FlytForce", tier1: "Tier 1", tier2: "Tier 2", all: "All" },
  filters: { country: "Country", agencyType: "Agency type", dockStage: "Dock stage", owner: "Owner", search: "Search", searchPlaceholder: "Name or town", noOwner: "No owner" },
  columns: {
    account: "Account",
    dockStage: "Dock stage",
    evidence: "Evidence",
    tier: "Tier",
    freshness: "Freshness",
    topContact: "Top contact",
    kundli: "Kundli",
    nextStep: "Next step",
    // Decision 30 (23 Nov 2026): Dock Radar 2.0's Organizations columns.
    agencyType: "Agency type",
    country: "Country",
    docks: "Docks",
    dock: "Dock",
    primaryContact: "Primary contact",
    latestSource: "Latest source",
  },
  // Decision 30: the Docks / Dock cells and the sites under an account.
  docksHelp: "Docks at the account's sites. “4+” means at least 4: some sources name a site without a count, and a site with no count counts as 1.",
  dockHelp: "The dock models the sources name. Unknown: a source shows a dock but not who makes it.",
  verifiedDjiDock: "Verified DJI dock",
  sitesButton: (n: number) => `${n} ${n === 1 ? "site" : "sites"}`,
  siteNotNamed: "Site not named",
  makerUnknown: "Unknown",
  runBy: (names: string) => `Run by ${names}`,
  sourcesDisagree: "Sources disagree",
  docksFoot: (docks: string) => `${docks} docks in these rows`,
  listSortNote: "sorted by tier, then score",
  evidenceHelp: "Verified: an official record or 2 independent sources. Likely: one good source. Single weak source: not enough yet.",
  freshnessHelp: "Age of the newest fact: Fresh under 6 months, Ageing 6 to 12, Stale over 12.",
  notScored: "Not scored",
  noStage: "Not set",
  nobodyNamed: "Nobody named",
  emailState: { verified: "Email verified", unverified: "Email not checked", not_found: "No email" },
  generate: "Generate",
  open: "Open",
  empty: "No rows match these filters.",
  sortNote: "sorted by tier, then score, select rows to assign, add to a campaign or export",
  howToRead: "Tier and score are computed by code from accepted facts. Next step is worded by AI from the missing part; a person picks what to do.",
  bulk: { assignOwner: "Assign owner", addToCampaign: "Add to campaign", exportCsv: "Export CSV" },
  addModal: {
    title: "Add account",
    body: "The name goes to Match review first, so it is never added twice.",
    name: "Name",
    namePlaceholder: "Official name",
    country: "Country",
    website: "Website",
    ok: "Add",
    done: "Added to Match review.",
  },
  assignModal: { title: "Assign owner", owner: "Owner", ok: "Assign" },
  // Account record
  owner: (name: string | null) => `Owner: ${name ?? "Not set"}`,
  findChampion: "Find a champion",
  addToOutreach: "Add to outreach",
  kundli: "Kundli",
  kundliNotGenerated: "Not generated yet. About 15 minutes; it saves every page it reads and sends what it finds to review.",
  kundliLine: (version: number, day: string) => `Version ${version}, generated ${day}.`,
  kundliChanged: (n: number) => `${n} ${n === 1 ? "record" : "records"} changed since.`,
  generateKundli: "Generate Kundli",
  regenerate: "Regenerate",
  exampleKundli: "Example Kundli",
  openKundli: "Open Kundli",
  generating: "Generating the Kundli. This takes about 15 minutes; you can leave this page.",
  keyFields: { dockStage: "Dock stage", droneStage: "Drone stage", evidence: "Evidence", tier: "Tier", freshness: "Freshness" },
  // S-local-45 (owner, 11 Nov 2026): Dock stage = facts about the dock / DFR programme; Drone stage = any drone use.
  noDockStage: "Not known yet",
  droneStageLine: (stage: string) => `Drone stage: ${stage}`,
  expansion: (stage: string) => `Expansion: ${stage}`,
  dockStageHelp: "How far the dock or DFR programme has got, from facts about the dock only. It only goes up; only a newer Ended brings it down. Drone stage counts any drone use.",
  heldEnded: (n: number) => `${n === 1 ? "An Ended fact has" : `${n} Ended facts have`} no date from the page, so the stage is not ended: date to check.`,
  score: (n: number) => `Score ${n}`,
  newestFact: (day: string) => `Newest fact: ${day}`,
  tabs: { overview: "Overview", contacts: "Contacts", activity: "Activity", procurement: "Procurement", sources: "Sources", history: "History" },
  sections: {
    summary: "Summary",
    whoToContact: "Primary contact", // Salesforce / HubSpot contact roles
    whyNow: "Trigger event", // trigger-event selling; the brief's "trigger" (rule 9.10)
    whatToSay: "Talking points", // sales enablement
    openQuestions: "Open questions", // field contract (secura-intelligence-ui)
    whereToMeet: "Next event",
    dockStage: "Dock stage",
    gaps: "Missing data",
    contacts: "Contacts",
    related: "Related accounts",
    procurement: "Procurement",
    stillToFind: "Missing data",
    activity: "Activity",
    purchaseHistory: "Purchase history",
    openTenders: "Open tenders",
    missingData: "Missing data",
    researchedWith: "Data sources", // Airbyte / Fivetran; Settings › Data sources
    savedPages: "Saved pages",
    byKind: "Source type",
    history: "Audit log", // Salesforce / GitHub "Audit log"
  },
  askAgent: "Ask Researcher", // the chat's name (owner decision 12)
  noEvent: "No event known",
  noEmailYet: "No email or phone yet",
  // Activity
  activityCount: (n: number) => `${n} accepted ${n === 1 ? "fact" : "facts"} · newest first, not dated last`,
  activityFilters: { all: "All", dock: "Dock", money: "Money", stage: "Stage" },
  activityKind: { stage: "Stage", money: "Money", dock: "New dock" },
  quoteAndSource: "Quote and source",
  pendingReview: "Pending review",
  activityEmpty: "No activity yet.",
  // Procurement
  foundInRecords: "Found in records",
  notFoundYet: "Not found yet",
  noPurchases: "No purchase found in records yet.",
  noOpenTenders: "No open tender for this account.",
  // Sources
  sourcesIntro: "Every page the research saved for this account. The last column says how many facts on this account came from each page; click it to see them.",
  sourceColumns: { page: "Page", publisher: "Publisher", kind: "Source type", published: "Published", saved: "Saved", facts: "Facts used on this account" },
  publishedHelp: "The date the page itself states it was published. Saved is the day we stored our copy.",
  noPublishDate: "Not stated",
  sourcesSortNote: "newest published first; pages with no publish date by the day saved",
  factsHelp: "Facts taken from this page that a person checked and accepted. Only these appear on the account.",
  facts: (n: number) => `${n} ${n === 1 ? "fact" : "facts"}`,
  sourcesFoot: (total: number, shown: number) => `${total} saved ${total === 1 ? "page" : "pages"}, ${shown} shown, newest saved first`,
  sourcesHowToRead: "Each saved page is kept exactly as it was read. Open one to see its quotes and which facts came from it.",
  openResearchSources: "Open Research sources",
  fromShown: (n: number) => `From the ${n} ${n === 1 ? "page" : "pages"} shown`,
  fromAll: (n: number) => `All ${n} saved ${n === 1 ? "page" : "pages"}`,
  noSources: "No saved pages for this account yet.",
  // History
  historyColumns: { when: "When", what: "Field", from: "From", to: "To", source: "Source", by: "By" },
  historyEmptyTitle: "No changes recorded yet",
  historyEmpty:
    "History starts when the nightly change job runs. Until then, the facts and their dates are on Activity. A value set by hand will show here as Set by hand, with who and when.",
  historyMembers: "History is visible to approvers and admins.",
  // Kundli document
  kundliTitle: (name: string) => `Kundli: ${name}`,
  kundliExample: (n: number) =>
    `Example built from the ${n} accepted ${n === 1 ? "fact" : "facts"}. A generated Kundli adds web research and runs about 20 pages as a PDF.`,
  contents: "Contents",
  kundliSections: [
    "Executive summary",
    "Internal history",
    "Organisation",
    "Budget and investment signals",
    "Ownership and signal sources",
    "Account status and expansion",
    "People to contact",
    "Strategic assessment",
    "Country presence",
  ],
  otherSections: "The other sections fill in when generated.",
  citesFacts: (n: number) => `Cites ${n} accepted ${n === 1 ? "fact" : "facts"}`,
  kundliNotFact: "A research document, not a fact. Facts come only from the review screen.",
} as const;

/** V7 Signals and notifications (boards V7_Signals, V7_SignalsTender; rule 9.15; S-local-35/36). */
export const V7_SIGNAL_WORDS = {
  title: "Signals",
  description: (n: number) =>
    `${n.toLocaleString("en-GB")} ${n === 1 ? "signal" : "signals"} in the last 15 months, newest first. Accepted facts and official records raise a signal; a record not yet matched or reviewed says Pending review.`,
  export: "Export",
  quickViews: { all: "All", priority: "Priority", money: "Money", bids: "Bids", new_dock: "New dock", competitor: "Competitor", waiver: "Waivers (permissions)", check_needed: "Sources disagree" },
  filters: { type: "Type", country: "Country", agencyType: "Agency type", reviewState: "Review state", search: "Search", searchPlaceholder: "Name or town" },
  reviewStates: { reviewed: "Reviewed", pending_review: "Pending review" },
  columns: { date: "Date", type: "Type", account: "Account", what: "Description", evidence: "Evidence" },
  typeHelp:
    "Set by a rule: Money (tenders), New dock, Competitor, Waiver (a permission to fly, such as a council camera-drone permission), Sources disagree, Stage change, Job change, Event",
  types: { money: "Money", new_dock: "New dock", competitor: "Competitor", waiver: "Waiver", check_needed: "Sources disagree", stage_moved: "Stage change", expansion: "Expansion", people: "Job change", event: "Event" },
  notMatched: "(not matched)",
  pendingReview: "Pending review",
  priority: "Priority",
  actThisWeek: "Priority", // Salesforce / HubSpot Priority
  foot: (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? "signal" : "signals"} · newest first, not dated last`,
  howToRead: "Each row is one change in an accepted fact. The evidence line is written by code; the quote and the AI reason open in the side panel.",
  empty: "No signals match these filters.",
  clearFilters: "Clear filters",
  rollUpTitle: (n: number) => `${n.toLocaleString("en-GB")} more Priority ${n === 1 ? "signal" : "signals"}, by type and country`,
  // Evidence line (written by code)
  officialRecord: (register: string | null) =>
    register ? `Official record (${/^[a-z]{2,5}$/.test(register) ? register.toUpperCase() : register})` : "Official record",
  sources: (n: number) => `${n} ${n === 1 ? "source" : "sources"}`,
  accountRecord: "Account record",
  contactRecord: "Contact record",
  eventRecord: "Event record",
  // What changed
  tenderOpened: (t: string) => `Tender opened: ${t}`,
  tenderAwarded: (t: string) => `Tender awarded: ${t}`,
  tenderPlanned: (t: string) => `Planning notice: ${t}`,
  waiverIssued: (t: string) => `Waiver issued: ${t}`,
  stageMoved: (from: string | null, to: string | null) => `Dock stage moved${from ? ` from ${from}` : ""} to ${to ?? "none"}`,
  // S-local-45: a plan, tender or pilot for more after the Dock stage went live.
  expansionLine: (step: string, dockStage: string | null) => `Expansion: ${step}${dockStage ? ` (Dock stage ${dockStage})` : ""}`,
  contactJoined: (name: string, status: string) => `${name} joined (${status})`,
  contactLeft: (name: string, status: string) => `${name} left (${status})`,
  attends: (event: string) => `At ${event}`,
  sourcesDisagree: "Sources disagree",
  stages: { intent: "Intent", pilot: "Pilot", procurement: "Procurement", deployed: "Deployed", expanded: "Expanded", ended: "Ended" } as Record<string, string>,
  contactStatus: { champion: "Champion", decision_maker: "Decision maker" } as Record<string, string>,
  // Drawer
  drawerEyebrow: (type: string) => `Signal · ${type}`,
  ruleFired: (rule: string) => `Rule: ${rule}`,
  setByRule: (type: string) => `Set by a rule: ${type}`,
  priorityRules: {
    new_verified_dji_dock: "New Verified DJI dock",
    dock_tender_open: "Dock tender open or closing",
    dock_tender_closing: "Dock tender open or closing",
    stage_moved_up: "Stage moved up",
    expansion_at_dji_dock: "Expansion at a DJI dock account",
    contact_joined: "Champion or waiver change",
    contact_left: "Champion or waiver change",
    waiver_issued: "Champion or waiver change",
    waiver_expiring: "Champion or waiver change",
  },
  whyItMatters: "Insight", // Salesforce Einstein Account Insights
  reviewRecord: "Open in Review queue",
  openFullRecord: "Open full record",
  matchReview: "Match review",
  notFound: "This signal is no longer in the list.",
  keys: {
    account: "Account",
    country: "Country",
    agencyType: "Agency type",
    date: "Date",
    evidence: "Evidence",
    buyer: "Buyer",
    notice: "Notice",
    published: "Published",
    deadline: "Deadline",
    value: "Value",
    operator: "Operator",
    issued: "Issued",
    expires: "Expires",
    reference: "Reference",
  },
  notStated: "Not stated",
  notFoundYet: "Not found yet",
  // Tender drawer › Bid
  tenderStatus: { open: "Tender open", early: "Planning notice", awarded: "Tender awarded", other: "Tender" },
  bidNotDecided: "Bid/No-Bid not decided",
  bid: "Bid",
  decision: "Decision",
  decisionChoices: { undecided: "Not decided", bid: "Bid", no_bid: "No bid" },
  reason: "Reason",
  note: "Note",
  owner: "Owner",
  partner: "Partner",
  deadline: "Deadline",
  notSet: "Not set",
  bidSteps: ["Bid/No-Bid pending", "Bid, then Proposal, then Submitted", "Closed won, Closed lost or Withdrawn"],
  bidStays: "Bids stay in this app. Nothing is written to FlytForce or Argus. A person sets every stage.",
  saveDecision: "Save decision",
  bidStage: (s: string) => `Bid stage: ${s}`,
  openBids: "Open in Bids",
  // Notifications bell
  bell: {
    label: "Notifications",
    markAllRead: "Mark all as read",
    nothingNew: "Nothing new.",
    reviewLine: (n: number) => `${n.toLocaleString("en-GB")} AI suggestions to review`,
    cameBack: (n: number) => `${n.toLocaleString("en-GB")} blocked items came back`,
    tendersClosing: (n: number) => `${n.toLocaleString("en-GB")} tenders closing soon`,
    reviewQueue: "Review queue",
    signals: "Signals",
    accounts: "Accounts",
    allRead: "Marked as read.",
  },
  // Watch
  watch: "Watch",
  watching: "Watching",
  watched: "You will be notified of changes to this account.",
  unwatched: "You will no longer be notified of changes to this account.",
} as const;

/** V7 Leads list and board (boards V7_Leads, V7_LeadsBoard; rule 9.12; S-local-34). Words copied from the boards. */
export const V7_LEAD_WORDS = {
  title: "Leads",
  description:
    "Marketing Qualified Lead (MQL): a Verified DJI dock of its own, Tier 1 or 2, and an approachable champion, qualified by the owner.",
  boardDescription: "Board view: our progress with each lead. Cards move when a contact is found, added to outreach, replies, or a deal is created.",
  viewToggle: { label: "View", list: "List", board: "Board" },
  qualify: "Qualify",
  disqualify: "Disqualify",
  // S-local-69: lift a person's disqualification ("Undo", the same word as Auto-accept's Undo, decision 23).
  undo: "Undo",
  breadcrumbBoard: "Board",
  quickViews: { mql: "MQL", one_step_away: "1 criterion missing", candidate: "Would qualify", disqualified: "Disqualified" }, // § 2b Qualification
  columns: { account: "Account", tier: "Tier", evidence: "Evidence", missing: "Missing", next: "Next step", owner: "Owner", contact: "Champion or Decision maker", mqlSince: "MQL since" },
  help: {
    missing: "Which part of an MQL is still missing: a Verified DJI dock of its own, an approachable champion, or Tier 1 or 2.",
    next: "One suggested next step from what is missing. Nothing runs until you click it.",
  },
  missing: {
    confirmed_dji_dock: "A Verified DJI dock",
    dji_dock_not_live: "A DJI dock at Pilot, Deployed or Expanded",
    dji_dock_too_old: "A DJI dock proof from the last 24 months",
    approachable_champion: "A champion",
    tier: "Tier 1 or 2",
    nothing: "Nothing",
  },
  needs: {
    confirmed_dji_dock: "needs a Verified DJI dock",
    dji_dock_not_live: "needs a DJI dock at Pilot, Deployed or Expanded",
    dji_dock_too_old: "needs a DJI dock proof from the last 24 months",
    approachable_champion: "needs a champion",
    tier: "needs Tier 1 or 2",
  },
  tier: (tier: number | null) => (tier === null ? "Not scored" : `Tier ${tier}`),
  tierShort: (tier: number | null) => (tier === null ? "Not scored" : `Tier ${tier}`),
  withSales: (crm: string) => `With sales: open deal in ${crm}. Shown here for reference; sales owns the next step.`,
  // Table cell (owner, 18 Nov 2026: the full sentence wrapped to three lines); the sentence stays as its tooltip. "Open deal" is the Salesforce term.
  withSalesShort: (crm: string) => `Open deal in ${crm}`,
  score: (n: number) => `Score ${n}`,
  sortedBy: (column: string, dir: "asc" | "desc") => `sorted by ${column.toLowerCase()}, ${dir === "asc" ? "ascending" : "descending"}`,
  mqlSince: (day: string) => `MQL since ${day}`,
  disqualifiedOn: (reason: string, day: string) => `${reason}, ${day}`,
  noOwner: "No owner",
  sortNote: "sorted by tier, then score",
  howToRead:
    "An approachable contact is a Champion or Decision maker whose role was confirmed in the last 12 months and who is not on the suppression list. An opted-out email still blocks. Only the owner qualifies an MQL, with a reason.",
  summary: (mql: number, oneStep: number, candidates: number) =>
    mql > 0
      ? `${mql} MQL. ${oneStep} with 1 criterion missing, ${candidates} would qualify.`
      : `No MQL yet. ${oneStep} with 1 criterion missing, ${candidates} would qualify.`,
  empty: "No rows match these filters.",
  emptyAll: "No account would qualify or has 1 criterion missing yet.",
  filters: { country: "Country", owner: "Owner", tier: "Tier", search: "Search", searchPlaceholder: "Account name" },
  tierOptions: { "1": "Tier 1", "2": "Tier 2" },
  board: {
    columns: {
      researching: "Researching",
      ready_to_contact: "Ready to contact",
      in_outreach: "In outreach",
      replied: "Replied",
      meeting_booked: "Meeting booked",
      handed_to_sales: "Handed to sales",
      not_now: "Not now",
    },
    empty: {
      researching: "Empty",
      ready_to_contact: "No MQL yet",
      in_outreach: "Empty",
      replied: "Empty. Cards arrive when lemlist reports a reply.",
      meeting_booked: "Empty. Cards arrive when a meeting is logged.",
      handed_to_sales: "Empty",
    },
    handedNote: "Open deals in FlytForce; deal stage shown read-only",
    more: (n: number) => `+${n} more`,
    notNow: (n: number) => `Not now: ${n} · every move is written to the account History with a reason`,
    dealStage: (crm: string, status: string) => `${crm}: ${status}`,
  },
  modal: {
    title: "Qualify as MQL",
    description: "Only an approver or admin qualifies. The database checks every part again.",
    account: "Account",
    dockFact: "Dock fact",
    contact: "Approachable contact",
    note: "Note (optional)",
    submit: "Qualify",
    cancel: "Cancel",
    noCandidates: "No account meets every part yet.",
    search: "Search",
    searchPlaceholder: "Account or contact name",
    shown: (shown: number, total: number) => (shown === total ? `${total} to choose from` : `${shown} of ${total} shown`),
    noMatch: "No account or contact matches the search.",
    disqualifyTitle: "Disqualify",
    reason: "Reason",
    reasonNote: "Note",
    reasonNoteHint: "Required when the reason is Other.",
    disqualifyAccountDescription: "This account is not an MQL. Automation will not qualify it while it is disqualified; a person can still qualify it.",
    undoTitle: "Undo disqualification",
    undoDescription: "The account goes back to its MQL criteria. Automation can qualify it again when every criterion is met.",
  },
  crm: { flytforce: "FlytForce", argus: "Argus" },
} as const;

/**
 * Account record › Overview › Lead qualification card (remediation plan Phase 1 item 4, 18 Nov 2026): each MQL
 * criterion of rule 9.12 with Met / Not met and the plain reason. Words: "Lead qualification" (Salesforce, HubSpot),
 * "Champion" / "Decision maker" (MEDDIC), "Suppression list" (email marketing), "MQL" (marketing funnel).
 */
export const ACCOUNT_LEAD_WORDS = {
  title: "Lead qualification",
  criteria: {
    dock: "Verified DJI dock",
    contact: "Champion or Decision maker",
    tier: "Tier 1 or 2",
    suppression: "Suppression list",
  },
  met: "Met",
  notMet: "Not met",
  notChecked: "Not checked",
  headline: {
    mql: (day: string, by: string | null) => `MQL since ${day}${by ? `, qualified by ${by}` : ""}.`,
    candidate: "Meets every criterion. Ready to qualify.",
    oneStep: (part: string) => `1 criterion missing: ${part}.`,
    notYet: (n: number) => `No MQL yet: ${n} ${n === 1 ? "criterion" : "criteria"} not met.`,
    tierFirst: "No MQL yet: only Tier 1 or Tier 2 accounts can be an MQL.",
    disqualified: (reason: string, day: string | null) => `Disqualified: ${reason}${day ? `, ${day}` : ""}.`,
    flagged: (what: string) => `Flagged: ${what}.`,
  },
  /** Why a criterion is not met, by the rule's missing-part key; unknown keys fall back to `otherMissing`. */
  missing: {
    confirmed_dji_dock: "No Verified DJI dock fact at this agency yet. A parent body's dock does not count.",
    dji_dock_not_live: "DJI dock not in use (planned or ended).",
    dji_dock_too_old: "DJI dock proof older than 24 months.",
    approachable_champion: "No contact here is an approachable Champion or Decision maker yet.",
    scuba_tier: "Only Tier 1 or Tier 2 accounts can be an MQL.",
    tier: "Only Tier 1 or Tier 2 accounts can be an MQL.",
  } as Readonly<Record<string, string>>,
  otherMissing: "Another MQL criterion is not met.",
  noContacts: "No Champion or Decision maker named yet.",
  approachable: (names: string, more: number) => `Approachable: ${names}${more > 0 ? ` +${more} more` : ""}.`,
  tierValue: (tier: number | null) => (tier === null ? "Not scored yet." : `Tier ${tier}.`),
  tierOnly: "Checked only for Tier 1 or 2 accounts.",
  notListed: "Not on the suppression list: no customer, open deal or do-not-contact record.",
  /** "Open deal in FlytForce: PZ Westkust". */
  listedCrm: (reason: string, crm: string, name: string | null) => `${reason} in ${crm}${name ? `: ${name}` : ""}.`,
  listed: (reason: string) => `${reason}.`,
  salesOwns: "Sales owns the next step.",
  onSuppressionList: "on the suppression list",
  links: {
    openFact: "Open fact",
    allFacts: "All facts",
    findChampion: "Find champion",
    verifyJob: "Verify job",
    openContact: "Open contact",
    leads: "Leads",
  },
} as const;

/** V7 Dashboard (V7-9, board V7_Dashboard). Words copied from the board; numbers come from data. */
export const V7_DASHBOARD_WORDS = {
  title: "Dashboard",
  kpi: {
    mql: "MQLs",
    mqlNote: "Accounts ready to hand to sales",
    oneStep: "1 criterion missing", // § 2b Qualification
    priority: "Priority signals",
    priorityNote: "Reviewed, newest first",
    tenders: "Open dock tenders",
    tendersNote: "Public tenders with no winner yet",
  },
  /** What one-step-away accounts still miss, in the board's phrasing ("missing a champion"). */
  part: {
    confirmed_dji_dock: "a Verified DJI dock",
    dji_dock_not_live: "a DJI dock at Pilot, Deployed or Expanded",
    dji_dock_too_old: "a DJI dock proof from the last 24 months",
    approachable_champion: "a champion",
    tier: "Tier 1 or 2",
  },
  priorityTitle: "Priority",
  prioritySub: (n: number) => `${n} ${n === 1 ? "signal" : "signals"}, newest first`,
  allSignals: "All signals",
  whatHappened: "Description", // Salesforce Activity "Description"
  whyItMatters: "Insight", // Salesforce Einstein Account Insights
  source: "Source",
  openTender: "Open tender",
  noPriority: "No Priority signal this week.",
  byCountry: "By country",
  allMarkets: "All markets",
  countryCols: { country: "Country", priority: "Priority", accounts: "Accounts", dji: "Accounts with known DJI Docks", tenders: "Open tenders" },
  noCountry: "No country with a dock yet.",
  oneStepTitle: "Leads: 1 criterion missing",
  missing: (part: string) => `missing ${part}`,
  allLeads: "All leads",
  noOneStep: "No account has 1 criterion missing yet.",
  waitingTitle: "Review queue",
  waiting: {
    suggestions: (n: number) => (n === 1 ? "AI suggestion" : "AI suggestions"),
    names: (n: number) => (n === 1 ? "name to match" : "names to match"),
    errors: (n: number) => (n === 1 ? "processing error" : "processing errors"),
    cameBack: (n: number) => (n === 1 ? "blocked item came back" : "blocked items came back"),
  },
  nothingWaiting: "Nothing to review.",
  openReview: "Open Review queue",
  editionsTitle: "Upcoming editions",
  championsAttending: (n: number) => `${n} ${n === 1 ? "champion" : "champions"} attending`,
  allEvents: "All events",
  kundlisTitle: "Kundlis",
  kundliNone: "None generated yet.",
  kundliReady: (n: number) => `${n} ready`,
  kundliChanged: (n: number) => `${n} changed since`,
  kundliMissing: (n: number) => `${n} Tier 1–2 ${n === 1 ? "account" : "accounts"} with a DJI dock ${n === 1 ? "has" : "have"} none.`,
  recordsChanged: (n: number) => `${n} ${n === 1 ? "record" : "records"} changed since`,
  allAccounts: "All accounts",
  /* card UI (12 Nov 2026): chart and Priority table */
  signalsByWeek: "Signals by week",
  signalsByWeekNote: (n: number) => `${n} reviewed in the last 12 weeks`,
  noSignalsByWeek: "No reviewed signal in the last 12 weeks.",
  djiByCountryNote: "Verified and not yet verified",
  cols: { account: "Account", type: "Type", action: "Next best action" },
  loading: "Loading…",
  couldNotLoad: (what: string) => `Could not load ${what}.`,
  retry: "Retry",
} as const;


// V7-7: Review queue, Add page, Settings words (boards V7_Review*, V7_AddPage, V7_Set*).
export { V7_REVIEW_WORDS, V7_ADD_PAGE_WORDS, V7_SETTINGS_WORDS } from "./words-v7-admin";
export { DATA_CHECK_WORDS } from "./words-checks"; // S-local-65 nightly data checks

/** Screen rule (owner decision 5): never show rule numbers, FR ids, phase names or S-local codes. Strips "(P6c)", "(S-local-43)", "(NFR-6)", "(PRD 15.2 …)" etc. from stored notes. */
export function screenNote(note: string | null | undefined): string {
  if (!note) return "";
  return note
    .replace(/\s*\((?:[^()]*?\b(?:S-local-\d+|S-\d+|P\d+[a-z+]*|V7-\d+[a-z]?|N?FR-[A-Z]+-?\d+|NFR-\d+|PRD [\d.]+|rule \d+\.\d+)\b[^()]*)\)/g, "")
    .replace(/\s+([.,;])/g, "$1")
    .trim();
}

/**
 * S-local-44 (owner, 11 Nov 2026): a force taking part in a national program.
 * Words from Salesforce Nonprofit Cloud Program Management (Program, Program
 * member) under the CRM "Related accounts" list.
 */
export const PROGRAM_WORDS = {
  programLine: (name: string) => `Program: ${name}`,
  memberLine: "Program member",
  members: "Program members",
  membersHelp: "Forces and services that take part in a program this account runs. Each one's stage and docks come from its own facts; nothing passes along the link.",
  noDock: "No dock fact",
  makerNotNamed: "Dock, maker not named",
  add: "Add program",
  addTitle: "Add program",
  addBody: "Link this account to the account that runs a program it takes part in. Docks, stages and money are never passed along the link.",
  programAccount: "Account that runs the program",
  programAccountHint: "Start typing; pick a name from the list.",
  proof: "Proof",
  proofHint: "An Initiative fact on this account, with its quote.",
  noFact: "This account has no Initiative fact yet. Add one from a page that names this account in the program, then link it here.",
  reason: "Note (optional)",
  addOk: "Add program",
  end: "End",
  endTitle: (name: string) => `End program link: ${name}`,
  endDate: "End date",
  endReason: "Why",
  endOk: "End link",
} as const;

/**
 * Markets › country priority (rule 9.14), QA 11 Nov 2026. "Override" is the Salesforce / HubSpot word for
 * a hand-set value that replaces a calculated one; "Calculated" is the value the rule gives.
 */
export const COUNTRY_PRIORITY_WORDS = {
  override: "Override priority",
  overrideTitle: (country: string) => `Override priority: ${country}`,
  overrideAbout: (calculated: string) => `The calculated priority is ${calculated}. It stays visible next to the value you set.`,
  useCalculated: "Use the calculated priority",
  calculated: "Calculated priority",
  calculatedNote: (p: string) => `calculated: ${p}`,
  calculatedHelp:
    "What the rule gives from the evidence: High = 2 or more Verified DJI docks and no legally binding rule against Chinese drones for police or fire; Medium = at least 1 DJI dock and no ban for police or fire; Low = everything else.",
  bindingLabel: (yes: boolean) => `Legally binding: ${yes ? "Yes" : "No"}`,
  bindingHelp:
    "Legally binding means a law or regulation, not advice. A legally binding restriction or ban that covers police or fire stops a country from being High priority; a ban also stops Medium.",
} as const;

/**
 * Auto-accept with Undo (owner decision 23, S-local-51). "Added automatically", Keep, Undo and Keep all are
 * the owner's words; item lines name the thing the batch added in the app's existing words.
 */
export const AUTO_ACCEPT_WORDS = {
  title: "Added automatically",
  // Decision 30 (23 Nov 2026): the same fact from several pages is one row.
  factsLine: (facts: number, items: number) =>
    `${facts} ${facts === 1 ? "fact" : "facts"} added automatically${items > facts ? `, grouped from ${items} items` : ""}`,
  sourcesLine: (n: number, hosts: string[]) =>
    n <= 1 ? (hosts[0] ?? "") : `${n} sources: ${hosts.slice(0, 3).join(", ")}${hosts.length > 3 ? ` and ${hosts.length - 3} more` : ""}`,
  review: "Review",
  keep: "Keep",
  undo: "Undo",
  keepAll: "Keep all",
  kinds: {
    fact: "Fact",
    contact_status: "Contact status",
    email: "Email",
    employment: "Role verified",
    name: "Account match",
    lead: "MQL",
  },
  contactStatus: (name: string, status: string) => `${name}: ${status}`,
  email: (email: string, status: string) => `${email} (${status})`,
  employment: (name: string, title: string | null) => `${name}${title ? `, ${title}` : ""}: role verified`,
  name: (raw: string) => `“${raw}” matched to this account`,
  lead: "Marketing Qualified Lead (MQL), qualified automatically",
  unknownPerson: "Contact",
  emailStatus: { valid: "Valid", risky: "Risky", bounced: "Bounced" } as Record<string, string>,
  // V8 boards (V8_AccOverview, V8_PendingReview, V8_Dashboard, V8_Leads, V8_SetAIFeatures, V8_Jobs), 17 Nov 2026.
  undoAll: "Undo all",
  pendingReview: "Pending review",
  /** "from the run on 17 Nov 2026" / "from the runs on 16 and 17 Nov 2026". */
  fromRuns: (days: string[]) =>
    days.length <= 1 ? `from the run on ${days[0] ?? ""}` : `from the runs on ${days.slice(0, -1).join(", ")} and ${days[days.length - 1]}`,
  /** Source line of an item with no page (an MQL): the job's name. */
  jobName: "Auto-accept",
  undoModal: {
    titleItem: "Undo",
    titleAll: "Undo all",
    descriptionItem: "Undo reverses what this item added. Undoing a fact, contact status, email or job check also undoes the MQL it led to. A person's Keep or Undo is final.",
    descriptionAll: "Undo reverses everything the batches did on this account, including the MQL. A person's Keep or Undo is final.",
    reason: "Reason",
    reasonHint: "At least 3 characters.",
    cancel: "Cancel",
  },
  page: {
    title: "Pending review",
    description: "Accounts with items added automatically that nobody has kept or undone yet.",
    tableTitle: "Accounts",
    columns: { account: "Account", country: "Country", items: "Items", added: "Added", includes: "Includes" },
    openAccount: "Open account",
    sub: (accounts: number, items: number) => `${accounts} ${accounts === 1 ? "account" : "accounts"}, ${items} ${items === 1 ? "item" : "items"}`,
    foot: (accounts: number) => `${accounts} ${accounts === 1 ? "account" : "accounts"}, most items first`,
    howTo:
      "Each account lists what the Auto-accept job added from its runs. Open the account to keep or undo each item. Undo reverses everything the batch did, including the MQL. A person's Keep or Undo is final.",
    empty: "No accounts pending review.",
  },
  dashboard: {
    items: (n: number) => `${n} ${n === 1 ? "item" : "items"}`,
    note: "Added automatically. Keep or undo on each account.",
    all: "All pending review",
    empty: "No accounts pending review.",
  },
  leads: { qualified: (day: string) => `Qualified automatically, ${day}` },
  /** Settings › AI features, Auto-accept card (V8_SetAIFeatures). */
  switches: {
    title: "Auto-accept",
    cols: { name: "Name", switch: "Switch" },
    undoRate: (pct: string | null, days: number, limit: string) =>
      `Undo rate, last ${days === 14 ? "2 weeks" : `${days} days`}: ${pct ?? "—"}. Pauses above ${limit}.`,
    rows: {
      auto_accept: { name: "Auto-accept (all)", about: "Switching this off stops every automatic accept. What was already added stays on its account with Undo." },
      auto_accept_facts: { name: "Facts", about: "Accepts suggested facts that passed the quote check and belong to an account." },
      auto_accept_contacts: { name: "Contact status", about: "Accepts suggested contact status, emails with a source and job checks from a dated page." },
      auto_accept_names: { name: "Name matches", about: "Links a name only when exactly one account in the same country scores 0.6 or more." },
      auto_accept_events: { name: "Speakers", about: "Turns kept speakers and panellists into facts: a drone talk proves drone work, a head title next to the name proves the job." },
      auto_qualify: { name: "MQL qualification", about: "Qualifies an MQL when the lead rule passes. Undo on the account reverses it." },
    },
  },
} as const;

/**
 * Partners (S-local-58, owner 18 Nov 2026). Channel-partner words (PRM: Partners, Partner type, Region;
 * Reseller, System integrator, Distributor, Technology partner) and event words (Exhibitors, Sponsors,
 * Speakers, Organiser).
 */
export const PARTNER_WORDS = {
  title: "Partners",
  // S-local-91: the owner's priority partner list (their events are High on Events).
  priority: "Priority partner",
  priorityHelp: "On the priority partner list: every event they attend is High priority on Events.",
  priorityAdded: "Added to the priority partner list.",
  priorityRemoved: "Removed from the priority partner list.",
  description: "Partners from the Secura partners page and our CRM, with the events they attend.",
  partner: "Partner",
  columns: { name: "Name", country: "Country", type: "Type", region: "Region", source: "Source", events: "Events", nextEvent: "Next event", edition: "Edition", role: "Role", people: "People", accounts: "Accounts", partner: "Partner" },
  types: { technology: "Technology", reseller: "Reseller", integrator: "System integrator", distributor: "Distributor", other: "Other" },
  sources: { website: "Website", crm: "CRM" },
  filters: { type: "Type", region: "Region", source: "Source", search: "Search", searchPlaceholder: "Partner name" },
  sourceOptions: { website: "Website", crm: "CRM", both: "Website and CRM" },
  notListed: "Not listed",
  noEvent: "No event known",
  none: "None",
  sortNote: "sorted by name",
  empty: "No partners match these filters.",
  emptyAll: "No partners yet. They are added from the Secura partners page and the CRM sync.",
  kfType: "Type",
  kfRegion: "Region",
  kfSource: "Source",
  kfEvents: "Events",
  notes: "Notes",
  events: "Events",
  eventsEmpty: "No events known for this partner yet.",
  accountsAt: (n: number) => `${n} ${n === 1 ? "account" : "accounts"}`,
  sectionAtEdition: "Partners",
  editionEmpty: "No partners known at this edition yet.",
  viaPerson: (role: string, name: string) => `${role}: ${name}`,
  websitePage: "Secura partners page",
  sortedNewest: "Newest edition first, undated last.",
} as const;

/**
 * S-local-109 (owner, 20 Nov 2026): the account record's **About this company** card on SSP accounts (HubSpot's record
 * card name). Field names from Salesforce / HubSpot: Annual revenue, Services, Customers, Competitors. A drone service
 * nobody has found says "Not found yet", never "No": absence on the pages we read is not proof.
 */
export const COMPANY_PROFILE_WORDS = {
  title: "About this company",
  revenue: "Annual revenue",
  revenueNone: "Not found yet",
  basis: { filing: "filed accounts", annual_report: "annual report", ranking: "industry ranking, company-supplied" } as Record<string, string>,
  services: "Services",
  servicesNone: "Not found yet",
  drone: "Drones",
  dockedDrone: "Docked drones",
  autonomousDrone: "Autonomous drones",
  yes: "Yes",
  notFound: "Not found yet",
  customers: "Customers",
  customersNone: "No named customers found yet",
  droneFor: "drones",
  competitors: "Competitors",
  competitorsHelp: "Security companies in the same country that offer drones, docked drones or autonomous drones, or run a Verified dock.",
  competitorsNone: "No competitor with drones or docks found in this country yet",
  competitorWhy: { dock_deployment: "Verified dock", docked_drones: "Docked drones", autonomous_drones: "Autonomous drones", drones: "Drones" } as Record<string, string>,
  proof: "Proof",
  serviceLabels: {
    static_guarding: "Static guarding",
    mobile_patrol: "Mobile patrol",
    alarm_response: "Alarm response",
    remote_video_monitoring: "Remote video monitoring",
    alarm_receiving_centre: "Alarm receiving centre",
    cctv_installation: "CCTV installation",
    access_control: "Access control",
    intruder_alarms: "Intruder alarms",
    fire_systems: "Fire systems",
    event_security: "Event security",
    close_protection: "Close protection",
    aviation_security: "Aviation security",
    cash_services: "Cash services",
    k9: "K9",
    consulting: "Consulting",
    cyber_security: "Cyber security",
    facility_services: "Facility services",
    drones: "Drones",
    docked_drones: "Docked drones",
    autonomous_drones: "Autonomous drones",
    ground_robots: "Ground robots",
    counter_drone: "Counter-drone",
  } as Record<string, string>,
  sectorLabels: {
    port: "Port",
    airport: "Airport",
    logistics: "Logistics",
    data_centre: "Data centre",
    manufacturing: "Manufacturing",
    energy: "Energy",
    utilities: "Utilities",
    retail: "Retail",
    construction: "Construction",
    real_estate: "Real estate",
    healthcare: "Healthcare",
    education: "Education",
    government: "Government",
    transport: "Transport",
    events: "Events",
    other: "Other",
  } as Record<string, string>,
} as const;

/**
 * Owner decision 31 (S-local-112, 23 Nov 2026): Accounts › SSP. The research entered as it is and the account status.
 * Status values are the owner's words (Qualified, Parked, Disqualified); the rest are CRM / sales terms (Salesforce,
 * HubSpot: Account, Status, Reason, Notes, Annual revenue, Website, Parent account, Child accounts, Summary).
 */
export const SSP_ACCOUNT_WORDS = {
  status: "Status",
  statuses: { qualified: "Qualified", parked: "Parked", disqualified: "Disqualified" } as Record<string, string>,
  noStatus: "No status",
  noStatusYet: "No status yet",
  // Owner (24 Nov 2026): reach tag on Qualified accounts (rules/ssp-reach.ts).
  reach: "Reach",
  reachHint: { L1: "Has drones: reach out directly", L2: "No drones of its own, but competitors in its country use them: reach out through them", L3: "How to reach out: to be decided" } as Record<string, string>,
  clearStatus: "Click again to clear the status",
  saving: "Saving…",
  addNotes: "Add notes",
  reasonParked: "Reason, for example: works with DroneDivision",
  selectStatus: "Select status",
  reason: "Reason",
  notes: "Notes",
  save: "Save",
  saved: "Saved",
  setBy: (who: string, when: string) => `Set by ${who} on ${when}`,
  cantSave: "Could not save the status. Try again.",
  noPermission: "You can view statuses but not change them.",
  description: (n: number, groups: number) => `${n} private security accounts, ${groups} of them groups, with each group's child accounts underneath. Select a name to open the account.`,
  columns: {
    account: "Account",
    status: "Status",
    reach: "Reach",
    type: "Company type",
    country: "Country",
    revenue: "Annual revenue",
    evidence: "Drone evidence",
    partners: "Partners",
    linkedin: "LinkedIn",
    website: "Website",
  },
  childButton: (n: number) => `${n} child ${n === 1 ? "account" : "accounts"}`,
  group: "Group",
  notFound: "Not found yet",
  noPartner: "None found",
  evidence: { dji: "DJI Dock", dock: "Other dock", drone: "Drones, no dock", mention: "Writes about drones", none: "No drone evidence" } as Record<string, string>,
  basis: { filing: "filed accounts", annual_report: "annual report", ranking: "industry ranking, company-supplied", press: "press" } as Record<string, string>,
  basisShort: { filing: "filed accounts", annual_report: "annual report", ranking: "published ranking", press: "press" } as Record<string, string>,
  role: { operates: "Operates", sells: "Sells", resells: "Resells", trial: "Trial", writes_about: "Writes about" } as Record<string, string>,
  kind: { drones: "Drones", docked_drones: "Docked drones", autonomous_drones: "Autonomous drones", counter_drone: "Counter-drone", ground_robots: "Ground robots" } as Record<string, string>,
  filters: { search: "Search", searchPlaceholder: "Name, website, partner or dock maker", country: "Country", status: "Status", evidence: "Drone evidence" },
  empty: "No SSP accounts match these filters.",
  drawer: {
    openRecord: "Open full record",
    company: "Company details",
    researchShort: (date: string) => `Research, ${date}`,
    showMore: (n: number) => `Show ${n} more`,
    noContacts: "No contacts in the app yet",
    contactCount: (n: number) => `${n} ${n === 1 ? "contact" : "contacts"}`,
    events: "Events",
    facts: "Facts in the app",
    browser: "Checked in the browser",
    suggestions: "AI suggestions",
    suggestionsLine: (n: number) => `${n} ${n === 1 ? "suggestion is" : "suggestions are"} waiting for review on this account.`,
    review: "Review suggestions",
    research: (date: string) => `Research, ${date}. Entered as it is; not facts in the app.`,
    summary: "Summary",
    account: "Account",
    parent: "Parent account",
    children: "Child accounts",
    employees: "Employees",
    usesFlytbase: "Uses FlytBase",
    yes: "Yes",
    docks: "Docks",
    drones: "Drone operations",
    software: "Software",
    partners: "Partners",
    otherSuppliers: "Other drone suppliers",
    revenue: "Annual revenue",
    branches: "Branches",
    posts: "LinkedIn posts about drones",
    contacts: "Contacts",
    crm: "In FlytForce",
    sources: "Sources checked",
    sourcesLine: (opened: number, read: number) => `${opened} pages opened, ${read} read.`,
    gaps: "Research gaps",
    noDocks: "No dock evidence found",
    noDrones: "No drone evidence found",
    noPartners: "No link to our partners found",
    noRevenue: "No revenue figure found on a filing, annual report, ranking or press page",
    translated: "Translated to English",
    source: "Source",
    notResearched: "No research entered for this account.",
  },
  findings: "Findings",
  notStated: "Not stated",
  latestSources: "Latest sources",
  hierarchy: "Account hierarchy",
  usesFlytbaseLine: "Uses FlytBase (our software).",
  tabs: { docks: "Docks", drones: "Drone operations", partners: "Partners", company: "Company", people: "People", sources: "Sources" },
  cols: { dock: "Dock", site: "Site", role: "Role", amount: "Amount", year: "Year", scope: "Scope", source: "Source" },
  methodology: "Methodology",
  proof: (n: number) => `Proof (${n})`,
  method: {
    researched: "Researched",
    asIs: "Entered as it is; not facts in the app.",
    pages: "Pages",
    websites: "Websites",
    browser: "Browser checks",
  },
  /** The same groups, in the same order, for every SSP account (global-original-research: hold the core questions steady). */
  groups: {
    docks: { label: "Docks", def: "Drone-in-a-box stations it runs, trials or sells. A DJI Dock counts only when the page names it.", none: "No dock found on the pages we read." },
    drones: { label: "Drone operations", def: "Its own drone work: patrols, alarm response, inspections, counter-drone, robots.", none: "No drone work found on the pages we read.", onlyWrites: "Writes about drones; no drone work of its own found." },
    partners: { label: "Partners", def: "Companies on our partner list it works with, FlytBase use, and our CRM.", none: "No link to our partners found.", others: "Other drone suppliers" },
    software: { label: "Dock software", def: "Software it flies drones or docks with. FlytBase is ours.", none: "No dock software named on the pages we read." },
    size: { label: "Company size", def: "Newest annual revenue from filed accounts, an annual report, a ranking or the press; staff where stated.", none: "No revenue figure found." },
    hierarchy: { label: "Account hierarchy", def: "Its parent group, child accounts in the app and branches on its own site.", none: "No parent, child accounts or branches found.", open: "Show" },
    about: { def: "Services it sells, customers it names and competitors in its country with drones or docks.", none: "Not found yet.", open: "Show" },
    contacts: { label: "Contacts", def: "People in the app at this account, and LinkedIn posts about its drone work.", none: "No contacts or posts yet.", open: "Show" },
    events: { label: "Events", def: "Events where the account was present, from the event's own pages.", none: "Not seen at an event yet." },
    app: { label: "Facts in the app", def: "Facts accepted in the app for this account, and AI suggestions waiting for review.", open: "Show" },
  },
  howToRead: [
    { term: "Account", text: "The company or group, with its child accounts (country companies and branches) underneath; collapse a group with its child accounts button. The name opens the account in a popup." },
    { term: "Status", text: "Qualified for next steps such as an email or a brief, Parked if it already works with one of our partners, or Disqualified. Any member can set it; every change is logged." },
    { term: "Annual revenue", text: "The newest figure found, with its year. A group figure says so." },
    { term: "Drone evidence", text: "The strongest drone evidence found: DJI Dock, Other dock (another maker, or no maker named), Drones with no dock, or only writing about drones." },
    { term: "Partners", text: "Which of our partners the account works with, and FlytBase use, each with a quoted page in the popup. None found means the pages we read do not show one." },
  ],
} as const;

/**
 * Social Calendar (S-local-124, owner 15 Dec 2026). Words from the owner's brief (Idea, Creative made, Posted,
 * content pillars, Pick up) and from content-calendar and social scheduling tools (Calendar, Schedule post,
 * Channels, Post date, Owner, Archive).
 */
export const SOCIAL_WORDS = {
  nav: "Social",
  title: "Social Calendar",
  calendar: "Calendar",
  today: "Today",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  more: (n: number) => `+${n} more`,
  less: "Show less",
  calendarNote: "A dotted box is an open slot. A post shows as a solid box once its creative is made and it has a post date. Drag either to another day.",
  // S-local-128: posting slots (Buffer's posting schedule: slot, next available slot).
  slots: {
    plan: "Plan slots",
    planLead: "The content pillars take turns over the weekdays. Change or leave out any slot before you add them.",
    add: "Add slot",
    edit: "Edit slot",
    remove: "Remove slot",
    open: "Open slot",
    until: (day: string) => `Slots planned until ${day}`,
    none: "No slots planned",
    startDate: "Start date",
    weeks: "Weeks",
    perDay: "Posts per day",
    noSlot: "No slot",
    dayFull: "Nothing to add",
    dayOff: "Left out",
    addMany: (n: number) => (n === 1 ? "Add 1 slot" : `Add ${n} slots`),
    next: (day: string) => `Next open slot: ${day}`,
    noNext: "No open slot for this content pillar.",
  },
  todo: {
    title: "To do",
    overdue: "Overdue",
    today: "Today",
    tomorrow: "Tomorrow",
    creativeNeeded: "creative needed",
    ideas: (n: number) => (n === 0 ? "no ideas yet" : n === 1 ? "1 idea" : `${n} ideas`),
    showIdeas: "Show ideas",
    empty: "No creatives needed in the next 7 days.",
  },
  board: "Ideas by content pillar",
  views: { label: "View", pillars: "Content pillars", calendar: "Calendar" },
  addPillar: "Add pillar",
  editPillar: "Edit pillar",
  archivePillar: "Archive pillar",
  addIdea: "Add idea",
  editIdea: "Edit idea",
  archiveIdea: "Archive idea",
  deleteIdea: "Delete idea",
  deleteIdeaTitle: "Delete idea",
  deleteIdeaLead: (title: string) => `Delete "${title}"? Its creatives are deleted from storage, and its Buffer draft if it is still a draft. This cannot be undone.`,
  archivedIdeas: (n: number) => `Archived ideas (${n})`,
  archivedOn: (day: string) => `archived ${day}`,
  restore: "Restore",
  newIdeaPlaceholder: "What's the idea?",
  noOpen: "No open ideas.",
  posted: (n: number) => `Posted (${n})`,
  pickUp: "Pick up",
  setPostDate: "Set post date",
  schedulePost: "Schedule post",
  scheduleLeadCreative: "The creative is made. When should it go out?",
  scheduleLead: "When should this go out?",
  decideLater: "Decide later",
  addToCalendar: "Add to calendar",
  notSentNote: "Nothing is posted from the app yet: post it on each channel at this time.",
  undo: "Undo",
  cancel: "Cancel",
  save: "Save changes",
  add: "Add",
  fields: {
    idea: "Idea",
    notes: "Notes",
    notesPlaceholder: "Links, copy, who needs to approve it",
    pillar: "Content pillar",
    postDate: "Post date",
    date: "Date",
    time: "Time",
    channels: "Channels",
    owner: "Owner",
    stage: "Stage",
    creative: "Creative",
    name: "Name",
    namePlaceholder: "For example: Thought leadership",
    colour: "Colour",
    postText: "Post text",
    postTextHint: "The LinkedIn post, up to 3,000 characters. Links count as 24.",
    firstComment: "First comment",
    firstCommentHint: "Optional. Buffer adds it as the first comment on LinkedIn.",
  },
  noDate: "No date",
  notSet: "Not set",
  noChannels: "None yet",
  unassigned: "Unassigned",
  upload: "Upload images or video",
  uploading: "Uploading…",
  remove: (name: string) => `Remove ${name}`,
  // S-local-126: Buffer drafts (Buffer and LinkedIn's own words).
  buffer: {
    send: "Send to Buffer",
    update: "Update Buffer draft",
    sync: "Check Buffer",
    postedSelf: "I posted it myself",
    status: { draft: "Draft in Buffer", scheduled: "Scheduled in Buffer", sent: "Posted from Buffer", error: "Buffer error", removed: "Removed from Buffer" } as Record<string, string>,
    notSetUp: "Buffer is not set up.",
    draftNote: "Buffer gets a draft on Secura by FlytBase (LinkedIn). Post or schedule it in Buffer.",
    checked: (when: string) => `Checked ${when}`,
  },
  postedSelfTitle: "I posted it myself",
  postedSelfLead: "Mark this as posted. Add the LinkedIn link if you have it.",
  linkedinLink: "LinkedIn link",
  postedDate: "Posted on",
  markPosted: "Mark as posted",
  viewOnLinkedIn: "View on LinkedIn",
  postedVia: { buffer: "via Buffer", self: "by hand" } as Record<string, string>,
  notInUse: "Not in use yet",
  deleteCreative: (name: string) => `Delete ${name}`,
  altText: "Alt text",
  altTextHint: "Describe the image for people using screen readers. Buffer needs it for every image.",
  postedOn: (day: string, channels: string) => (channels ? `Posted ${day} on ${channels}` : `Posted ${day}`),
  stages: { idea: "Idea", creative_made: "Creative made", posted: "Posted" },
  channels: { linkedin: "LinkedIn", x: "X", instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok" },
  colours: { indigo: "Indigo", blue: "Blue", teal: "Teal", orange: "Orange", purple: "Purple", red: "Red", amber: "Amber", green: "Green", cyan: "Cyan", pink: "Pink", slate: "Slate" },
} as const;
