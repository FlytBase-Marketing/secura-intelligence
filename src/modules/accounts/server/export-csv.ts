import "server-only";
import { listAppUsers } from "@/modules/admin/server";
import { contactStatusWord, isContactStatus } from "@/modules/champions";
import { docksText } from "@/modules/claims";
import { requireUser } from "@/shared/auth/session";
import { selectIn } from "@/shared/paging";
import { getScopeCountry } from "@/shared/shell/scope";
import { createClient } from "@/shared/supabase/server";
import { STAGE_WORDS, SSP_ACCOUNT_WORDS as SW, V7_ACCOUNT_WORDS as W } from "@/shared/ui/words";
import { toCsv, type CsvValue } from "../rules/csv-export";
import { FRESHNESS_WORDS } from "../rules/freshness";
import { reachTierOf } from "../rules/ssp-reach";
import { descendants } from "../rules/ssp-tree";
import { AGENCY_TYPE_LABELS } from "../ui/labels";
import { listAccounts, MAX_PAGE_SIZE, parseAccountListParams } from "./queries";
import { sspTree } from "./ssp-panels";
import { listSspRows } from "./ssp-queries";
import type { AccountListRow } from "./types";
import { accountRowExtras, type V7RowExtras } from "./v7-queries";

/**
 * Accounts › Export CSV (route `/accounts/export`; owner, 15 Dec 2026): every account the list's filters, quick view
 * and tab select (or exactly the ticked rows, `?ids=`), all pages, with every field the list knows. The SSP tab
 * (`seg=ssp`) exports its own table with its own filters.
 */

type SP = Record<string, string | string[] | undefined>;

/** A big export stops here (the whole universe is ~13,000 accounts). */
const EXPORT_CAP = 25_000;
/** Pages of 100 read side by side. */
const PARALLEL = 4;

const CONFIDENCE_TEXT: Record<string, string> = {
  verified: "Verified",
  likely: "Likely",
  single_weak_source: "Single weak source",
  sources_disagree: "Sources disagree",
};
const stageWord = (stage: string | null) =>
  stage && stage in STAGE_WORDS ? STAGE_WORDS[stage as keyof typeof STAGE_WORDS].technical : "";
const typeWord = (t: string | null) => (t ? ((AGENCY_TYPE_LABELS as Record<string, string>)[t] ?? t) : "");
const emailWord = (state: string) => (W.emailState as Record<string, string>)[state] ?? W.emailState.not_found;
const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : "");

async function userNames(): Promise<Map<string, string>> {
  const users = await listAppUsers();
  return new Map(users.map((u) => [u.id, u.display_name ?? u.email]));
}

/** Every row the list's params select, page by page (pages of 100, four at a time). */
async function allListRows(searchParams: SP): Promise<AccountListRow[]> {
  const scope = await getScopeCountry();
  const raw: SP = { ...searchParams, pageSize: String(MAX_PAGE_SIZE) };
  if (scope) raw.country = scope;
  const params = parseAccountListParams(raw);
  const first = await listAccounts({ ...params, page: 1 });
  const total = Math.min(first.total, EXPORT_CAP);
  const pages = Math.ceil(total / MAX_PAGE_SIZE);
  const rows = [...first.rows];
  for (let p = 2; p <= pages; p += PARALLEL) {
    const batch = Array.from({ length: Math.min(PARALLEL, pages - p + 1) }, (_, i) => p + i);
    const got = await Promise.all(batch.map((page) => listAccounts({ ...params, page })));
    // A page past the end comes back as page 1 (PGRST103): the list shrank meanwhile; stop there.
    for (const res of got) if (batch.includes(res.page)) rows.push(...res.rows);
    if (got.some((res) => !batch.includes(res.page) || res.rows.length < MAX_PAGE_SIZE)) break;
  }
  return rows.slice(0, EXPORT_CAP);
}

/** The extras (docks, contact, MQL, evidence …) in chunks of 100 rows, as the list reads them per page. */
async function allExtras(rows: AccountListRow[]): Promise<Map<string, V7RowExtras>> {
  const out = new Map<string, V7RowExtras>();
  const parts: AccountListRow[][] = [];
  for (let i = 0; i < rows.length; i += MAX_PAGE_SIZE) parts.push(rows.slice(i, i + MAX_PAGE_SIZE));
  for (let i = 0; i < parts.length; i += PARALLEL) {
    for (const m of await Promise.all(parts.slice(i, i + PARALLEL).map((part) => accountRowExtras(part)))) {
      for (const [k, v] of m) out.set(k, v);
    }
  }
  return out;
}

async function parentNames(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const supabase = await createClient();
  const rows = await selectIn(
    ids,
    (chunk, from, to) => supabase.from("account").select("id, canonical_name").in("id", chunk).order("id").range(from, to),
    { what: "parent accounts" },
  );
  return new Map(rows.map((r) => [r.id, r.canonical_name]));
}

const ACCOUNT_HEAD = [
  "Account ID",
  "Account",
  "Native name",
  "Link",
  "Agency type",
  "Country",
  "Country code",
  "Region",
  "Website",
  "Parent account",
  "Units",
  "Verified DJI dock",
  "MQL",
  "Docks",
  "Dock",
  "Run by",
  "Sites",
  "Dock vendors",
  "Dock stage",
  "Drone stage",
  "Stage is stale",
  "Evidence",
  "Tier",
  "Tier set by hand",
  "Score",
  "Freshness",
  "Latest source",
  "Facts",
  "Pending review",
  "Primary contact",
  "Contact status",
  "Job title",
  "Email",
  "Kundli",
  "Next best action",
  "Owner",
  "Research status",
  "In CRM",
  "Added",
] as const;

