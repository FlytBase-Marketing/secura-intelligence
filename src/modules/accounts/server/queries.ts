import { SEGMENTS, type Segment } from "@/shared/segment";
import { unstable_rethrow } from "next/navigation";
import { selectAll } from "@/shared/paging";
import "server-only";
import { PARTNER_ACCOUNT_KINDS } from "@/modules/partners";
import { cache } from "react";
import { z } from "zod";
import {
  CLAIM_TYPES,
  CONFIDENCE_LABELS,
  DFR_STAGES,
  DOCK_VENDOR_UNKNOWN,
  SOURCE_TIERS,
  factSentence,
  factWhen,
  type ClaimType,
  type Confidence,
} from "@/modules/claims";
import { listAppUsers } from "@/modules/admin/server";
import { CHAMPION_STATUSES } from "@/modules/champions";
import { CRM_SYSTEMS, PATH_STRENGTHS, WAY_INS, type CrmSystem } from "@/modules/crm";
import { hiddenCrmSystems } from "@/modules/crm/server";
import { getLeadsPage } from "@/modules/leads/server";
import { LEVEL_SOURCES, SENIORITY_LEVELS } from "@/modules/people";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { CONFIDENCE_WORDS, STAGE_WORDS } from "@/shared/ui/words";
import { AGENCY_TYPES } from "../rules/agency-type";
import { findDisagreements, type Disagreement, type DisagreementFact } from "../rules/disagreements";
import { groupMatches, matchedUnits } from "../rules/hierarchy";
import { dockStanding, dockVendors } from "./dock-standing";
import { loadSeenDates } from "./scoring";
import { countryName, formatAgo, formatDate } from "./format";
import {
  ACCOUNT_KINDS,
  ACCOUNT_SORTS,
  ACCOUNT_VIEWS,
  FUNNEL_STEPS,
  type AccountOverview,
  type AccountListRow,
  RESEARCH_STATUSES,
  type AccountCore,
  type AccountListParams,
  type AccountListResult,
  type AccountRef,
  type AccountRelations,
  type ClaimView,
  type CountryOption,
  type DockStanding,
  type EvidenceView,
  type LikelyStage,
  type PeopleGroup,
  type PersonView,
  type ProgramMemberRow,
  type RelationshipView,
} from "./types";

// Read-only queries for the accounts UI (P3). Every function checks the
// session first and Zod-parses what the database returns. Reads of claim,
// claim_evidence, source_item, person and employment happen here because
// those modules have no query layer yet (see CLAUDE.md "UI & queries").

export const MAX_PAGE_SIZE = 100;

// ---------------------------------------------------------------------------
// Search params
// ---------------------------------------------------------------------------

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);
const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(first, z.enum(values).nullable().catch(null)).default(null);

const listParamsSchema = z.object({
  q: z.preprocess(first, z.string().trim().max(100).catch("")).default(""),
  country: z.preprocess(
    (v) => (typeof first(v) === "string" ? String(first(v)).toUpperCase() : null),
    z.string().regex(/^[A-Z]{2}$/).nullable().catch(null),
  ),
  kind: optionalEnum(ACCOUNT_KINDS),
  agencyType: optionalEnum(AGENCY_TYPES),
  stage: optionalEnum([...DFR_STAGES, "none"] as const),
  tier: optionalEnum(["1", "2", "3", "none"] as const),
  wayIn: optionalEnum(["any", "warm", "nearby", "set", "none"] as const),
  crm: optionalEnum(["any", "none", ...CRM_SYSTEMS] as const),
  showCrm: z.preprocess((v) => first(v) === "1", z.boolean()).default(false),
  sort: z.preprocess(first, z.enum(ACCOUNT_SORTS).catch("tier")).default("tier"),
  dir: optionalEnum(["asc", "desc"] as const),
  view: optionalEnum(ACCOUNT_VIEWS),
  has: optionalEnum(FUNNEL_STEPS),
  group: optionalEnum(["parent"] as const),
  owner: z.preprocess(first, z.union([z.uuid(), z.literal("none")]).nullable().catch(null)).default(null),
  ids: z.preprocess(
    (v) => (typeof first(v) === "string" ? String(first(v)).split(",").map((s) => s.trim()).filter(Boolean) : null),
    z.array(z.uuid()).min(1).max(200).nullable().catch(null),
  ).default(null),
  page: z.preprocess(first, z.coerce.number().int().min(1).max(10_000).catch(1)).default(1),
  pageSize: z.preprocess(first, z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).catch(MAX_PAGE_SIZE)).default(MAX_PAGE_SIZE),
  showBlocked: z.preprocess((v) => first(v) === "1", z.boolean()).default(false),
  /** S-local-107: All | DFR | SSP tabs (`?seg=`; owner, 20 Nov 2026). Not a filter chip: a tab, like Events. */
  seg: optionalEnum(SEGMENTS),
});

/**
 * Params the pre-V7 list used that the V7 list has no control for. A URL (or
 * saved view) carrying one of them and no `view` opens on every agency, as
 * it did before; a bare URL or V7 filters alone open on "With a dock".
 */
const LEGACY_FILTER_KEYS = ["kind", "tier", "wayIn", "crm", "showCrm", "has", "group", "ids", "showBlocked"] as const;

/** Parse `/accounts` search params; bad values fall back to defaults. */
export function parseAccountListParams(raw: Record<string, string | string[] | undefined>): AccountListParams {
  const parsed = listParamsSchema.parse(raw);
  const hasView = typeof first(raw.view) === "string" && first(raw.view) !== "";
  if (!hasView && !LEGACY_FILTER_KEYS.some((k) => raw[k] !== undefined && raw[k] !== "")) parsed.view = "dock";
  if (parsed.view === "all") parsed.view = null;
  return parsed;
}

// ---------------------------------------------------------------------------
// Owners (app_user via the admin module)
// ---------------------------------------------------------------------------

const ownerNames = cache(async (): Promise<Map<string, string>> => {
  try {
    const users = await listAppUsers();
    return new Map(users.map((u) => [u.id, u.display_name ?? u.email]));
  } catch (err) {
    unstable_rethrow(err); // let Next's redirect / request-time signals through
    // Owner names are decoration; the page still works with "Owner set".
    console.error("accounts: could not load owner names", err);
    return new Map();
  }
});

function ownerLabel(owners: Map<string, string>, id: string | null): string | null {
  if (!id) return null;
  return owners.get(id) ?? "Owner set";
}

// ---------------------------------------------------------------------------
// Accounts list
// ---------------------------------------------------------------------------