const RESEARCH_TEXT: Record<string, string> = { not_researched: "Not researched yet", researching: "Researching", researched: "Researched" };

function accountLine(r: AccountListRow, x: V7RowExtras | undefined, parents: Map<string, string>, origin: string): CsvValue[] {
  const dock = x?.dock;
  const c = x?.topContact ?? null;
  return [
    r.id,
    r.name,
    r.nativeName,
    `${origin}/accounts/${r.id}`,
    typeWord(r.agencyType),
    r.countryName,
    r.countryCode,
    r.region,
    r.domain,
    r.parentAccountId ? (parents.get(r.parentAccountId) ?? r.parentAccountId) : "",
    r.childCount || "",
    r.djiDockProven,
    x?.mql ?? false,
    dock ? docksText(dock) : "",
    dock?.models.join(", "),
    dock?.operators.join(", "),
    dock?.sites.map((s) => `${s.name} (${s.docks}${s.atLeast ? "+" : ""})`).join("; "),
    r.dockVendors.map((v) => `${v.vendor} (${CONFIDENCE_TEXT[v.confidence] ?? v.confidence})`).join("; "),
    stageWord(r.dockStage),
    stageWord(r.stage),
    r.stageStale,
    x?.evidence ? `${CONFIDENCE_TEXT[x.evidence.value] ?? x.evidence.value}${x.evidence.setByHand ? " (Set by hand)" : ""}` : "",
    r.tier ? `Tier ${r.tier}` : W.notScored,
    r.tierIsManual,
    r.score,
    x?.freshness ? FRESHNESS_WORDS[x.freshness] : "",
    day(x?.newestFact),
    r.claimCount,
    r.openAnswers,
    c?.name ?? "",
    c?.status && isContactStatus(c.status) ? contactStatusWord(c.status) : "",
    c?.title,
    c ? emailWord(c.emailState) : "",
    x?.kundliVersion ? `Version ${x.kundliVersion}` : "",
    x?.next?.label,
    r.ownerName,
    RESEARCH_TEXT[r.researchStatus] ?? r.researchStatus,
    r.crmSystems.join(", "),
    r.addedOn,
  ];
}

const SSP_HEAD = [
  "Account ID",
  "Account",
  "Link",
  "Parent account",
  "Level",
  SW.columns.type,
  SW.columns.country,
  "Country code",
  SW.columns.status,
  SW.reason,
  SW.notes,
  "Status set by",
  "Status set on",
  SW.columns.reach,
  SW.columns.evidence,
  "DJI dock",
  "Uses FlytBase",
  SW.columns.partners,
  SW.columns.revenue,
  "Revenue currency",
  "Revenue year",
  "Revenue scope",
  "Revenue source",
  SW.columns.linkedin,
  SW.columns.website,
  "Domain",
] as const;

async function sspCsv(searchParams: SP, origin: string): Promise<string> {
  const scope = await getScopeCountry();
  const [all, names] = await Promise.all([listSspRows(), userNames()]);
  const sp: SP = scope ? { ...searchParams, country: scope } : searchParams;
  const get = (k: string) => {
    const v = sp[k];
    return ((Array.isArray(v) ? v[0] : v) ?? "").trim();
  };
  const { tree } = sspTree(all, get);
  const byId = new Map(all.map((r) => [r.id, r]));
  const ordered = tree.flatMap((n) => [{ row: n.row, depth: 0 }, ...descendants(n).map((d) => ({ row: d.row, depth: d.depth }))]);
  const lines = ordered.map(({ row: r, depth }): CsvValue[] => [
    r.id,
    r.name,
    `${origin}/accounts/${r.id}`,
    r.parentId ? (byId.get(r.parentId)?.name ?? r.parentId) : "",
    depth,
    r.kind === "parent_body" ? SW.group : typeWord(r.agencyType),
    r.countryName,
    r.countryCode,
    r.status ? (SW.statuses[r.status] ?? r.status) : "",
    r.reason,
    r.notes,
    r.setBy ? (names.get(r.setBy) ?? "") : "",
    day(r.setAt),
    reachTierOf(r, all),
    SW.evidence[r.evidence] ?? r.evidence,
    r.djiDock,
    r.usesFlytbase,
    r.partners.join(", "),
    r.revenue?.amount,
    r.revenue?.currency,
    r.revenue?.year,
    r.revenue?.scope,
    r.revenue?.basis ? (SW.basis[r.revenue.basis] ?? r.revenue.basis) : "",
    r.linkedinUrl,
    r.website,
    r.domain,
  ]);
  return toCsv(SSP_HEAD, lines);
}

/** The CSV text for `/accounts/export`. `origin` makes the Link column absolute. */
export async function accountsCsv(searchParams: SP, origin = ""): Promise<string> {
  await requireUser();
  const seg = Array.isArray(searchParams.seg) ? searchParams.seg[0] : searchParams.seg;
  if (seg === "ssp" && !searchParams.ids) return sspCsv(searchParams, origin);
  const rows = await allListRows(searchParams);
  const [extras, parents] = await Promise.all([
    allExtras(rows),
    parentNames([...new Set(rows.map((r) => r.parentAccountId).filter((id): id is string => !!id))]),
  ]);
  return toCsv(ACCOUNT_HEAD, rows.map((r) => accountLine(r, extras.get(r.id), parents, origin)));
}