const profileRowSchema = z.object({
  account_id: z.uuid(),
  canonical_name: z.string(),
  native_name: z.string().nullable(),
  kind: z.enum(ACCOUNT_KINDS),
  country_code: z.string().nullable(),
  region: z.string().nullable(),
  domain: z.string().nullable(),
  parent_account_id: z.uuid().nullable(),
  owner_user_id: z.uuid().nullable(),
  agency_type: z.enum(AGENCY_TYPES).nullable(),
  size_band: z.string().nullable(),
  tier: z.number().int().nullable(),
  computed_tier: z.number().int().nullable(),
  fit_override: z.number().int().nullable(),
  score: z.number().int().nullable(),
  stage: z.enum(DFR_STAGES).nullable(),
  anchor_claim_id: z.uuid().nullable(),
  stage_event_date: z.string().nullable(),
  stage_stale: z.boolean().nullable(),
  claim_count: z.number().int().nullable(),
  last_claim_at: z.string().nullable(),
  candidate_count: z.number().int().nullable(),
  score_breakdown: z.unknown(),
  scuba_manual: z.unknown(),
  path_in: z.string().nullable(),
  next_step: z.string().nullable(),
  scored_at: z.string().nullable(),
  block_strength: z.enum(["block", "never"]).nullable(),
  stage_date_stated: z.boolean().nullable(),
  stage_seen_date: z.string().nullable(),
  created_at: z.string().nullable(),
  dji_dock_proven: z.boolean().nullable(),
  parent_dji_dock_proven: z.boolean().nullable(),
  open_answers: z.number().int().nullable(),
  child_count: z.number().int().nullable(),
  children_pending: z.number().int().nullable(),
  children_dji: z.number().int().nullable(),
  children_best_tier: z.number().int().nullable(),
  // S-local-45
  dock_stage: z.enum(DFR_STAGES).nullable(),
  dock_stage_anchor_claim_id: z.uuid().nullable(),
  expansion_stage: z.enum(DFR_STAGES).nullable(),
  expansion_claim_id: z.uuid().nullable(),
  dock_expansion_stage: z.enum(DFR_STAGES).nullable(),
  dock_expansion_claim_id: z.uuid().nullable(),
  stage_held_ended: z.number().int().nullable(),
  research_status: z.enum(RESEARCH_STATUSES).nullable(),
  researched_at: z.string().nullable(),
  warm_path_strength: z.enum(PATH_STRENGTHS).nullable(),
  way_in: z.enum(WAY_INS).nullable(),
  crm_systems: z.array(z.enum(CRM_SYSTEMS)).nullable(),
});
type ProfileRow = z.infer<typeof profileRowSchema>;

const PROFILE_COLUMNS =
  "account_id, canonical_name, native_name, kind, country_code, region, domain, parent_account_id, owner_user_id, agency_type, size_band, tier, computed_tier, fit_override, score, stage, anchor_claim_id, stage_event_date, stage_stale, claim_count, last_claim_at, candidate_count, score_breakdown, scuba_manual, path_in, next_step, scored_at, block_strength, stage_date_stated, stage_seen_date, research_status, researched_at, warm_path_strength, way_in, crm_systems, created_at, dji_dock_proven, parent_dji_dock_proven, open_answers, child_count, children_pending, children_dji, children_best_tier, dock_stage, dock_stage_anchor_claim_id, expansion_stage, expansion_claim_id, dock_expansion_stage, dock_expansion_claim_id, stage_held_ended";

/** Characters that break PostgREST `or=(…)` / `ilike` syntax. */
const sanitizeSearch = (q: string) => q.replace(/[%_,()*\\:"'.]/g, " ").replace(/\s+/g, " ").trim();

/** The column's natural direction: names and places A→Z, counts and dates most/newest first; tier 1 first. */
const NATURAL_ASC: Record<(typeof ACCOUNT_SORTS)[number], boolean> = {
  tier: true, name: true, country: true, type: true,
  last_claim: false, added: false, facts: false, pending: false,
};

function orderBy<Q extends { order: (column: string, opts?: { ascending?: boolean; nullsFirst?: boolean }) => Q }>(query: Q, params: AccountListParams): Q {
  const asc = params.dir ? params.dir === "asc" : NATURAL_ASC[params.sort];
  const by = (column: string) => query.order(column, { ascending: asc, nullsFirst: false });
  switch (params.sort) {
    case "name":
      return by("canonical_name");
    case "last_claim":
      return by("last_claim_at").order("canonical_name");
    case "added":
      return by("created_at").order("canonical_name");
    case "country":
      return by("country_code").order("canonical_name");
    case "type":
      return by("agency_type").order("canonical_name");
    case "facts":
      return by("claim_count").order("canonical_name");
    case "pending":
      return by("open_answers").order("canonical_name");
    default:
      return query
        .order("tier", { ascending: asc, nullsFirst: false })
        .order("score", { ascending: !asc, nullsFirst: false })
        .order("canonical_name");
  }
}

/** FR-UNIV-3: the DFR universe, filtered, paged (≤ 100 per page). */
/** Everything the list filters need that takes a query to know (aliases, hidden CRMs, ready / qualified ids). */
type FilterContext = { q: string; aliasIds: string[]; hidden: CrmSystem[]; readyIds: string[]; qualifiedIds: string[]; vendorUnknownIds: string[] };
type Supabase = Awaited<ReturnType<typeof createClient>>;
const NO_ID = "00000000-0000-0000-0000-000000000000";

async function filterContext(supabase: Supabase, params: AccountListParams): Promise<FilterContext> {
  const q = sanitizeSearch(params.q);
  // Remediation plan Phase 5: the reads below are independent, so they run together (each was its own round trip).
  const [aliasIds, hidden, readyIds, qualifiedIds, vendorUnknownIds] = await Promise.all([
    // Alias match: accounts whose any alias contains the search text.
    q
      ? supabase
          .from("account_alias")
          .select("account_id")
          .ilike("alias", `%${q}%`)
          .limit(200)
          .then(({ data, error }) => {
            if (error) throw new Error(`Could not search aliases: ${error.message}`);
            return [...new Set(z.array(z.object({ account_id: z.uuid() })).parse(data).map((r) => r.account_id))];
          })
      : Promise.resolve([] as string[]),
    // S-local-15: agencies in a CRM hidden by default stay out unless asked (Show, or a CRM filter).
    params.showCrm || params.crm || params.view === "flytforce" ? Promise.resolve([] as CrmSystem[]) : hiddenCrmSystems(),
    // S-local-18: "Ready to qualify" is the Leads page's own list (rule 9.12 exactly); "Qualified" the open qualified leads.
    params.view === "ready" ? getLeadsPage().then((p) => p.candidates.map((c) => c.accountId)) : Promise.resolve([] as string[]),
    params.has === "qualified"
      ? supabase
          .from("lead")
          .select("account_id")
          .eq("status", "qualified")
          .limit(1000)
          .then(({ data }) => (data ?? []).map((l) => l.account_id))
      : Promise.resolve([] as string[]),
    // Owner, 3 Nov 2026: accounts with a dock whose vendor is Unknown (to verify the vendor).
    params.view === "vendor_unknown" ? vendorUnknownAccountIds(supabase) : Promise.resolve([] as string[]),
  ]);
  return { q, aliasIds, hidden, readyIds, qualifiedIds, vendorUnknownIds };
}

/**
 * Accounts with a live dock fact of any maker (not archived, sources not in
 * disagreement): V7 Accounts › With a dock. Own facts only (S-local-30).
 */
export async function dockAccountIds(supabase: Supabase): Promise<string[]> {
  const rows = await selectAll(
    (from, to) =>
      supabase
        .from("claim")
        .select("id, subject_account_id")
        .eq("claim_type", "dock_deployment")
        .neq("status", "archived")
        .neq("confidence", "sources_disagree")
        .not("subject_account_id", "is", null)
        .order("id")
        .range(from, to),
    { what: "dock facts" },
  );
  return [...new Set(rows.flatMap((r) => (r.subject_account_id ? [r.subject_account_id] : [])))];
}

/** Accounts with a live dock fact whose vendor is Unknown (≤ 1000). */
export async function vendorUnknownAccountIds(supabase: Supabase): Promise<string[]> {
  const { data, error } = await supabase
    .from("claim")
    .select("subject_account_id")
    .eq("claim_type", "dock_deployment")
    .neq("status", "archived")
    .neq("confidence", "sources_disagree")
    .ilike("value->>vendor", DOCK_VENDOR_UNKNOWN)
    .not("subject_account_id", "is", null)
    .limit(1000);
  if (error) throw new Error(`Could not load docks with an unknown vendor: ${error.message}`);
  return [...new Set((data ?? []).flatMap((r) => (r.subject_account_id ? [r.subject_account_id] : [])))];
}

const isFilteredBy = (params: AccountListParams, ctx: FilterContext) =>
  Boolean(ctx.q || params.country || params.kind || params.agencyType || params.stage || params.tier || params.wayIn || params.crm || params.view || params.has || params.owner || params.ids);

/** The list's filters on any query over v_dfr_account_profile (the flat list, the grouped list's matches, a parent's units). */
type Filterable<T> = {
  or(filters: string): T;
  eq(column: string, value: string | number | boolean): T;
  is(column: string, value: null): T;
  not(column: string, operator: string, value: null): T;
  contains(column: string, value: string[]): T;
  gte(column: string, value: string): T;
  gt(column: string, value: number): T;
  in(column: string, values: (string | number)[]): T;
};
function applyListFilters<T extends Filterable<T>>(query: T, params: AccountListParams, ctx: FilterContext, excludeHidden = true): T {
  let qy = query;
  if (ctx.q) {
    const ors = [`canonical_name.ilike.%${ctx.q}%`, `native_name.ilike.%${ctx.q}%`];
    if (ctx.aliasIds.length > 0) ors.push(`account_id.in.(${ctx.aliasIds.join(",")})`);
    qy = qy.or(ors.join(","));
  }
  if (params.country) qy = qy.eq("country_code", params.country);
  if (params.seg) qy = qy.eq("segment", params.seg);
  if (params.owner === "none") qy = qy.is("owner_user_id", null);
  else if (params.owner) qy = qy.eq("owner_user_id", params.owner);
  if (params.ids) qy = qy.in("account_id", params.ids);
  if (params.kind) qy = qy.eq("kind", params.kind);
  // Partners are never agencies (S-local-58): their kinds stay out of the list unless asked for by kind.
  else qy = qy.or(`kind.not.in.(${PARTNER_ACCOUNT_KINDS.join(",")})`);
  if (params.agencyType) qy = qy.eq("agency_type", params.agencyType);
  // V7 "Dock stage" filter (S-local-45): the stage of the dock / DFR programme, not of any drone use.
  if (params.stage === "none") qy = qy.is("dock_stage", null);
  else if (params.stage) qy = qy.eq("dock_stage", params.stage);
  // Agencies set to Never are hidden unless asked for (owner decision 6).
  if (!params.showBlocked) qy = qy.or("block_strength.is.null,block_strength.neq.never");
  if (params.tier === "none") qy = qy.is("tier", null);
  else if (params.tier) qy = qy.eq("tier", Number(params.tier));
  // P6c: way in (set by hand, warm path, nearby customer).
  if (params.wayIn === "any") qy = qy.not("way_in", "is", null);
  else if (params.wayIn === "none") qy = qy.is("way_in", null);
  else if (params.wayIn) qy = qy.eq("way_in", params.wayIn);
  if (params.crm === "any") qy = qy.not("crm_systems", "is", null);
  else if (params.crm === "none") qy = qy.is("crm_systems", null);
  else if (params.crm) qy = qy.contains("crm_systems", [params.crm]);
  if (excludeHidden) for (const sys of ctx.hidden) qy = qy.or(`crm_systems.is.null,crm_systems.not.cs.{${sys}}`);
  // S-local-18: quick views and lead-funnel steps (each step includes the ones before it).
  if (params.view === "new") qy = qy.gte("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString());
  else if (params.view === "pending") qy = qy.gt("open_answers", 0);
  else if (params.view === "not_researched") qy = qy.eq("claim_count", 0);
  else if (params.view === "ready") qy = qy.in("account_id", ctx.readyIds.length ? ctx.readyIds : [NO_ID]);
  else if (params.view === "vendor_unknown") qy = qy.in("account_id", ctx.vendorUnknownIds.length ? ctx.vendorUnknownIds : [NO_ID]);
  // V7 "With a dock" (S-local-79): the precomputed list's has_dock (own live dock facts, S-local-30), not an id list.
  else if (params.view === "dock") qy = qy.eq("has_dock", true);
  else if (params.view === "flytforce") qy = qy.contains("crm_systems", ["flytforce"]);
  else if (params.view === "tier1") qy = qy.eq("tier", 1);
  else if (params.view === "tier2") qy = qy.eq("tier", 2);
  const step = params.has ? FUNNEL_STEPS.indexOf(params.has) : -1;
  if (params.has === "qualified") qy = qy.in("account_id", ctx.qualifiedIds.length ? ctx.qualifiedIds : [NO_ID]);
  else {
    if (step >= 0) qy = qy.gt("claim_count", 0);
    if (step >= 1) qy = qy.eq("dji_dock_proven", true);
    if (step >= 2) qy = qy.gt("candidate_count", 0);
    if (step >= 3) qy = qy.in("tier", [1, 2]);
  }
  return qy;
}

function toListRow(
  r: z.infer<typeof profileRowSchema>,
  owners: Map<string, string>,
  now: Date,
  matched: number | null,
  vendors: AccountListRow["dockVendors"] = [],
): AccountListRow {
  return {
    id: r.account_id,
    name: r.canonical_name,
    nativeName: r.native_name,
    kind: r.kind,
    agencyType: r.agency_type,
    countryCode: r.country_code,
    countryName: countryName(r.country_code),
    region: r.region,
    domain: r.domain,
    parentAccountId: r.parent_account_id,
    stage: r.stage,
    dockStage: r.dock_stage,
    stageStale: r.stage_stale ?? false,
    tier: r.tier,
    score: r.score,
    tierIsManual: r.fit_override !== null,
    tierHasHandParts: false,
    hasFacts: (r.claim_count ?? 0) > 0,
    researchStatus: r.research_status ?? "not_researched",
    blockStrength: r.block_strength,
    claimCount: r.claim_count ?? 0,
    lastClaimDate: formatDate(r.last_claim_at),
    lastClaimAgo: formatAgo(r.last_claim_at, now),
    ownerName: ownerLabel(owners, r.owner_user_id),
    ownerId: r.owner_user_id,
    anchorClaimId: r.anchor_claim_id,
    wayIn: r.way_in,
    crmSystems: r.crm_systems ?? [],
    addedOn: formatDate(r.created_at),
    addedAgo: formatAgo(r.created_at, now),
    openAnswers: r.open_answers ?? 0,
    djiDockProven: r.dji_dock_proven ?? false,
    parentDjiDock: r.parent_dji_dock_proven ?? false,
    dockVendors: vendors,
    childCount: r.child_count ?? 0,
    childrenPending: r.children_pending ?? 0,
    childrenDji: r.children_dji ?? 0,
    childrenBestTier: r.children_best_tier,
    matchedUnits: matched,
  };
}

/** FR-UNIV-3: the DFR universe, filtered, paged (≤ 100 per page). `group=parent`: top-level accounts whose own row or any unit matches. */
export async function listAccounts(params: AccountListParams): Promise<AccountListResult> {
  await requireUser();
  const supabase = await createClient();
  const pageSize = Math.min(params.pageSize, MAX_PAGE_SIZE);
  const ctx = await filterContext(supabase, params);
  const filtered = isFilteredBy(params, ctx);

  // S-local-19: group by parent. Find every matching account, walk each up to its top-level
  // account, then sort and page those top-level accounts like the flat list.
  let grouped: { rootIds: string[]; matchedByRoot: Map<string, Set<string>> } | null = null;
  if (params.group === "parent") {
    // NFR-12: all matches and the whole hierarchy, page by page (each request stops at 1000 rows).
    const [matches, pairs] = await Promise.all([
      selectAll((from, to) => applyListFilters(supabase.from("v_dfr_account_profile").select("account_id, parent_account_id"), params, ctx).order("account_id").range(from, to), { what: "accounts" }),
      selectAll((from, to) => supabase.from("account").select("id, parent_account_id").is("merged_into_id", null).order("id").range(from, to), { what: "accounts", cap: 50_000 }),
    ]);
    const parentOf = new Map(pairs.map((p) => [p.id, p.parent_account_id] as [string, string | null]));
    grouped = groupMatches(matches.map((m) => m.account_id).filter((id): id is string => !!id), parentOf);
  }

  const run = async (page: number | null, excludeHidden = true) => {
    const query = grouped
      ? supabase.rpc("accounts_by_ids", { p_ids: grouped.rootIds.length ? grouped.rootIds : [NO_ID] }, { count: "exact", head: page === null }).select(PROFILE_COLUMNS)
      : applyListFilters(supabase.from("v_dfr_account_profile").select(PROFILE_COLUMNS, { count: "exact", head: page === null }), params, ctx, excludeHidden);
    const ordered = orderBy(query, params);
    if (page === null) return ordered;
    const from = (page - 1) * pageSize;
    return ordered.range(from, from + pageSize - 1);
  };

  let page = params.page;
  // The count with hidden CRMs included runs beside the page (remediation plan Phase 5: one round trip, not two).
  const countHidden = !grouped && ctx.hidden.length > 0;
  // S-local-95: the hidden count (only for the "N hidden" line) no longer holds up the rows: the owners and dock vendors
  // below start as soon as the page is in, and the count is awaited beside them (it took ~1 s, the page ~0.6 s).
  const allRead = countHidden ? run(null, false) : Promise.resolve(null);
  let result = await run(page);
  // PGRST103: page past the end (e.g. after filters shrank the list) → first page.
  if (result.error?.code === "PGRST103" && page > 1) {
    page = 1;
    result = await run(page);
  }
  if (result.error) throw new Error(`Could not load accounts: ${result.error.message}`);

  const rows = z.array(profileRowSchema).parse(result.data);
  const [owners, vendors, all] = await Promise.all([ownerNames(), dockVendorsByAccount(supabase, rows.map((r) => r.account_id)), allRead]);
  let hiddenCount = 0;
  if (all) {
    if (all.error) throw new Error(`Could not count hidden accounts: ${all.error.message}`);
    hiddenCount = Math.max(0, (all.count ?? 0) - (result.count ?? 0));
  }
  const now = new Date();
  return {
    rows: rows.map((r) =>
      toListRow(r, owners, now, grouped && filtered ? matchedUnits(r.account_id, grouped.matchedByRoot) : null, vendors.get(r.account_id)),
    ),
    total: result.count ?? rows.length,
    page,
    pageSize,
    isFiltered: filtered,
    hiddenCount,
    hiddenSystems: ctx.hidden,
  };
}

/** S-local-19: one account's direct units for an expanded row: the matching ones (or all), in the list's order. */
export async function listUnits(parentId: string, params: AccountListParams, all: boolean): Promise<AccountListRow[]> {
  await requireUser();
  const supabase = await createClient();
  const ctx = await filterContext(supabase, params);
  const base = supabase.from("v_dfr_account_profile").select(PROFILE_COLUMNS).eq("parent_account_id", parentId);
  let query = all || !isFilteredBy(params, ctx) ? base : applyListFilters(base, params, ctx);
  if (!params.showBlocked) query = query.or("block_strength.is.null,block_strength.neq.never");
  const { data, error } = await orderBy(query, params).limit(500);
  if (error) throw new Error(`Could not load the units: ${error.message}`);
  const units = z.array(profileRowSchema).parse(data);
  const [owners, vendors] = await Promise.all([ownerNames(), dockVendorsByAccount(supabase, units.map((r) => r.account_id))]);
  const now = new Date();
  return units.map((r) => toListRow(r, owners, now, null, vendors.get(r.account_id)));
}

/** Distinct countries of live accounts, for the Country filter. */
export async function listAccountCountries(): Promise<CountryOption[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("account")
    .select("country_code")
    .is("merged_into_id", null)
    .not("country_code", "is", null)
    .limit(1000);
  if (error) throw new Error(`Could not load countries: ${error.message}`);
  const codes = new Set(z.array(z.object({ country_code: z.string() })).parse(data).map((r) => r.country_code));
  return [...codes]
    .map((code) => ({ code, name: countryName(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---------------------------------------------------------------------------
// Account page
// ---------------------------------------------------------------------------

const accountRowSchema = z.object({
  id: z.uuid(),
  kind: z.enum(ACCOUNT_KINDS),
  canonical_name: z.string(),
  native_name: z.string().nullable(),
  country_code: z.string().nullable(),
  region: z.string().nullable(),
  domain: z.string().nullable(),
  parent_account_id: z.uuid().nullable(),
  owner_user_id: z.uuid().nullable(),
  merged_into_id: z.uuid().nullable(),
});
const ACCOUNT_COLUMNS =
  "id, kind, canonical_name, native_name, country_code, region, domain, parent_account_id, owner_user_id, merged_into_id";

const refRowSchema = z.object({ id: z.uuid(), canonical_name: z.string(), kind: z.enum(ACCOUNT_KINDS) });
const toRef = (r: z.infer<typeof refRowSchema>): AccountRef => ({ id: r.id, name: r.canonical_name, kind: r.kind });

export type AccountLookup =
  | { status: "found"; account: AccountCore }
  | { status: "merged"; winnerId: string }
  | { status: "not_found" };

/** The account's masthead data (account + profile view + aliases + parent). */
export const getAccountCore = cache(async (id: string): Promise<AccountLookup> => {
  await requireUser();
  if (!z.uuid().safeParse(id).success) return { status: "not_found" };
  const supabase = await createClient();

  const { data, error } = await supabase.from("account").select(ACCOUNT_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load the account: ${error.message}`);
  if (!data) return { status: "not_found" };
  const account = accountRowSchema.parse(data);

  if (account.merged_into_id) {
    // Follow the merge chain to the surviving record (G.5); stop on a loop.
    let winner = account.merged_into_id;
    const seen = new Set([account.id]);
    for (let hop = 0; hop < 10 && !seen.has(winner); hop++) {
      seen.add(winner);
      const next = await supabase.from("account").select("merged_into_id").eq("id", winner).maybeSingle();
      if (next.error) throw new Error(`Could not follow the merge: ${next.error.message}`);
      const nextId = z.object({ merged_into_id: z.uuid().nullable() }).nullable().parse(next.data)?.merged_into_id;
      if (!nextId) break;
      winner = nextId;
    }
    return { status: "merged", winnerId: winner };
  }

  const [profileRes, aliasRes, parentRes, owners, queueRes] = await Promise.all([
    supabase.from("v_dfr_account_profile").select(PROFILE_COLUMNS).eq("account_id", id).maybeSingle(),
    supabase.from("account_alias").select("alias, alias_type, language").eq("account_id", id).order("alias").limit(50),
    account.parent_account_id
      ? supabase.from("account").select("id, canonical_name, kind").eq("id", account.parent_account_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    ownerNames(),
    supabase.from("v_review_queue").select("open_answers").eq("account_id", id).maybeSingle(),
  ]);
  if (queueRes.error) throw new Error(`Could not load open answers: ${queueRes.error.message}`);
  const openAnswers = z.object({ open_answers: z.number().int() }).nullable().parse(queueRes.data)?.open_answers ?? 0;
  if (profileRes.error) throw new Error(`Could not load the DFR profile: ${profileRes.error.message}`);
  if (aliasRes.error) throw new Error(`Could not load aliases: ${aliasRes.error.message}`);
  if (parentRes.error) throw new Error(`Could not load the parent: ${parentRes.error.message}`);

  const profile: ProfileRow | null = profileRes.data ? profileRowSchema.parse(profileRes.data) : null;
  const aliases = z
    .array(z.object({ alias: z.string(), alias_type: z.string(), language: z.string().nullable() }))
    .parse(aliasRes.data)
    .filter((a) => a.alias !== account.canonical_name && a.alias !== account.native_name)
    .map((a) => ({ alias: a.alias, type: a.alias_type, language: a.language }));
  const parent = parentRes.data ? toRef(refRowSchema.parse(parentRes.data)) : null;
  const now = new Date();
  const stageWhen = profile?.stage ? await anchorWhen(supabase, profile) : null;
  const lastClaimAt = profile?.last_claim_at ?? null;

  return {
    status: "found",
    account: {
      id: account.id,
      name: account.canonical_name,
      nativeName: account.native_name,
      kind: account.kind,
      countryCode: account.country_code,
      countryName: countryName(account.country_code),
      region: account.region,
      domain: account.domain,
      parent,
      aliases,
      ownerName: ownerLabel(owners, account.owner_user_id),
      hasOwner: account.owner_user_id !== null,
      agencyType: profile?.agency_type ?? null,
      sizeBand: profile?.size_band ?? null,
      tier: profile?.tier ?? null,
      computedTier: profile?.computed_tier ?? null,
      fitOverride: profile?.fit_override ?? null,
      score: profile?.score ?? null,
      stage: profile?.stage ?? null,
      stageWhen,
      stageStale: profile?.stage_stale ?? false,
      dockStage: profile?.dock_stage ?? null,
      dockStageClaimId: profile?.dock_stage_anchor_claim_id ?? null,
      expansion: profile?.expansion_stage && profile.expansion_claim_id ? { stage: profile.expansion_stage, claimId: profile.expansion_claim_id } : null,
      dockExpansion:
        profile?.dock_expansion_stage && profile.dock_expansion_claim_id ? { stage: profile.dock_expansion_stage, claimId: profile.dock_expansion_claim_id } : null,
      heldEnded: profile?.stage_held_ended ?? 0,
      anchorClaimId: profile?.anchor_claim_id ?? null,
      claimCount: profile?.claim_count ?? 0,
      lastClaimDate: formatDate(lastClaimAt),
      lastClaimAgo: formatAgo(lastClaimAt, now),
      championCount: profile?.candidate_count ?? 0,
      hasProfile: profile?.agency_type != null,
      hasFacts: (profile?.claim_count ?? 0) > 0,
      researchStatus: profile?.research_status ?? "not_researched",
      researchedOn: formatDate(profile?.researched_at ?? null),
      openAnswers,
      block: await accountBlock(supabase, account.id, profile?.block_strength ?? null),
      wayIn: profile?.way_in ?? null,
      crmSystems: profile?.crm_systems ?? [],
    },
  };
});

/**
 * When the current stage holds, true to the sources (S-local-12): "since …"
 * only for a stated date (precision from the anchor fact), else when it was seen.
 */
async function anchorWhen(supabase: Awaited<ReturnType<typeof createClient>>, profile: ProfileRow): Promise<string | null> {
  if (!profile.stage_event_date) return null;
  if (!profile.stage_date_stated || !profile.anchor_claim_id) {
    const seen = profile.anchor_claim_id ? (await loadSeenDates(supabase, [profile.anchor_claim_id])).get(profile.anchor_claim_id) : undefined;
    return factWhen({
      eventDate: null,
      datePrecision: null,
      seenDate: profile.stage_seen_date ?? profile.stage_event_date,
      seenFromPublishDate: seen?.seenFromPublishDate ?? false,
      kind: "stage",
    });
  }
  const { data, error } = await supabase.from("claim").select("date_precision").eq("id", profile.anchor_claim_id).maybeSingle();
  if (error) throw new Error(`Could not load the stage date: ${error.message}`);
  const precision = z.object({ date_precision: z.enum(["day", "month", "year"]).nullable() }).nullable().parse(data)?.date_precision;
  return factWhen({
    eventDate: profile.stage_event_date,
    datePrecision: precision ?? "day",
    seenDate: profile.stage_seen_date,
    seenFromPublishDate: false,
    kind: "stage",
  });
}


/** The account's active block (id + strength), for the Block button. */
async function accountBlock(
  supabase: Awaited<ReturnType<typeof createClient>>,
  accountId: string,
  strength: "block" | "never" | null,
): Promise<AccountCore["block"]> {
  if (!strength) return null;
  const { data, error } = await supabase
    .from("block_list")
    .select("id, strength")
    .eq("target_kind", "account")
    .eq("account_id", accountId)
    .is("undone_at", null)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not load the block: ${error.message}`);
  const row = z.object({ id: z.uuid(), strength: z.enum(["block", "never"]) }).nullable().parse(data);
  return row ? { blockId: row.id, strength: row.strength } : null;
}

// --- Claims -----------------------------------------------------------------

const evidenceRowSchema = z.object({
  id: z.uuid(),
  quote: z.string(),
  quote_translation: z.string().nullable(),
  stance: z.enum(["supports", "contradicts"]),
  captured_via: z.enum(["manual", "ai_extract"]),
  created_at: z.string(),
  source_item: z.object({
    id: z.uuid(),
    url: z.string(),
    title: z.string().nullable(),
    publisher: z.string().nullable(),
    publish_date: z.string().nullable(),
    fetched_at: z.string(),
    tier: z.enum(SOURCE_TIERS),
  }),
});

const claimRowSchema = z.object({
  id: z.uuid(),
  claim_type: z.string(),
  value: z.unknown(),
  stage: z.enum(DFR_STAGES).nullable(),
  event_date: z.string().nullable(),
  date_precision: z.enum(["day", "month", "year"]).nullable(),
  confidence: z.enum(CONFIDENCE_LABELS),
  confidence_override: z.enum(CONFIDENCE_LABELS).nullable(),
  disputed: z.boolean(),
  created_at: z.string(),
  claim_evidence: z.array(evidenceRowSchema),
});

/** Loose read of `value` for display; the strict per-type schemas land in P5 (S-7). */
const claimValueSchema = z
  .object({
    vendor: z.string().optional(),
    model: z.string().nullish(),
    count: z.number().nullish(),
    site: z.string().nullish(),
    title: z.string().optional(),
    summary: z.string().optional(),
    scope: z.enum(["dock", "drones"]).optional(),
    name: z.string().optional(),
    amount: z.union([z.number(), z.string()]).optional(),
    currency: z.string().optional(),
  })
  .partial()
  .catch({});

const TIER_RANK = { primary: 3, strong: 2, weak: 1 } as const;

function toEvidence(e: z.infer<typeof evidenceRowSchema>): EvidenceView {
  return {
    id: e.id,
    sourceId: e.source_item.id,
    sourcePublisher: e.source_item.publisher,
    quote: e.quote,
    translation: e.quote_translation,
    stance: e.stance,
    origin: e.captured_via === "ai_extract" ? "ai" : "manual",
    sourceTitle: e.source_item.title,
    sourceUrl: e.source_item.url,
    sourceTier: e.source_item.tier,
    // QA 11 Nov 2026: the page's own publish date only; the save date is kept apart and shown as such.
    publishDate: formatDate(e.source_item.publish_date),
    savedDate: formatDate(e.source_item.fetched_at),
  };
}

/** Best quote = highest source tier, then newest. */
function best(evidence: z.infer<typeof evidenceRowSchema>[]) {
  return [...evidence].sort(
    (a, b) =>
      TIER_RANK[b.source_item.tier] - TIER_RANK[a.source_item.tier] ||
      (b.source_item.publish_date ?? b.created_at).localeCompare(a.source_item.publish_date ?? a.created_at),
  )[0];
}

function summarise(type: string, value: z.infer<typeof claimValueSchema>): string | null {
  if (type === "dock_deployment" && value.vendor) {
    const parts = [value.vendor, value.model, value.count ? `× ${value.count}` : null].filter(Boolean);
    return parts.join(" ");
  }
  return value.title ?? value.summary ?? value.name ?? null;
}

/** All live claims about the account, newest event first, with evidence summary. */
export const getAccountClaims = cache(async (accountId: string): Promise<ClaimView[]> => {
  await requireUser();
  return loadAccountClaimsWith(await createClient(), accountId);
});

/** getAccountClaims with the caller's client (S-local-51: the Auto-accept job); the caller has checked the session. */
export async function loadAccountClaimsWith(supabase: Awaited<ReturnType<typeof createClient>>, accountId: string): Promise<ClaimView[]> {
  const accountRes = await supabase.from("account").select("canonical_name").eq("id", accountId).maybeSingle();
  if (accountRes.error) throw new Error(`Could not load the account: ${accountRes.error.message}`);
  const accountName = z.object({ canonical_name: z.string() }).nullable().parse(accountRes.data)?.canonical_name ?? null;
  const { data, error } = await supabase
    .from("claim")
    .select(
      "id, claim_type, value, stage, event_date, date_precision, confidence, confidence_override, disputed, created_at, claim_evidence(id, quote, quote_translation, stance, captured_via, created_at, source_item(id, url, title, publisher, publish_date, fetched_at, tier))",
    )
    .eq("subject_account_id", accountId)
    .neq("status", "archived")
    .order("event_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`Could not load claims: ${error.message}`);
  const rows = z.array(claimRowSchema).parse(data);
  const seen = await loadSeenDates(supabase, rows.map((c) => c.id));

  return rows
    .map((c): ClaimView => {
      const value = claimValueSchema.parse(c.value ?? {});
      const supporting = c.claim_evidence.filter((e) => e.stance === "supports");
      const contradicting = c.claim_evidence.filter((e) => e.stance === "contradicts");
      const bestSupport = best(supporting);
      const bestContra = best(contradicting);
      const confidence: Confidence = c.confidence_override ?? c.confidence;
      const s = seen.get(c.id);
      const knownDateIso = c.event_date ?? s?.seenDate ?? null;
      return {
        id: c.id,
        claimType: c.claim_type,
        stage: c.stage,
        confidence,
        computedConfidence: c.confidence,
        isManual: c.confidence_override !== null,
        disputed: c.disputed,
        eventDate: formatDate(c.event_date, c.date_precision),
        eventDateIso: c.event_date,
        datePrecision: c.date_precision,
        knownDateIso,
        when: knownDateIso
          ? factWhen({
              eventDate: c.event_date,
              datePrecision: c.date_precision,
              seenDate: s?.seenDate ?? null,
              seenFromPublishDate: s?.seenFromPublishDate ?? false,
              kind: c.claim_type === "stage" ? "stage" : "other",
            })
          : null,
        sentence: isClaimType(c.claim_type)
          ? factSentence({
              claimType: c.claim_type,
              accountName,
              personName: null,
              stage: c.stage,
              eventDate: null,
              datePrecision: null,
              value: z.record(z.string(), z.unknown()).catch({}).parse(c.value ?? {}),
            })
          : `${accountName ?? "This agency"}: ${summarise(c.claim_type, value) ?? "a fact"}.`,
        summary: summarise(c.claim_type, value),
        aboutDock: c.claim_type === "stage" && value.scope === "dock",
        evidenceCount: c.claim_evidence.length,
        contradictingCount: contradicting.length,
        bestQuote: bestSupport ? toEvidence(bestSupport) : null,
        contradictingQuote: bestContra ? toEvidence(bestContra) : null,
        origin: bestSupport ? toEvidence(bestSupport).origin : bestContra ? toEvidence(bestContra).origin : null,
        dockVendor: c.claim_type === "dock_deployment" ? (value.vendor ?? null) : null,
        dock:
          c.claim_type === "dock_deployment"
            ? { vendor: value.vendor ?? null, model: value.model ?? null, count: value.count ?? null, site: value.site ?? null }
            : null,
        value: z.record(z.string(), z.unknown()).catch({}).parse(c.value ?? {}),
        proof: c.claim_evidence.map(toEvidence),
      };
    });
}

/**
 * Rule 9.3: the newest Likely stage claim whose event month is later than the
 * anchor's (or any, when there is no anchor). It is shown, labelled
 * "Likely: Deployed (Sep 2026)", and never sets the stage.
 */
export function newerLikelyStage(claims: ClaimView[], anchor: ClaimView | null): LikelyStage | null {
  const month = (iso: string | null) => (iso ? iso.slice(0, 7) : "");
  const anchorMonth = anchor ? month(anchor.knownDateIso) : "";
  const newer = claims
    .filter((c) => c.claimType === "stage" && c.stage && c.confidence === "likely" && c.knownDateIso)
    .filter((c) => month(c.knownDateIso) > anchorMonth)
    .sort((a, b) => (b.knownDateIso ?? "").localeCompare(a.knownDateIso ?? ""))[0];
  if (!newer?.stage) return null;
  const stageText = STAGE_WORDS[newer.stage].label;
  return { claimId: newer.id, label: `${CONFIDENCE_WORDS.likely.label}: ${stageText}${newer.when ? ` (${newer.when})` : ""}` };
}

const isClaimType = (t: string): t is ClaimType => (CLAIM_TYPES as readonly string[]).includes(t);

/** Where sources about this agency really disagree (pure rule over its live facts). */
export function accountDisagreements(
  account: { name: string; anchorClaimId: string | null },
  claims: ClaimView[],
): Disagreement[] {
  return findDisagreements({ provenStageFactId: account.anchorClaimId, facts: claims.map(toDisagreementFact) });
}

/** One live fact in the shape the disagreement rule reads (dated by its known date). */
export function toDisagreementFact(c: ClaimView): DisagreementFact {
  return {
    id: c.id,
    claimType: c.claimType,
    sentence: c.sentence,
    confidence: c.confidence,
    disputed: c.disputed,
    stage: c.stage,
    eventDateIso: c.knownDateIso,
    eventDate: c.when,
    dock: c.dock,
    proof: c.proof.map((p) => ({
      sourceId: p.sourceId,
      stance: p.stance,
      quote: p.translation ?? p.quote,
      tier: p.sourceTier,
      pageTitle: p.sourceTitle,
      publisher: p.sourcePublisher,
      date: p.publishDate ? `published ${p.publishDate}` : p.savedDate ? `saved ${p.savedDate}, no publish date` : null,
    })),
  };
}

/** The "DJI Dock" standing chip, from the account's dock_deployment claims. */
export async function getDockStanding(accountId: string): Promise<DockStanding> {
  const claims = await getAccountClaims(accountId);
  const docks = claims.filter((c) => c.claimType === "dock_deployment").map((c) => ({ vendor: c.dockVendor, confidence: c.confidence }));
  return { ...dockStanding(docks), vendors: dockVendors(docks) };
}

/** The "Dock vendor" column for a page of accounts: their live dock facts' vendors (chunks of 200). */
async function dockVendorsByAccount(supabase: Supabase, accountIds: string[]): Promise<Map<string, AccountListRow["dockVendors"]>> {
  const claims = new Map<string, { vendor: string | null; confidence: Confidence }[]>();
  for (let i = 0; i < accountIds.length; i += 200) {
    const { data, error } = await supabase
      .from("claim")
      .select("subject_account_id, value, confidence, confidence_override")
      .eq("claim_type", "dock_deployment")
      .neq("status", "archived")
      .in("subject_account_id", accountIds.slice(i, i + 200));
    if (error) throw new Error(`Could not load dock vendors: ${error.message}`);
    for (const r of data ?? []) {
      if (!r.subject_account_id) continue;
      const v = r.value && typeof r.value === "object" && !Array.isArray(r.value) ? (r.value as { vendor?: unknown }).vendor : null;
      const parsed = z.enum(CONFIDENCE_LABELS).safeParse(r.confidence_override ?? r.confidence);
      claims.set(r.subject_account_id, [...(claims.get(r.subject_account_id) ?? []), { vendor: typeof v === "string" ? v : null, confidence: parsed.success ? parsed.data : "single_weak_source" }]);
    }
  }
  return new Map(accountIds.map((id) => [id, dockVendors(claims.get(id) ?? [])]));
}

// --- People -----------------------------------------------------------------

const employmentRowSchema = z.object({
  id: z.uuid(),
  title: z.string().nullable(),
  title_native: z.string().nullable(),
  unit: z.string().nullable(),
  seniority_level: z.enum(SENIORITY_LEVELS).nullable(),
  seniority_source: z.enum(LEVEL_SOURCES).nullable(),
  last_verified_at: z.string().nullable(),
  person: z.object({
    id: z.uuid(),
    full_name: z.string(),
    native_name: z.string().nullable(),
    merged_into_id: z.uuid().nullable(),
  }),
});

/** Champion statuses shown on the account page (lost ones are not shown). */

const championRowSchema = z.object({
  person_id: z.uuid(),
  status: z.enum(CHAMPION_STATUSES),
});

/**
 * Current employments (end_date is null), grouped by seniority level in
 * ladder order (agency head first), then "Level not known". Each person
 * carries their champion status at this account when it is not lost.
 */
export const getAccountPeople = cache(async (accountId: string): Promise<PeopleGroup[]> => {
  await requireUser();
  const supabase = await createClient();
  const [jobs, champions] = await Promise.all([
    supabase
      .from("employment")
      .select(
        "id, title, title_native, unit, seniority_level, seniority_source, last_verified_at, person(id, full_name, native_name, merged_into_id)",
      )
      .eq("account_id", accountId)
      .is("end_date", null)
      .limit(500),
    supabase
      .from("champion")
      .select("person_id, status")
      .eq("agency_account_id", accountId)
      .neq("status", "lost")
      .limit(500),
  ]);
  if (jobs.error) throw new Error(`Could not load people: ${jobs.error.message}`);
  if (champions.error) throw new Error(`Could not load champions: ${champions.error.message}`);

  const championOf = new Map<string, PersonView["championStatus"]>();
  for (const c of z.array(championRowSchema).parse(champions.data)) {
    if (c.status !== "lost") championOf.set(c.person_id, c.status);
  }

  const people: PersonView[] = z
    .array(employmentRowSchema)
    .parse(jobs.data)
    .filter((e) => e.person.merged_into_id === null)
    .map((e) => ({
      employmentId: e.id,
      personId: e.person.id,
      name: e.person.full_name,
      nativeName: e.person.native_name,
      title: e.title,
      titleNative: e.title_native,
      unit: e.unit,
      level: e.seniority_level,
      levelSource: e.seniority_level ? e.seniority_source : null,
      lastVerified: formatDate(e.last_verified_at),
      championStatus: championOf.get(e.person.id) ?? null,
    }));

  const order: Array<PeopleGroup["level"]> = [...SENIORITY_LEVELS, null];
  return order
    .map((level) => ({
      level,
      people: people.filter((p) => p.level === level).sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((g) => g.people.length > 0);
});

// --- Relationships ----------------------------------------------------------

const relRowSchema = z.object({
  id: z.uuid(),
  from_account_id: z.uuid(),
  to_account_id: z.uuid(),
  rel_type: z.string(),
  evidence_claim_id: z.uuid().nullable(),
  since: z.string().nullable(),
  until: z.string().nullable(),
});

/** S-local-44: the proof facts of links (title + evidence label), keyed by claim id. */
async function linkProofs(supabase: Supabase, claimIds: string[]): Promise<Map<string, NonNullable<RelationshipView["proof"]>>> {
  const out = new Map<string, NonNullable<RelationshipView["proof"]>>();
  if (claimIds.length === 0) return out;
  const { data, error } = await supabase.from("claim").select("id, value, confidence, confidence_override").in("id", claimIds);
  if (error) throw new Error(`Could not load the link proofs: ${error.message}`);
  for (const r of data ?? []) {
    const title = r.value && typeof r.value === "object" && !Array.isArray(r.value) ? (r.value as { title?: unknown }).title : null;
    const label = z.enum(CONFIDENCE_LABELS).safeParse(r.confidence_override ?? r.confidence);
    out.set(r.id, { claimId: r.id, title: typeof title === "string" ? title : null, label: label.success ? label.data : "single_weak_source" });
  }
  return out;
}

/** Parent, live children and dated links (SI, DSP, vendor, case study). */
export const getAccountRelations = cache(async (accountId: string): Promise<AccountRelations> => {
  const user = await requireUser();
  const supabase = await createClient();
  const [accountRes, childrenRes, relRes, parentAuditRes] = await Promise.all([
    supabase.from("account").select("parent_account_id").eq("id", accountId).maybeSingle(),
    supabase
      .from("account")
      .select("id, canonical_name, kind")
      .eq("parent_account_id", accountId)
      .is("merged_into_id", null)
      .order("canonical_name")
      .limit(200),
    supabase
      .from("account_relationship")
      .select("id, from_account_id, to_account_id, rel_type, evidence_claim_id, since, until")
      .or(`from_account_id.eq.${accountId},to_account_id.eq.${accountId}`)
      .order("since", { ascending: false, nullsFirst: false })
      .limit(200),
    // FR-ACCT-2: the last parent change a person made (set_account_parent writes field 'set_parent').
    supabase
      .from("audit_log")
      .select("actor_user_id, at")
      .eq("entity_table", "account")
      .eq("entity_id", accountId)
      .eq("field", "set_parent")
      .order("at", { ascending: false })
      .limit(1),
  ]);
  if (accountRes.error) throw new Error(`Could not load the account: ${accountRes.error.message}`);
  if (parentAuditRes.error) throw new Error(`Could not load the parent history: ${parentAuditRes.error.message}`);
  if (childrenRes.error) throw new Error(`Could not load child accounts: ${childrenRes.error.message}`);
  if (relRes.error) throw new Error(`Could not load relationships: ${relRes.error.message}`);

  const parentId = z.object({ parent_account_id: z.uuid().nullable() }).nullable().parse(accountRes.data)?.parent_account_id ?? null;
  const rels = z.array(relRowSchema).parse(relRes.data);
  const otherIds = [
    ...new Set([...rels.map((r) => (r.from_account_id === accountId ? r.to_account_id : r.from_account_id)), ...(parentId ? [parentId] : [])]),
  ];

  const refs = new Map<string, AccountRef>();
  if (otherIds.length > 0) {
    const { data, error } = await supabase.from("account").select("id, canonical_name, kind").in("id", otherIds);
    if (error) throw new Error(`Could not load related accounts: ${error.message}`);
    for (const r of z.array(refRowSchema).parse(data)) refs.set(r.id, toRef(r));
  }

  const lastSet = z.array(z.object({ actor_user_id: z.uuid().nullable(), at: z.string() })).parse(parentAuditRes.data)[0];
  const owners = lastSet ? await ownerNames() : null;
  const proofs = await linkProofs(supabase, [...new Set(rels.flatMap((r) => (r.evidence_claim_id ? [r.evidence_claim_id] : [])))]);

  return {
    accountId,
    canChangeParent: user.tokenRole === "approver" || user.tokenRole === "admin",
    parentSetBy: lastSet
      ? { name: (lastSet.actor_user_id && owners?.get(lastSet.actor_user_id)) || "a person", date: formatDate(lastSet.at) ?? "" }
      : null,
    parent: parentId ? (refs.get(parentId) ?? null) : null,
    children: z.array(refRowSchema).parse(childrenRes.data).map(toRef),
    links: rels.flatMap((r) => {
      const out = r.from_account_id === accountId;
      const other = refs.get(out ? r.to_account_id : r.from_account_id);
      return other
        ? [
            {
              id: r.id,
              relType: r.rel_type,
              direction: out ? ("out" as const) : ("in" as const),
              other,
              since: formatDate(r.since),
              until: formatDate(r.until),
              proof: r.evidence_claim_id ? (proofs.get(r.evidence_claim_id) ?? null) : null,
            },
          ]
        : [];
    }),
  };
});

// --- Program members (S-local-44) ---------------------------------------------

/**
 * The forces and services in a program this account runs (open program_member
 * links pointing here), each with its OWN stage and dock facts: nothing passes
 * along the link (S-local-30). Sorted by name.
 */
export const getProgramMembers = cache(async (accountId: string): Promise<ProgramMemberRow[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("account_relationship")
    .select("id, from_account_id, to_account_id, rel_type, evidence_claim_id, since, until")
    .eq("to_account_id", accountId)
    .eq("rel_type", "program_member")
    .is("until", null)
    .limit(500);
  if (error) throw new Error(`Could not load the program members: ${error.message}`);
  const rels = z.array(relRowSchema).parse(data);
  if (rels.length === 0) return [];
  const ids = [...new Set(rels.map((r) => r.from_account_id))];
  const [profiles, docks, proofs] = await Promise.all([
    supabase.from("v_dfr_account_profile").select("account_id, canonical_name, kind, stage").in("account_id", ids),
    dockVendorsByAccount(supabase, ids),
    linkProofs(supabase, [...new Set(rels.flatMap((r) => (r.evidence_claim_id ? [r.evidence_claim_id] : [])))]),
  ]);
  if (profiles.error) throw new Error(`Could not load the program members: ${profiles.error.message}`);
  const byId = new Map((profiles.data ?? []).map((p) => [p.account_id, p]));
  return rels
    .flatMap((r) => {
      const p = byId.get(r.from_account_id);
      if (!p?.account_id || !p.canonical_name) return [];
      return [
        {
          relationshipId: r.id,
          member: toRef(refRowSchema.parse({ id: p.account_id, canonical_name: p.canonical_name, kind: p.kind })),
          stage: p.stage ?? null,
          docks: docks.get(r.from_account_id) ?? [],
          proof: r.evidence_claim_id ? (proofs.get(r.evidence_claim_id) ?? null) : null,
          since: formatDate(r.since),
        },
      ];
    })
    .sort((a, b) => a.member.name.localeCompare(b.member.name));
});

// --- Everything at once -----------------------------------------------------

/** The whole account page in one call (sections use the parts directly). */
export async function getAccount(id: string) {
  const core = await getAccountCore(id);
  if (core.status !== "found") return core;
  const [claims, people, relations, dock] = await Promise.all([
    getAccountClaims(id),
    getAccountPeople(id),
    getAccountRelations(id),
    getDockStanding(id),
  ]);
  return { ...core, claims, people, relations, dock };
}

const overviewSchema = z.object({
  funnel: z.object({ universe: z.number(), researched: z.number(), dji: z.number(), champion: z.number(), tier12: z.number(), qualified: z.number() }),
  needs: z.object({ pending_review: z.number(), new_7d: z.number(), stage_stale: z.number(), no_owner: z.number(), not_researched: z.number() }),
  by_stage: z.array(z.object({ key: z.string(), n: z.number() })),
  by_tier: z.array(z.object({ key: z.string(), n: z.number() })),
  by_country: z.array(z.object({ key: z.string(), n: z.number() })),
  other_countries: z.coerce.number(),
  added_weekly: z.array(z.object({ week: z.string(), n: z.number() })),
  hidden_crm: z.coerce.number(),
});

/** S-local-18: the lead funnel, what needs a person, and the breakdowns, for the top of the Accounts page. */
export async function getAccountOverview(opts: { showBlocked: boolean; showCrm: boolean }): Promise<AccountOverview> {
  await requireUser();
  const supabase = await createClient();
  const [{ data, error }, leads] = await Promise.all([
    supabase.rpc("account_overview", { p_show_blocked: opts.showBlocked, p_show_crm: opts.showCrm }),
    getLeadsPage(),
  ]);
  if (error) throw new Error(`Could not load the overview: ${error.message}`);
  const o = overviewSchema.parse(data);
  return {
    funnel: o.funnel,
    needs: { pendingReview: o.needs.pending_review, new7d: o.needs.new_7d, stageStale: o.needs.stage_stale, noOwner: o.needs.no_owner, notResearched: o.needs.not_researched },
    byStage: o.by_stage,
    byTier: o.by_tier,
    byCountry: o.by_country.map((c) => ({ ...c, name: countryName(c.key) ?? c.key })),
    otherCountries: o.other_countries,
    addedWeekly: o.added_weekly,
    hiddenCrm: o.hidden_crm,
    readyToQualify: leads.candidates.length,
  };
}

/**
 * V7 Accounts quick-view counts (board V7_Accounts: With a dock · In FlytForce ·
 * Tier 1 · Tier 2 · All), for the scope country only, so a count never
 * depends on the other filters. One `head` count query per view.
 */
export async function accountViewCounts(country: string | null, segment: Segment | null = null): Promise<Record<"dock" | "flytforce" | "tier1" | "tier2" | "all", number | null>> {
  await requireUser();
  const supabase = await createClient();
  const none = { dock: null, flytforce: null, tier1: null, tier2: null, all: null };
  // S-local-79: one read of the precomputed list, same filters as the list (partner kinds out, Never out, hidden CRMs
  // out except in the In FlytForce view).
  const hidden = await hiddenCrmSystems();
  const { data, error } = await supabase
    .rpc("account_view_counts", { p_country: country ?? undefined, p_exclude_kinds: [...PARTNER_ACCOUNT_KINDS], p_hidden_crm: hidden, p_segment: segment ?? undefined })
    .maybeSingle();
  // A count is decoration: on a slow database the chips show without their numbers.
  if (error || !data) {
    if (error) console.error("accounts: could not count the quick views", error.message);
    return none;
  }
  return { dock: data.dock, flytforce: data.flytforce, tier1: data.tier1, tier2: data.tier2, all: data.all_accounts };
}

// --- Program link form (S-local-44) -------------------------------------------

/** What the Add program form offers: this account's live Initiative facts and the names it may link to. */
export const getProgramFormOptions = cache(
  async (accountId: string): Promise<{ facts: { id: string; title: string; label: string }[]; names: string[] }> => {
    await requireUser();
    const supabase = await createClient();
    const { data: self, error: selfError } = await supabase.from("account").select("country_code").eq("id", accountId).maybeSingle();
    if (selfError) throw new Error(`Could not load the account: ${selfError.message}`);
    const [facts, names] = await Promise.all([
      supabase
        .from("claim")
        .select("id, value, confidence, confidence_override")
        .eq("subject_account_id", accountId)
        .eq("claim_type", "initiative")
        .neq("status", "archived")
        .limit(50),
      selectAll<{ canonical_name: string }>((from, to) => {
        let q = supabase.from("account").select("canonical_name").is("merged_into_id", null).neq("id", accountId);
        q = self?.country_code ? q.or(`country_code.eq.${self.country_code},kind.eq.parent_body`) : q.eq("kind", "parent_body");
        return q.order("canonical_name").order("id").range(from, to);
      }),
    ]);
    if (facts.error) throw new Error(`Could not load the initiative facts: ${facts.error.message}`);
    return {
      facts: (facts.data ?? []).map((r) => {
        const title = r.value && typeof r.value === "object" && !Array.isArray(r.value) ? (r.value as { title?: unknown }).title : null;
        const label = z.enum(CONFIDENCE_LABELS).safeParse(r.confidence_override ?? r.confidence);
        return {
          id: r.id,
          title: typeof title === "string" ? title : "Initiative",
          label: CONFIDENCE_WORDS[label.success ? label.data : "single_weak_source"].label,
        };
      }),
      names: [...new Set(names.map((n) => n.canonical_name))],
    };
  },
);
