import "server-only";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { SavedViewsMenu } from "@/modules/admin";
import { listSavedViews, WatchButton } from "@/modules/admin/server";
import {
  listAccountChanges,
  type AccountChangeRow,
} from "@/modules/recommendations/server";
import {
  AccountContactsPanel,
  AccountOrgChart,
  listAccountContacts,
  type ContactRow,
} from "@/modules/champions/server";
import { contactStatusWord, isContactStatus, type ContactStatus } from "@/modules/champions";
import { CountryProcurementPanel } from "@/modules/markets/server";
import { getAccountTenders } from "@/modules/tenders/server";
import { getAccountBriefText, WriteNowButton } from "@/modules/extraction/server";
import { requireUser } from "@/shared/auth/session";
import { SectionErrorBoundary } from "@/shared/ui/section-error";
import { TimeoutNotice } from "@/shared/ui/timeout-notice";
import { readOrTimeout, TIMED_OUT } from "@/shared/db-errors";
import { AddedAutomaticallyCard } from "./auto-accept-panels";
import { AccountScoreCard } from "./score-card";
import { CompanyProfileCard } from "./company-profile-card";
import { SspAccountsPanel } from "./ssp-panels";
import { AccountPendingEventsCard } from "@/modules/events/server";
import { AccountLeadQualificationCard } from "@/modules/leads/server";
import { AccountOutreachHeaderAction, AccountOutreachTab } from "@/modules/outreach/server";
import { OUTREACH_WORDS } from "@/shared/ui/words-outreach";
import { Icon } from "@/shared/shell/icons";
import {
  AiMark,
  AiText,
  BarList,
  Card,
  CardGrid,
  DetailList,
  DataTable,
  EmptyState,
  EvidenceLine,
  FieldGrid,
  FilterBar,
  H3,
  LinkButton,
  Muted,
  PageHeader,
  Pager,
  PlainList,
  QuickViews,
  SegmentTabs,
  QuoteBlock,
  Row,
  RowCheckbox,
  SelectAllCheckbox,
  Small,
  Stack,
  StatusLine,
  Tabs,
  Tag,
  DotWord,
  TextLink,
  Timeline,
  ClearFiltersButton,
  Disclosure,
  formatDay,
  listParams,
  AtLeast,
  CellSub,
  ExpandLink,
  NameCell,
  type Column,
  type SubRow,
  type KeyField,
  type TimelineEntry,
  type Tone,
} from "@/shared/kit";
import {
  countryName,
  getScopeCountry,
  listScopeCountries,
} from "@/shared/shell/scope";
import { QuoteTranslate } from "@/shared/ui/english";
import {
  BID_WORDS,
  CONFIDENCE_WORDS,
  PROGRAM_WORDS,
  PRIORITY_WORDS,
  STAGE_WORDS,
  TENDER_WORDS,
  TIER_WORDS,
  AUTO_ACCEPT_WORDS,
  SCORE_CARD_WORDS,
  V7_CONTACT_WORDS as CONTACT_WORDS,
  V7_ACCOUNT_WORDS as W,
} from "@/shared/ui/words";
import { AGENCY_TYPES } from "../rules/agency-type";
import { docksText, dockSummary, type DockSummary } from "@/modules/claims";
import { formatAgo } from "./format";
import { FRESHNESS_WORDS, newestDate } from "../rules/freshness";
import { historyFieldWord } from "../rules/history-words";
import { AGENCY_TYPE_LABELS, relationshipLabel } from "../ui/labels";
import { KundliMarkdown, splitKundli } from "../ui/kundli-markdown";
import kundliStyles from "../ui/kundli.module.css";
import {
  AccountsSelection,
  AddAccountButton,
  GenerateKundliButton,
} from "../ui/v7-actions";
import {
  accountViewCounts,
  getAccountClaims,
  getAccountCore,
  getAccountRelations,
  getDockStanding,
  getProgramFormOptions,
  getProgramMembers,
  listAccounts,
  parseAccountListParams,
} from "./queries";
import type { AccountCore, AccountListRow, ClaimView, RelationshipView } from "./types";
import { AddProgramButton, EndProgramButton } from "../ui/program-actions";
import {
  accountRowExtras,
  canGenerateKundli,
  factsChangedSince,
  getAccountHistory,
  getAccountLeadLine,
  getAccountSources,
  getCountryPlaces,
  getKundliDocs,
  getResearchFeeds,
  getTimelineRows,
  ownerOptions,
  type HistoryRow,
  type SavedPageRow,
  type V7RowExtras,
} from "./v7-queries";

type SP = Record<string, string | string[] | undefined>;

/** V7 rail and list order: the ladder without Ended. */
const RAIL_STAGES = [
  "intent",
  "pilot",
  "procurement",
  "deployed",
  "expanded",
] as const;
const stageWord = (stage: string | null) =>
  stage && stage in STAGE_WORDS
    ? STAGE_WORDS[stage as keyof typeof STAGE_WORDS].technical
    : null;
const typeWord = (t: string | null) =>
  t ? ((AGENCY_TYPE_LABELS as Record<string, string>)[t] ?? null) : null;
const typeLine = (type: string | null, cc: string | null) =>
  [typeWord(type), cc ? countryName(cc) : null].filter(Boolean).join(", ");
const emailWord = (state: string) =>
  (W.emailState as Record<string, string>)[state] ?? W.emailState.not_found;

/* ====================================================================
 * /accounts (board V7_Accounts)
 * ==================================================================== */

/** Agency type → the object colour its tag takes (decision 30: one coloured tag per row, like Dock Radar's Industry). */
const TYPE_TONE: Partial<Record<string, Tone>> = {
  police_local: "accounts",
  police_national: "accounts",
  ministry_of_interior: "accounts",
  military_police: "accounts",
  fire: "events",
  emergency_management: "events",
  search_and_rescue: "contacts",
  ems: "contacts",
  border_guard: "markets",
  coast_guard: "markets",
  customs: "markets",
  port_authority: "markets",
  airport_operator: "markets",
  municipality: "outreach",
  regional_government: "outreach",
  environment_agency: "leads",
  forestry: "leads",
};

/** The tick after a name: a Verified DJI dock (Dock Radar puts its "checked" tick here). */
function VerifiedDjiTick() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" role="img" aria-label={W.verifiedDjiDock} style={{ marginLeft: 6, verticalAlign: "-2px", flex: "none" }}>
      <title>{W.verifiedDjiDock}</title>
      <circle cx="12" cy="12" r="11" fill="var(--c-accounts-soft)" />
      <path d="M7 12.5l3.2 3.2L17 9" stroke="var(--c-accounts)" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DocksCell({ dock }: { dock: V7RowExtras["dock"] | undefined }) {
  if (!dock) return <Muted>—</Muted>;
  const text = docksText(dock);
  return (
    <>
      {text === null ? <Muted>—</Muted> : dock.atLeast ? <AtLeast title={W.docksHelp}>{text}</AtLeast> : text}
      {dock.disputed ? (
        <CellSub>
          <DotWord value="sources_disagree">{W.sourcesDisagree}</DotWord>
        </CellSub>
      ) : null}
    </>
  );
}

function DockCell({ dock }: { dock: V7RowExtras["dock"] | undefined }) {
  if (!dock || dock.docks === null) return <Muted>—</Muted>;
  return (
    <>
      {dock.models.length ? dock.models.join(", ") : <Muted>{W.makerUnknown}</Muted>}
      {dock.operators.length ? <CellSub>{W.runBy(dock.operators.join(", "))}</CellSub> : null}
    </>
  );
}

/**
 * "Dock at account" on Leads, Contacts and Signals (decision 30): the dock models, with the count under them
 * ("DJI Dock 3" / "4+ docks"). No dock fact → a dash.
 */
export function DockAtAccountCell({ dock }: { dock: DockSummary | undefined }) {
  if (!dock || dock.docks === null) return <Muted>—</Muted>;
  const n = docksText(dock);
  return (
    <>
      {dock.models.length ? dock.models.join(", ") : <Muted>{W.makerUnknown}</Muted>}
      <CellSub>
        {dock.atLeast ? <AtLeast title={W.docksHelp}>{n}</AtLeast> : n} {dock.docks === 1 && !dock.atLeast ? "dock" : "docks"}
        {dock.operators.length ? `. ${W.runBy(dock.operators.join(", "))}` : ""}
      </CellSub>
    </>
  );
}

function columns(
  ids: string[],
  extras: Map<string, V7RowExtras>,
  openHref: (id: string | null) => string,
  openId: string | null,
): Column<AccountListRow>[] {
  const x = (r: AccountListRow) => extras.get(r.id);
  const now = new Date();
  return [
    {
      key: "sel",
      header: <SelectAllCheckbox ids={ids} />,
      frozen: 52,
      cell: (r) => <RowCheckbox id={r.id} />,
    },
    {
      key: "account",
      header: W.columns.account,
      frozen: true,
      width: "300px",
      cell: (r) => {
        const sites = x(r)?.dock.sites ?? [];
        const open = openId === r.id;
        return (
          <NameCell
            expand={
              sites.length > 1 ? (
                <ExpandLink href={openHref(open ? null : r.id)} open={open}>
                  {W.sitesButton(sites.length)}
                </ExpandLink>
              ) : undefined
            }
          >
            <Link href={`/accounts/${r.id}`} style={{ fontWeight: 500, textDecoration: "none" }}>
              {r.name}
            </Link>
            {r.djiDockProven ? <VerifiedDjiTick /> : null}
            {x(r)?.mql ? (
              <>
                {" "}
                <Tag tone="leads">MQL</Tag>
              </>
            ) : null}
          </NameCell>
        );
      },
    },
    {
      key: "type",
      header: W.columns.agencyType,
      cell: (r) => (r.agencyType ? <Tag tone={TYPE_TONE[r.agencyType] ?? "settings"}>{typeWord(r.agencyType)}</Tag> : <Muted>—</Muted>),
    },
    {
      key: "country",
      header: W.columns.country,
      cell: (r) => (
        <>
          {r.countryName ?? <Muted>—</Muted>}
          {r.region ? <CellSub>{r.region}</CellSub> : null}
        </>
      ),
    },
    { key: "docks", header: W.columns.docks, help: W.docksHelp, align: "right", cell: (r) => <DocksCell dock={x(r)?.dock} /> },
    { key: "dock", header: W.columns.dock, help: W.dockHelp, cell: (r) => <DockCell dock={x(r)?.dock} /> },
    {
      key: "stage",
      header: W.columns.dockStage,
      // S-local-45: the dock / DFR programme's stage; any drone use shows muted below when there is no dock stage.
      cell: (r) =>
        stageWord(r.dockStage) ??
        (r.stage ? <Muted>{W.droneStageLine(stageWord(r.stage) ?? "")}</Muted> : <Muted>{W.noDockStage}</Muted>),
    },
    {
      key: "tier",
      header: W.columns.tier,
      cell: (r) => (r.tier ? <span style={{ whiteSpace: "nowrap" }}>Tier {r.tier}</span> : <Muted>{W.notScored}</Muted>),
    },
    {
      key: "contact",
      header: W.columns.primaryContact,
      cell: (r) => {
        const c = x(r)?.topContact;
        if (!c) return <Muted>{W.notFoundYet}</Muted>;
        const status = c.status && isContactStatus(c.status) && (c.status === "champion" || c.status === "decision_maker") ? contactStatusWord(c.status) : null;
        return (
          <>
            <Link href={`/contacts/${c.personId}`}>{c.name}</Link>
            {status ? (
              <>
                {" "}
                <Tag tone="contacts">{status}</Tag>
              </>
            ) : null}
            {c.title ? <CellSub>{c.title}</CellSub> : null}
          </>
        );
      },
    },
    {
      key: "latest",
      header: W.columns.latestSource,
      cell: (r) => {
        const d = x(r)?.newestFact;
        if (!d) return <Muted>—</Muted>;
        return (
          <>
            <span style={{ whiteSpace: "nowrap" }}>{formatDay(d)}</span>
            <CellSub>{formatAgo(d, now)}</CellSub>
          </>
        );
      },
    },
  ];
}

/** Sites under an open account row (decision 30: Dock Radar's "N sites ▾"). */
function siteRows(r: AccountListRow, extras: Map<string, V7RowExtras>, openId: string | null): SubRow[] | null {
  if (openId !== r.id) return null;
  const dock = extras.get(r.id)?.dock;
  if (!dock || dock.sites.length < 2) return null;
  return dock.sites.map((site) => ({
    key: site.name,
    cells: {
      account: site.name,
      country: r.countryName ?? undefined,
      docks: site.atLeast ? <AtLeast title={W.docksHelp}>{`${site.docks}+`}</AtLeast> : String(site.docks),
      dock: site.models.length ? site.models.join(", ") : <Muted>{W.makerUnknown}</Muted>,
      latest: site.newestDate ? formatDay(site.newestDate) : undefined,
    },
  }));
}

/** `/accounts` (board V7_Accounts). Render inside <Suspense>. */
export async function AccountsListV7Panel({
  searchParams,
}: {
  searchParams: SP;
}) {
  // Owner decision 31: the SSP tab has its own table (groups with child accounts, Status, research) and popup.
  if (searchParams.seg === "ssp") return <SspAccountsPanel searchParams={searchParams} />;
  const lp = listParams("/accounts", searchParams);
  const scope = await getScopeCountry();
  const raw: SP = { ...searchParams, pageSize: String(lp.pageSize) };
  if (scope) raw.country = scope;
  const params = parseAccountListParams(raw);
  // Remediation plan Phase 5: a read that takes too long shows "This took too long. Try again." with Retry.
  // S-local-95: the row extras start as soon as the page of accounts is in, not after the five other reads.
  const listRead = listAccounts(params);
  const loaded = await readOrTimeout(
    Promise.all([
      Promise.all([listRead, accountViewCounts(scope, params.seg), ownerOptions(), listScopeCountries(), listSavedViews("accounts")]),
      listRead.then((l) => accountRowExtras(l.rows)),
    ] as const),
  );
  if (loaded === TIMED_OUT)
    return (
      <>
        <PageHeader title={W.title} />
        <TimeoutNotice label="accounts" />
      </>
    );
  const [[list, counts, owners, countries, views], extras] = loaded;
  const active =
    params.view ?? (lp.get("view") === "all" || !lp.get("view") ? "all" : "");
  const qv = (view: keyof typeof W.quickViews) => ({
    label: W.quickViews[view],
    href: lp.href({ view }),
    count: counts[view],
    active: active === view,
  });
  const filtered = Boolean(
    lp.get("country") ||
    lp.get("agencyType") ||
    lp.get("stage") ||
    lp.get("owner") ||
    lp.get("q"),
  );
  const ids = list.rows.map((r) => r.id);
  const openId = lp.get("open") || null;
  // Footer total like Dock Radar's "· 129+ docks": the Docks column summed over the rows on this page.
  const pageSums = list.rows.reduce(
    (acc, r) => {
      const d = extras.get(r.id)?.dock;
      return d && d.docks !== null ? { n: acc.n + d.docks, plus: acc.plus || d.atLeast } : acc;
    },
    { n: 0, plus: false },
  );
  const pageDocks = `${pageSums.n.toLocaleString("en-GB")}${pageSums.plus ? "+" : ""}`;
  const countryOptions = countries.map((c) => ({
    value: c.code,
    label: c.name,
  }));

  return (
    <>
      <PageHeader
        title={W.title}
        description={W.description(
          counts.all ?? list.total,
          scope ? 1 : countries.length,
        )}
        actions={
          <>
            <SavedViewsMenu
              page="accounts"
              basePath="/accounts"
              views={views}
            />
            <AddAccountButton
              countries={countryOptions}
              defaultCountry={scope}
            />
          </>
        }
      />
      <SegmentTabs lp={lp} segment={params.seg} />
      <QuickViews
        items={[
          qv("dock"),
          qv("flytforce"),
          qv("tier1"),
          qv("tier2"),
          qv("all"),
        ]}
      />
      <FilterBar
        keep={["view", "seg"]}
        selects={[
          ...(scope
            ? []
            : [
                {
                  name: "country",
                  label: W.filters.country,
                  options: countryOptions,
                },
              ]),
          {
            name: "agencyType",
            label: W.filters.agencyType,
            options: AGENCY_TYPES.map((t) => ({
              value: t,
              label: AGENCY_TYPE_LABELS[t],
            })),
          },
          {
            name: "stage",
            label: W.filters.dockStage,
            options: [
              ...RAIL_STAGES.map((st) => ({
                value: st,
                label: stageWord(st) ?? st,
              })),
              { value: "ended", label: stageWord("ended") ?? "Ended" },
              { value: "none", label: W.noStage },
            ],
          },
          {
            name: "owner",
            label: W.filters.owner,
            options: [...owners, { value: "none", label: W.filters.noOwner }],
          },
        ]}
        search={{
          label: W.filters.search,
          placeholder: W.filters.searchPlaceholder,
        }}
      />
      <AccountsSelection owners={owners}>
        <DataTable
          caption={W.title}
          rows={list.rows}
          rowKey={(r) => r.id}
          columns={columns(ids, extras, (id) => lp.href({ open: id ?? "" }), openId)}
          subRows={(r) => siteRows(r, extras, openId)}
          minWidth={1500}
          empty={
            <EmptyState
              title={W.empty}
              action={
                filtered ? <ClearFiltersButton keep={["view", "seg"]} /> : undefined
              }
            />
          }
          foot={
            <Pager
              page={list.page}
              pageSize={lp.pageSize}
              total={list.total}
              hrefFor={(p) => lp.href({ page: p })}
              sortNote={`${W.listSortNote}, ${W.docksFoot(pageDocks)}`}
            />
          }
          howToRead={[
            { term: W.columns.account, text: "The agency; opens the account record. The tick means a Verified DJI dock; MQL means a marketing qualified lead. “N sites” opens the sites underneath. The list is sorted by tier, then score." },
            { term: W.columns.agencyType, text: "What kind of agency it is." },
            { term: W.columns.country, text: "The country, with the region or province underneath when we know it." },
            { term: W.columns.docks, text: W.docksHelp },
            { term: W.columns.dock, text: `${W.dockHelp} “Run by” names a company that operates the docks without making them.` },
            { term: W.columns.dockStage, text: "How far the dock or DFR programme has got, from accepted facts about the dock only; it only goes up, and only a newer Ended brings it down. With no dock stage, any drone use shows below as the Drone stage." },
            { term: W.columns.tier, text: "Tier 1 when Fit and Intent both reach the cut-off (60), Tier 2 when one of them does, Tier 3 when neither does; computed by code from accepted facts." },
            { term: W.columns.primaryContact, text: "The current contact ranked highest: a Champion, then a Decision maker, then a Drone advocate, then one not checked yet. Not relevant and former contacts are left out." },
            { term: W.columns.latestSource, text: "The date of the newest fact on the account, and how long ago that was. Facts whose sources disagree are marked under Docks." },
          ]}
        />
      </AccountsSelection>
    </>
  );
}

/** CSV for Export (route `/accounts/export`): the selected ids, or the list's own filters. */
export async function accountsCsv(searchParams: SP): Promise<string> {
  const scope = await getScopeCountry();
  const raw: SP = { ...searchParams, pageSize: "100" };
  if (scope) raw.country = scope;
  const params = parseAccountListParams(raw);
  const rows: AccountListRow[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await listAccounts({ ...params, page });
    rows.push(...res.rows);
    if (
      res.page !== page ||
      rows.length >= res.total ||
      res.rows.length < params.pageSize
    )
      break;
  }
  const extras = await accountRowExtras(rows);
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = [
    "Account",
    "Agency type",
    "Country",
    "Dock stage",
    "Drone stage",
    "Evidence",
    "Tier",
    "Score",
    "Freshness",
    "Newest fact",
    "Top contact",
    "Email",
    "Kundli",
    "Next step",
    "Owner",
  ];
  const lines = rows.map((r) => {
    const x = extras.get(r.id);
    return [
      r.name,
      typeWord(r.agencyType),
      r.countryName,
      stageWord(r.dockStage),
      stageWord(r.stage),
      x?.evidence
        ? `${x.evidence.value === "verified" ? "Verified" : x.evidence.value === "likely" ? "Likely" : x.evidence.value === "single_weak_source" ? "Single weak source" : "Sources disagree"}${x.evidence.setByHand ? " (Set by hand)" : ""}`
        : "",
      r.tier ? `Tier ${r.tier}` : W.notScored,
      r.score,
      x?.freshness ? FRESHNESS_WORDS[x.freshness] : "",
      x?.newestFact,
      x?.topContact?.name ?? W.nobodyNamed,
      x?.topContact ? emailWord(x.topContact.emailState) : "",
      x?.kundliVersion ? `Version ${x.kundliVersion}` : "",
      x?.next?.label ?? "",
      r.ownerName ?? "",
    ]
      .map(esc)
      .join(",");
  });
  return [head.join(","), ...lines].join("\n") + "\n";
}

/* ====================================================================
 * /accounts/[id] and its tabs (boards V7_AccOverview … V7_AccHistory)
 * ==================================================================== */

export type AccountTab =
  "overview" | "contacts" | "activity" | "outreach" | "procurement" | "sources" | "history";

function dockShort(kind: string): string {
  switch (kind) {
    case "dji_confirmed":
      return "Verified DJI dock";
    case "dji_unconfirmed":
      return "DJI dock, not Verified yet";
    case "competitor":
      return "Competitor dock";
    case "other_vendor":
      return "Dock, maker not named";
    default:
      return "No dock found";
  }
}

function evidenceNote(c: ClaimView | null): string | undefined {
  if (!c) return undefined;
  const pages = new Map(
    c.proof.filter((p) => p.stance === "supports").map((p) => [p.sourceId, p]),
  );
  const n = pages.size;
  if (n === 0) return undefined;
  const publishers = [
    ...new Set(
      [...pages.values()]
        .map(
          (p) =>
            p.sourcePublisher ??
            (() => {
              try {
                return new URL(p.sourceUrl).hostname.replace(/^www\./, "");
              } catch {
                return null;
              }
            })(),
        )
        .filter(Boolean),
    ),
  ].slice(0, 2);
  return `${n} ${n === 1 ? "source" : "sources"}${publishers.length ? ` (${publishers.join(", ")})` : ""}`;
}

/** The dock fact that carries the evidence, else the stage anchor (rule 9.3). */
function evidenceClaim(
  claims: ClaimView[],
  anchorId: string | null,
): ClaimView | null {
  const rank = {
    verified: 3,
    likely: 2,
    single_weak_source: 1,
    sources_disagree: 0,
  } as const;
  const docks = claims
    .filter((c) => c.claimType === "dock_deployment")
    .sort((a, b) => rank[b.confidence] - rank[a.confidence]);
  return docks[0] ?? claims.find((c) => c.id === anchorId) ?? null;
}

function topContactOf(contacts: ContactRow[]): ContactRow | null {
  const rank: Record<string, number> = {
    champion: 0,
    decision_maker: 1,
    drone_advocate: 2,
  };
  return (
    contacts
      .filter((c) => !c.former && c.status !== "not_relevant")
      .sort(
        (a, b) =>
          (rank[a.status ?? ""] ?? 3) - (rank[b.status ?? ""] ?? 3) ||
          a.name.localeCompare(b.name),
      )[0] ?? null
  );
}

function gapsOf(
  a: AccountCore,
  claims: ClaimView[],
  contacts: ContactRow[],
  vendors: { vendor: string }[],
): string[] {
  const gaps: string[] = [];
  if (vendors.length === 0)
    gaps.push("No dock fact yet: which dock, if any, does this agency use?");
  else if (vendors.every((v) => v.vendor === "Unknown"))
    gaps.push("The dock's maker is not named on any page.");
  const anchor = claims.find((c) => c.id === a.anchorClaimId);
  if (a.heldEnded > 0) gaps.push(W.heldEnded(a.heldEnded));
  if (a.stage && anchor && !anchor.eventDateIso)
    gaps.push("No page states when the current stage started.");
  if (!a.dockStage)
    gaps.push("No stage fact about the dock yet: how far has the agency got with a dock?");
  const people = contacts.filter((c) => !c.former);
  if (
    !people.some(
      (c) => c.status === "champion" || c.status === "decision_maker",
    )
  )
    gaps.push("No champion or decision maker named yet.");
  const top = topContactOf(contacts);
  if (top && top.emailState === "not_found")
    gaps.push(`No work email found for ${top.name}.`);
  if (!claims.some((c) => c.claimType === "tender" || c.claimType === "grant"))
    gaps.push("No budget, grant or tender found yet.");
  return gaps.slice(0, 3);
}

function StageRail({ current }: { current: string | null }) {
  const at = current
    ? RAIL_STAGES.indexOf(current as (typeof RAIL_STAGES)[number])
    : -1;
  return (
    <ol
      aria-label="Dock stage"
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 0,
        listStyle: "none",
        margin: 0,
        padding: 0,
      }}
    >
      {RAIL_STAGES.map((st, i) => (
        <li
          key={st}
          aria-current={i === at ? "step" : undefined}
          style={{
            flex: "1 1 90px",
            padding: "8px 0",
            borderTop: `3px solid ${i <= at ? "var(--ink)" : "var(--hairline)"}`,
            color: i <= at ? "var(--ink)" : "var(--muted)",
            fontWeight: i === at ? 600 : 400,
          }}
        >
          {stageWord(st)}
        </li>
      ))}
    </ol>
  );
}

/** One entry per stage, at its earliest known date, newest stage first: "Deployed since 2024, Pilot seen 2020". */
function stageHistory(claims: ClaimView[]): string {
  const first = new Map<string, ClaimView>();
  for (const c of claims) {
    if (c.claimType !== "stage" || !c.stage || !c.knownDateIso) continue;
    const seen = first.get(c.stage);
    if (!seen || (c.knownDateIso ?? "") < (seen.knownDateIso ?? ""))
      first.set(c.stage, c);
  }
  return [...first.values()]
    .sort((a, b) => (b.knownDateIso ?? "").localeCompare(a.knownDateIso ?? ""))
    .map(
      (c) =>
        `${stageWord(c.stage)} ${c.eventDateIso ? `since ${c.eventDate}` : (c.when ?? `seen ${(c.knownDateIso ?? "").slice(0, 4)}`)}`,
    )
    .join(", ");
}

/** Contact status tag colours (design.md §0): Champion leads, Decision maker accounts, Drone advocate contacts. */
const STATUS_TONE: Partial<Record<string, Tone>> = {
  champion: "leads",
  decision_maker: "accounts",
  drone_advocate: "contacts",
};
const STATUS_RANK: Record<string, number> = {
  champion: 0,
  decision_maker: 1,
  drone_advocate: 2,
};
const hostOf = (url: string): string | null => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};
/** A block of rows inside a card, each with a hairline above (boards V9_Acc*). */
const cardRow = {
  display: "flex",
  flexDirection: "column",
  gap: 2,
  padding: "var(--s3) 0",
  borderTop: "1px solid var(--hairline)",
  minWidth: 0,
} as const;
/** Quick views sit at their own width, not stretched by the column; their own bottom margin is taken back so the column gap stays even. */
const fit = { alignSelf: "flex-start", maxWidth: "100%", marginBottom: "calc(-1 * var(--s4))" } as const;

type RelatedItem = { id: string; name: string; line: string };
function relatedItems(rel: Awaited<ReturnType<typeof getAccountRelations>>): {
  items: RelatedItem[];
  programs: RelationshipView[];
  total: number;
  more: number;
} {
  // Open links only; program members of this account are listed in their own section.
  const links = rel.links.filter((l) => l.until === null && !(l.relType === "program_member" && l.direction === "in"));
  const programs = links.filter((l) => l.relType === "program_member");
  const others = links.filter((l) => l.relType !== "program_member");
  const items = [
    ...(rel.parent ? [{ id: rel.parent.id, name: rel.parent.name, line: "Parent account" }] : []),
    ...others.slice(0, 4).map((l) => ({ id: l.other.id, name: l.other.name, line: linkLine(l) })),
    ...rel.children.slice(0, 4).map((c) => ({ id: c.id, name: c.name, line: "Unit of this account" })),
  ];
  const more = rel.children.length - Math.min(4, rel.children.length);
  const total = others.length + programs.length + rel.children.length + (rel.parent ? 1 : 0);
  return { items, programs, total, more };
}

/** Account record (route tabs, boards V9_AccOverview … V9_AccHistory, owner 18 Nov 2026). Render inside <Suspense>. */
export async function AccountRecordPanel({
  accountId,
  tab,
  searchParams = {},
}: {
  accountId: string;
  tab: AccountTab;
  searchParams?: SP;
}) {
  const core = await getAccountCore(accountId);
  if (core.status === "not_found") notFound();
  if (core.status === "merged")
    redirect(
      `/accounts/${core.winnerId}${tab === "overview" ? "" : `/${tab}`}`,
    );
  const a = core.account;
  const base = `/accounts/${a.id}`;
  const srcLp = listParams(`${base}/sources`, searchParams);
  const srcOffset = tab === "sources" ? srcLp.offset : 0;
  const [claims, docs, contacts, dock, canRun, leadLine, sources] = await Promise.all([
    getAccountClaims(a.id),
    getKundliDocs(a.id),
    listAccountContacts(a.id),
    getDockStanding(a.id),
    canGenerateKundli(),
    getAccountLeadLine(a.id),
    getAccountSources(a.id, srcOffset, tab === "sources" ? srcLp.pageSize : 1),
  ]);
  const latestPage =
    srcOffset === 0 ? (sources.rows[0] ?? null) : ((await getAccountSources(a.id, 0, 1)).rows[0] ?? null);
  const latest = docs[0] ?? null;
  const changed = latest ? await factsChangedSince(a.id, latest.createdAt) : 0;
  const newest = newestDate(claims.map((c) => c.knownDateIso));
  const evClaim = evidenceClaim(claims, a.anchorClaimId);
  const people = contacts.filter((c) => !c.former);
  const hasChampion = people.some((c) => c.status === "champion");
  const hasDm = people.some((c) => c.status === "decision_maker");

  // V9: no list order travels in the record's URL, so there is no "N of M" / Previous / Next; only the way back.
  const header = (
    <>
      <div style={{ marginBottom: "var(--s3)" }}>
        <TextLink href="/accounts">All accounts</TextLink>
      </div>
      <PageHeader
        title={a.name}
        description={typeLine(a.agencyType, a.countryCode) || "Agency"}
        actions={
          <>
            <Suspense fallback={null}>
              <WatchButton accountId={a.id} />
            </Suspense>
            <LinkButton href={`${base}/contacts`}>{W.findChampion}</LinkButton>
            <SectionErrorBoundary label="outreach">
              <Suspense fallback={null}>
                <AccountOutreachHeaderAction accountId={a.id} />
              </Suspense>
            </SectionErrorBoundary>
          </>
        }
      />
    </>
  );
  const statusLine = (
    <StatusLine
      items={[
        [
          stageWord(a.dockStage) ?? (a.stage ? W.droneStageLine(stageWord(a.stage) ?? "") : null),
          a.dockExpansion ? W.expansion(stageWord(a.dockExpansion.stage) ?? "") : null,
          dockShort(dock.kind),
          hasChampion
            ? "champion named"
            : hasDm
              ? "decision maker named, no champion yet"
              : "no champion yet",
        ]
          .filter(Boolean)
          .join(", "),
        a.crmSystems.includes("flytforce") ? "In FlytForce" : null,
        a.block
          ? a.block.strength === "never"
            ? "Blocked (Never)"
            : "Blocked"
          : null,
      ]}
    />
  );
  const kundliLine = (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "var(--s3)",
        paddingTop: "var(--s3)",
        borderTop: "1px solid var(--hairline)",
      }}
    >
      <span style={{ fontWeight: 600 }}>{W.kundli}</span>
      <Small>
        {latest
          ? `${W.kundliLine(latest.version, formatDay(latest.createdAt))}${changed > 0 ? ` ${W.kundliChanged(changed)}` : ""}`
          : W.kundliNotGenerated}
      </Small>
      <span
        style={{
          display: "inline-flex",
          gap: "var(--s2)",
          flexWrap: "wrap",
          marginLeft: "auto",
        }}
      >
        {latest ? (
          <LinkButton href={`${base}/kundli`}>{W.openKundli}</LinkButton>
        ) : null}
        {canRun ? (
          <GenerateKundliButton
            accountId={a.id}
            label={latest ? W.regenerate : W.generateKundli}
          />
        ) : null}
        {latest ? null : (
          <LinkButton href={`${base}/kundli`} variant="text">
            {W.exampleKundli}
          </LinkButton>
        )}
      </span>
    </div>
  );
  const proofLink = (claimId: string | null | undefined) => {
    const c = claimId ? claims.find((x) => x.id === claimId) ?? null : null;
    const text = evidenceNote(c);
    return c && text ? <Link href={`/claims/${c.id}`}>{text}</Link> : null;
  };
  const dockStageProof = proofLink(a.dockStageClaimId);
  const dockExpansionProof = a.dockExpansion ? proofLink(a.dockExpansion.claimId) : null;
  const dockStageNote =
    dockStageProof || a.dockExpansion ? (
      <>
        {dockStageProof}
        {a.dockExpansion ? (
          <>
            {dockStageProof ? <br /> : null}
            {W.expansion(stageWord(a.dockExpansion.stage) ?? "")}
            {dockExpansionProof ? <> · {dockExpansionProof}</> : null}
          </>
        ) : null}
      </>
    ) : undefined;
  // Decision 30 (23 Nov 2026): eight key facts led by the dock, like Dock Radar's Company facts. Evidence and
  // Freshness are no longer fields: an exception shows under Docks; the age shows under Latest source.
  const dockSum = dockSummary(
    claims.filter((c) => c.claimType === "dock_deployment").map((c) => ({ value: c.value, confidence: c.confidence, knownDate: c.knownDateIso })),
    { agencyNames: [a.name] },
  );
  const docksValue = docksText(dockSum);
  const primary = topContactOf(contacts);
  const primaryStatus = primary?.status === "champion" || primary?.status === "decision_maker" ? contactStatusWord(primary.status) : null;
  const latestDay = latestPage ? (latestPage.publishDate ?? latestPage.savedAt) : newest;
  const fields: KeyField[] = [
    {
      label: W.columns.docks,
      value: docksValue === null ? <Muted>{W.notFoundYet}</Muted> : dockSum.atLeast ? <AtLeast title={W.docksHelp}>{docksValue}</AtLeast> : docksValue,
      note:
        [dockSum.sites.length ? W.sitesButton(dockSum.sites.length) : null, dockSum.disputed ? W.sourcesDisagree : null].filter(Boolean).join(". ") || undefined,
      help: W.docksHelp,
    },
    {
      label: W.columns.dock,
      value: dockSum.docks === null ? <Muted>{W.notFoundYet}</Muted> : dockSum.models.length ? dockSum.models.join(", ") : <Muted>{W.makerUnknown}</Muted>,
      note: dockSum.operators.length ? W.runBy(dockSum.operators.join(", ")) : (proofLink(evClaim?.id) ?? undefined),
      help: W.dockHelp,
    },
    {
      label: W.keyFields.dockStage,
      value: stageWord(a.dockStage) ?? W.noDockStage,
      note: dockStageNote ?? (a.stage ? W.droneStageLine(stageWord(a.stage) ?? "") : undefined),
      help: W.dockStageHelp,
    },
    {
      label: W.keyFields.tier,
      value: a.tier ? `Tier ${a.tier}` : W.notScored,
      // The Score card below says who set it, when and why.
      note: a.fitOverride !== null ? SCORE_CARD_WORDS.setByHand : undefined,
    },
    {
      label: W.columns.primaryContact,
      value: primary ? <Link href={`/contacts/${primary.personId}`}>{primary.name}</Link> : <Muted>{W.notFoundYet}</Muted>,
      note: [primaryStatus, primary?.title].filter(Boolean).join(", ") || undefined,
    },
    {
      label: "Lead",
      value: leadLine ? <Tag tone="leads">MQL</Tag> : <Muted>No MQL yet</Muted>,
      note: leadLine ? (
        leadLine.automatic ? (
          <>
            <AiMark /> {AUTO_ACCEPT_WORDS.leads.qualified(formatDay(leadLine.qualifiedAt))}
          </>
        ) : (
          `MQL since ${formatDay(leadLine.qualifiedAt)}`
        )
      ) : undefined,
    },
    { label: W.filters.owner, value: a.ownerName ?? W.noStage },
    {
      label: W.columns.latestSource,
      value: latestDay ? formatDay(latestDay) : <Muted>—</Muted>,
      note: latestDay ? [latestPage ? (hostOf(latestPage.url) ?? latestPage.publisher) : null, formatAgo(latestDay, new Date())].filter(Boolean).join(", ") : undefined,
    },
  ];
  const details = (
    <Card title="Details" icon={<Icon name="accounts" size={16} />}>
      <FieldGrid fields={fields} />
      {kundliLine}
    </Card>
  );
  const tabs = (
    <Tabs
      active={tab === "overview" ? base : `${base}/${tab}`}
      items={[
        { label: W.tabs.overview, href: base },
        { label: W.tabs.contacts, href: `${base}/contacts` },
        { label: W.tabs.activity, href: `${base}/activity` },
        { label: OUTREACH_WORDS.tab.label, href: `${base}/outreach` },
        { label: W.tabs.procurement, href: `${base}/procurement` },
        { label: W.tabs.sources, href: `${base}/sources` },
        { label: W.tabs.history, href: `${base}/history` },
      ]}
    />
  );

  let body: ReactNode;
  if (tab === "overview")
    body = await OverviewTab({
      a,
      claims,
      contacts,
      vendors: dock.vendors ?? [],
    });
  else if (tab === "contacts")
    body = await ContactsTab({
      a,
      claims,
      contacts,
      vendors: dock.vendors ?? [],
      searchParams,
    });
  else if (tab === "activity")
    body = await ActivityTab({ a, claims, searchParams });
  else if (tab === "outreach") body = <AccountOutreachTab accountId={a.id} />;
  else if (tab === "procurement") body = await ProcurementTab({ a, claims });
  else if (tab === "sources") body = await SourcesTab({ a, pages: sources, lp: srcLp });
  else body = await HistoryTab({ a });

  return (
    <>
      {header}
      {statusLine}
      <Stack gap={5}>
        {details}
        <SectionErrorBoundary label="what was added automatically">
          <Suspense fallback={null}>
            <AddedAutomaticallyCard accountId={a.id} accountName={a.name} compact />
          </Suspense>
        </SectionErrorBoundary>
        <SectionErrorBoundary label="event rows pending review">
          <Suspense fallback={null}>
            <AccountPendingEventsCard accountId={a.id} compact />
          </Suspense>
        </SectionErrorBoundary>
        {/* The tabs' own bottom margin is the gap to their content. */}
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          {tabs}
          {body}
        </div>
      </Stack>
    </>
  );
}

type TabProps = {
  a: AccountCore;
  claims: ClaimView[];
  contacts: ContactRow[];
  vendors: { vendor: string }[];
};

/** Rail line for a dated link: program links (S-local-44) say which program and how sure. */
function linkLine(l: RelationshipView): string {
  if (l.relType !== "program_member") return relationshipLabel(l.relType, l.direction);
  const proof = l.proof ? `${l.proof.title ?? "Initiative"}, ${CONFIDENCE_WORDS[l.proof.label].label}` : null;
  return [l.direction === "out" ? PROGRAM_WORDS.memberLine : PROGRAM_WORDS.memberLine.toLowerCase(), proof].filter(Boolean).join(": ");
}

/** Related accounts as a card (was the right rail): parent, links, units, programs, program members. Null when empty. */
async function RelatedCard({ a }: { a: AccountCore }) {
  const [rel, members, user] = await Promise.all([getAccountRelations(a.id), getProgramMembers(a.id), requireUser()]);
  const canChange = user.tokenRole === "approver" || user.tokenRole === "admin";
  const form = canChange ? await getProgramFormOptions(a.id) : null;
  const { items, programs, total, more } = relatedItems(rel);
  if (total === 0 && members.length === 0 && !form) return null;
  return (
    <Card
      title={
        <>
          {W.sections.related} <Small>{total}</Small>
        </>
      }
      icon={<Icon name="accounts" size={16} />}
      action={form ? <AddProgramButton accountId={a.id} facts={form.facts} names={form.names} /> : undefined}
    >
      {items.length || programs.length ? (
        <CardGrid cols={2}>
          {programs.map((l) => (
            <div key={l.id} style={cardRow}>
              <span>
                {PROGRAM_WORDS.programLine("")}
                <Link href={`/accounts/${l.other.id}`}>{l.other.name}</Link>
              </span>
              <Small>
                {l.proof ? (
                  <Link href={`/claims/${l.proof.claimId}`}>{linkLine(l)}</Link>
                ) : (
                  linkLine(l)
                )}
                {l.since ? `, since ${l.since}` : ""}
              </Small>
              {canChange ? <EndProgramButton relationshipId={l.id} accountId={a.id} name={l.other.name} /> : null}
            </div>
          ))}
          {items.map((r) => (
            <div key={`${r.id}-${r.line}`} style={cardRow}>
              <Link href={`/accounts/${r.id}`}>{r.name}</Link>
              <Small>{r.line}</Small>
            </div>
          ))}
          {more > 0 ? (
            <div style={cardRow}>
              <Small>{`${more} more ${more === 1 ? "unit" : "units"}`}</Small>
            </div>
          ) : null}
        </CardGrid>
      ) : (
        <Muted>—</Muted>
      )}
      {members.length ? (
        <>
          <Row justify="between">
            <H3>{PROGRAM_WORDS.members}</H3>
            <Small>{members.length}</Small>
          </Row>
          <Small>{PROGRAM_WORDS.membersHelp}</Small>
          <CardGrid cols={2}>
            {members.map((m) => (
              <div key={m.relationshipId} style={cardRow}>
                <Link href={`/accounts/${m.member.id}`}>{m.member.name}</Link>
                <Small>
                  {[
                    m.stage && m.stage in STAGE_WORDS ? STAGE_WORDS[m.stage as keyof typeof STAGE_WORDS].technical : null,
                    m.docks.length
                      ? m.docks.map((d) => `${d.vendor === "Unknown" ? PROGRAM_WORDS.makerNotNamed : `${d.vendor} dock`}, ${CONFIDENCE_WORDS[d.confidence].label}`).join("; ")
                      : PROGRAM_WORDS.noDock,
                  ]
                    .filter(Boolean)
                    .join(". ")}
                </Small>
                {m.proof ? (
                  <Small>
                    <Link href={`/claims/${m.proof.claimId}`}>{`${m.proof.title ?? "Initiative"}, ${CONFIDENCE_WORDS[m.proof.label].label}`}</Link>
                  </Small>
                ) : null}
              </div>
            ))}
          </CardGrid>
        </>
      ) : null}
    </Card>
  );
}

/* ---------------- activity rows (Activity tab and Overview › Recent activity) ---------------- */

const ACTIVITY_TYPES = {
  dock: ["dock_deployment"],
  money: ["tender", "grant", "tender_notice"],
  stage: ["stage"],
} as const;
type ActivityType = keyof typeof ACTIVITY_TYPES;

/** Plain line for a timeline row that is not an accepted fact (AI suggestions, notices, events, research runs). */
function timelineText(r: {
  kind: string;
  origin: string;
  title: string | null;
  sourceItemId: string | null;
  detail: unknown;
}): { text: string; href: string | null } {
  const label =
    (PRIORITY_WORDS.kind as Record<string, string>)[r.kind] ??
    "Other";
  const href = r.sourceItemId ? `/pages/${r.sourceItemId}` : null;
  if (r.origin === "ai_suggestion") {
    const n =
      r.detail &&
      typeof r.detail === "object" &&
      "count" in r.detail &&
      typeof (r.detail as { count: unknown }).count === "number"
        ? (r.detail as { count: number }).count
        : 0;
    return {
      text: `${PRIORITY_WORDS.suggestionsOnPage(n)}${r.title ? `: ${r.title}` : ""}`,
      href,
    };
  }
  return {
    text: r.title
      ? r.kind === "tender_notice" || r.kind === "waiver_record"
        ? r.title
        : `${label}: ${r.title}`
      : label,
    href,
  };
}

function activityKindWord(kind: string): string {
  if (kind === "stage") return W.activityKind.stage;
  if (kind === "dock_deployment") return W.activityKind.dock;
  if ((ACTIVITY_TYPES.money as readonly string[]).includes(kind))
    return W.activityKind.money;
  return (PRIORITY_WORDS.kind as Record<string, string>)[kind] ?? kind;
}

type ActivityItem = {
  key: string;
  kind: string;
  date: string | null;
  dateText: string;
  text: string;
  href: string | null;
  claim: ClaimView | undefined;
  pending: boolean;
  sourceItemId: string | null;
};

/** Timeline rows (not AI suggestions) with their fact, date words and line. */
function activityItems(
  rows: Awaited<ReturnType<typeof getTimelineRows>>,
  claims: ClaimView[],
): ActivityItem[] {
  const byId = new Map(claims.map((c) => [c.id, c]));
  return rows
    .filter((r) => r.origin !== "ai_suggestion")
    .map((r) => {
      const line = timelineText(r);
      const claim = r.origin === "fact" && r.refId ? byId.get(r.refId) : undefined;
      const date = claim ? claim.knownDateIso : r.occurredAt ? r.occurredAt.slice(0, 10) : null;
      // QA 11 Nov 2026: say whether the date is the page's publish date or only the day we saved it (factWhen).
      const dateText = claim
        ? claim.eventDateIso
          ? (claim.eventDate ?? "Not dated")
          : claim.when
            ? claim.when.charAt(0).toUpperCase() + claim.when.slice(1)
            : "Not dated"
        : date
          ? formatDay(date)
          : "Not dated";
      return {
        key: r.key,
        kind: r.kind,
        date,
        dateText,
        text: claim ? claim.sentence : line.text,
        href: line.href,
        claim,
        pending: r.status === "pending_review",
        sourceItemId: r.sourceItemId,
      };
    });
}

function ActivityBody({ item, withQuote }: { item: ActivityItem; withQuote: boolean }) {
  const { claim } = item;
  const quote = claim?.bestQuote;
  return (
    <Stack gap={1}>
      <Small>{activityKindWord(item.kind)}</Small>
      <span>{item.text}</span>
      {item.pending ? <Small>{W.pendingReview}</Small> : null}
      {claim ? (
        <Small>
          <EvidenceLine
            value={claim.confidence}
            setByHand={claim.isManual}
            note={
              quote
                ? `${TIER_WORDS[quote.sourceTier].label}${quote.sourcePublisher ? ` (${quote.sourcePublisher})` : ""}`
                : undefined
            }
          />
        </Small>
      ) : null}
      {withQuote && quote ? (
        <Disclosure summary={W.quoteAndSource}>
          <QuoteBlock
            quote={quote.quote}
            source={
              <a href={quote.sourceUrl} target="_blank" rel="noreferrer noopener">
                {quote.sourceTitle ?? quote.sourceUrl}
              </a>
            }
          />
          {/* Owner decision 29: the English under the quote (stored, else Chrome translates it). */}
          <QuoteTranslate text={quote.quote} english={quote.translation} />
        </Disclosure>
      ) : withQuote && item.href && !claim ? (
        <Small>
          <Link href={item.href}>{item.sourceItemId ? "Open the page" : "Open"}</Link>
        </Small>
      ) : null}
    </Stack>
  );
}

async function OverviewTab({ a, claims, contacts, vendors }: TabProps) {
  const top = topContactOf(contacts);
  // AI text fields (V7-10): written from accepted facts, cached, never a fact; null → "Not written yet".
  const [brief, user, timeline] = await Promise.all([
    getAccountBriefText(a.id),
    requireUser(),
    getTimelineRows(a.id),
  ]);
  const canWrite = user.tokenRole === "approver" || user.tokenRole === "admin";
  const gaps = gapsOf(a, claims, contacts, vendors);
  const named = contacts
    .filter((c) => !c.former && c.status !== "not_relevant")
    .sort(
      (x, y) =>
        (STATUS_RANK[x.status ?? ""] ?? 3) - (STATUS_RANK[y.status ?? ""] ?? 3) ||
        x.name.localeCompare(y.name),
    );
  const recent = activityItems(timeline, claims)
    .sort((x, y) => (y.date ?? "").localeCompare(x.date ?? ""))
    .slice(0, 5);
  const docks = claims.filter((c) => c.claimType === "dock_deployment");
  const dockHistory = stageHistory(claims.filter((c) => c.aboutDock));
  const dockSum = dockSummary(
    docks.map((c) => ({ value: c.value, confidence: c.confidence, knownDate: c.knownDateIso })),
    { agencyNames: [a.name] },
  );
  return (
    <Stack gap={5}>
      <Card
        title={W.sections.summary}
        icon={<Icon name="accounts" size={16} />}
        action={
          canWrite && claims.length > 0 ? (
            <WriteNowButton step="account_brief" itemKey={a.id} />
          ) : undefined
        }
      >
        <AiText text={brief.summary} />
        {/* Record detail rows (owner, 18 Nov 2026: the 2-column grid looked disorganised). */}
        <div style={{ paddingTop: "var(--s4)", borderTop: "1px solid var(--hairline)" }}>
          <DetailList
            rows={[
              { label: W.sections.whoToContact, value: (
                top ? (
                <Stack gap={1}>
                  <span>
                    <Link
                      href={`/contacts/${top.personId}`}
                      style={{ fontWeight: 600 }}
                    >
                      {top.name}
                    </Link>{" "}
                    {top.status ? (
                      <Tag tone={STATUS_TONE[top.status]}>{contactStatusWord(top.status)}</Tag>
                    ) : null}
                  </span>
                  <Small>
                    {[
                      top.title,
                      top.emailState === "not_found"
                        ? W.noEmailYet
                        : emailWord(top.emailState),
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </Small>
                </Stack>
              ) : (
                <Muted>{W.nobodyNamed}</Muted>
              )
              ) },
              { label: W.sections.whyNow, value: (
                <AiText text={brief.whyNow} />
              ) },
              { label: W.sections.whatToSay, value: (
                <AiText text={brief.whatToSay} />
              ) },
              { label: W.sections.whereToMeet, value: (
                top?.nextEvent ? (
                <span>
                  {top.nextEvent.seriesId ? (
                    <Link href={`/events/${top.nextEvent.seriesId}`}>
                      {top.nextEvent.name}
                    </Link>
                  ) : (
                    top.nextEvent.name
                  )}
                  {top.nextEvent.date ? (
                    <Small>{` ${formatDay(top.nextEvent.date)}`}</Small>
                  ) : null}
                </span>
              ) : (
                <Muted>{W.noEvent}</Muted>
              )
              ) },
              { label: W.sections.openQuestions, value: (
                brief.openQuestions.length ? (
                <Stack gap={1}>
                  {brief.openQuestions.map((q) => (
                    <AiText key={q} text={q} as="div" />
                  ))}
                </Stack>
              ) : (
                <AiText text={null} />
              )
              ) },
            ]}
          />
        </div>
      </Card>
      {/* S-local-109 (owner, 20 Nov 2026): SSP accounts only: revenue, services, drone services, customers, competitors. */}
      <SectionErrorBoundary label="the company profile">
        <Suspense fallback={null}>
          <CompanyProfileCard accountId={a.id} />
        </Suspense>
      </SectionErrorBoundary>
      {/* Remediation plan Phase 1 item 4: why the account is or isn't an MQL, with Qualify / Disqualify. */}
      <SectionErrorBoundary label="lead qualification">
        <Suspense fallback={null}>
          <AccountLeadQualificationCard accountId={a.id} accountName={a.name} tier={a.tier} />
        </Suspense>
      </SectionErrorBoundary>
      {/* Decision 30: the dock first (stage rail + sites, like Dock Radar's Org journey), then contacts. */}
      <Card
        title={W.sections.dockStage}
        icon={<Icon name="accounts" size={16} />}
        action={<TextLink href={`/accounts/${a.id}/activity`}>All facts</TextLink>}
      >
        <StageRail current={a.dockStage} />
        {dockSum.sites.length ? (
          <DataTable
            caption={W.sitesButton(dockSum.sites.length)}
            rows={dockSum.sites}
            rowKey={(st) => st.name}
            columns={[
              { key: "site", header: "Site", cell: (st) => st.name },
              { key: "docks", header: W.columns.docks, align: "right", cell: (st) => (st.atLeast ? <AtLeast title={W.docksHelp}>{`${st.docks}+`}</AtLeast> : st.docks) },
              { key: "dock", header: W.columns.dock, cell: (st) => (st.models.length ? st.models.join(", ") : <Muted>{W.makerUnknown}</Muted>) },
              { key: "date", header: W.columns.latestSource, cell: (st) => (st.newestDate ? formatDay(st.newestDate) : <Muted>—</Muted>) },
            ]}
          />
        ) : (
          docks.map((c) => (
            <div key={c.id} style={cardRow}>
              <Link href={`/claims/${c.id}`}>{c.sentence}</Link>
              <Small>
                <EvidenceLine value={c.confidence} setByHand={c.isManual} note={c.when ?? undefined} />
              </Small>
            </div>
          ))
        )}
        {dockHistory ? (
          <Small>{dockHistory}</Small>
        ) : docks.length ? null : (
          <Muted>{W.noDockStage}</Muted>
        )}
      </Card>
      <DataTable
        caption={W.sections.contacts}
        title={
          <>
            {W.sections.contacts} <Small>{named.length}</Small>
          </>
        }
        icon={<Icon name="contacts" size={16} />}
        action={named.length ? <TextLink href={`/accounts/${a.id}/contacts`}>{`All ${named.length} contacts`}</TextLink> : undefined}
        rows={named.slice(0, 5)}
        rowKey={(c) => c.personId}
        columns={[
          { key: "name", header: "Name", cell: (c) => <Link href={`/contacts/${c.personId}`} style={{ fontWeight: 500 }}>{c.name}</Link> },
          {
            key: "status",
            header: "Status",
            cell: (c) => (c.status ? <Tag tone={STATUS_TONE[c.status]}>{contactStatusWord(c.status)}</Tag> : <Muted>{contactStatusWord(null)}</Muted>),
          },
          { key: "title", header: "Title", cell: (c) => c.title ?? <Muted>—</Muted> },
          { key: "event", header: W.sections.whereToMeet, cell: (c) => (c.nextEvent ? <>{c.nextEvent.name}<CellSub>{formatDay(c.nextEvent.date)}</CellSub></> : <Muted>{W.noEvent}</Muted>) },
        ]}
        empty={<EmptyState title={W.nobodyNamed} />}
        howToRead={[
          { term: "Name", text: "Up to five current contacts at the account; former and Not relevant contacts are left out. The link above opens them all." },
          { term: "Status", text: "Champion first, then Decision maker, Drone advocate and Not checked yet." },
          { term: "Title", text: "The job title as the saved page writes it." },
          { term: W.sections.whereToMeet, text: "The next event edition the contact is known to attend." },
        ]}
      />
      <CardGrid cols={2}>
        <Card
          title={W.sections.gaps}
          icon={<Icon name="accounts" size={16} />}
          action={<TextLink href="/researcher">{W.askAgent}</TextLink>}
        >
          {gaps.length ? (
            <div>
              {gaps.map((g) => (
                <div key={g} style={cardRow}>
                  {g}
                </div>
              ))}
            </div>
          ) : (
            <Muted>—</Muted>
          )}
        </Card>
        <Card
          title="Recent activity"
          icon={<Icon name="accounts" size={16} />}
          action={<TextLink href={`/accounts/${a.id}/activity`}>All activity</TextLink>}
        >
          {recent.length ? (
            <div>
              {recent.map((r) => (
                <div key={r.key} style={cardRow}>
                  <Small>{r.dateText}</Small>
                  <ActivityBody item={r} withQuote={false} />
                </div>
              ))}
            </div>
          ) : (
            <Muted>{W.activityEmpty}</Muted>
          )}
        </Card>
      </CardGrid>
      {/* Remediation plan Phase 5 item 2: Fit, Intent and the reasons next to the tier, Re-check score, Set by hand. */}
      <SectionErrorBoundary label="the score">
        <Suspense fallback={null}>
          <AccountScoreCard accountId={a.id} canWrite={canWrite} />
        </Suspense>
      </SectionErrorBoundary>
      <RelatedCard a={a} />
    </Stack>
  );
}

async function ContactsTab({
  a,
  contacts,
  searchParams,
}: TabProps & { searchParams: SP }) {
  const lp = listParams(`/accounts/${a.id}/contacts`, searchParams);
  const raw = lp.get("status");
  const status: ContactStatus | "none" | "" = raw === "none" ? "none" : isContactStatus(raw) ? raw : "";
  const places = await getCountryPlaces(a.countryCode);
  const people = contacts.filter((c) => !c.former);
  const toFind: string[] = [];
  if (!people.some((c) => c.status === "champion"))
    toFind.push(
      "A champion: someone who spoke for drones in public and can influence buying.",
    );
  if (!people.some((c) => c.status === "decision_maker"))
    toFind.push("A decision maker: someone who can influence drone and dock purchases.");
  const noEmail = people.filter(
    (c) =>
      c.emailState === "not_found" &&
      (c.status === "champion" || c.status === "decision_maker"),
  );
  for (const c of noEmail.slice(0, 2))
    toFind.push(`A work email for ${c.name}.`);
  const count = (s: ContactStatus | "none") =>
    contacts.filter((c) => (s === "none" ? !c.status : c.status === s)).length;
  const qv = (label: string, value: ContactStatus | "none" | null) => ({
    label,
    href: lp.href({ status: value }),
    count: value ? count(value) : contacts.length,
    active: (value ?? "") === status,
  });
  return (
    <Stack gap={5}>
      <AccountOrgChart
        accountName={a.name}
        contacts={people.map((c) => ({ personId: c.personId, name: c.name, title: c.title, status: c.status }))}
        places={a.region ? [...places, a.region] : places}
      />
      <div style={fit}>
        <QuickViews
          items={[
            qv(W.activityFilters.all, null),
            qv(contactStatusWord("champion"), "champion"),
            qv(contactStatusWord("decision_maker"), "decision_maker"),
            qv(contactStatusWord("drone_advocate"), "drone_advocate"),
            qv(contactStatusWord(null), "none"),
          ]}
        />
      </div>
      <AccountContactsPanel
        accountId={a.id}
        status={status}
        title={
          <>
            {W.sections.contacts} <Small>{contacts.length}</Small>
          </>
        }
        icon={<Icon name="contacts" size={16} />}
        action={<LinkButton href="/add-page">{CONTACT_WORDS.addContact}</LinkButton>}
      />
      <Card
        title={W.sections.stillToFind}
        icon={<Icon name="contacts" size={16} />}
        action={<TextLink href="/researcher">{W.askAgent}</TextLink>}
      >
        {toFind.length ? (
          <div>
            {toFind.map((t) => (
              <div key={t} style={cardRow}>
                {t}
              </div>
            ))}
          </div>
        ) : (
          <Muted>—</Muted>
        )}
      </Card>
    </Stack>
  );
}

async function ActivityTab({
  a,
  claims,
  searchParams,
}: {
  a: AccountCore;
  claims: ClaimView[];
  searchParams: SP;
}) {
  const lp = listParams(`/accounts/${a.id}/activity`, searchParams);
  const typeParam = lp.get("type");
  const type: ActivityType | null =
    typeParam in ACTIVITY_TYPES ? (typeParam as ActivityType) : null;
  const rows = await getTimelineRows(a.id);
  // AI suggestions are not facts: one line links to their review instead of a row each.
  const pendingRows = rows.filter((r) => r.origin === "ai_suggestion");
  const pendingCount = pendingRows.reduce(
    (n, r) =>
      n +
      (r.detail &&
      typeof r.detail === "object" &&
      typeof (r.detail as { count?: unknown }).count === "number"
        ? (r.detail as { count: number }).count
        : 1),
    0,
  );
  const items = activityItems(rows, claims);
  const shown = type
    ? items.filter((r) =>
        (ACTIVITY_TYPES[type] as readonly string[]).includes(r.kind),
      )
    : items;
  const facts = rows.filter((r) => r.origin === "fact").length;
  const entries: TimelineEntry[] = shown.map((r) => ({
    key: r.key,
    date: r.date,
    dateLabel: r.dateText,
    body: <ActivityBody item={r} withQuote />,
  }));
  const country = a.countryCode ? countryName(a.countryCode) : null;
  return (
    <Stack gap={5}>
      <div style={fit}>
        <QuickViews
          items={[
            { label: W.activityFilters.all, href: lp.href({ type: null }), active: !type },
            { label: W.activityFilters.dock, href: lp.href({ type: "dock" }), active: type === "dock" },
            { label: W.activityFilters.money, href: lp.href({ type: "money" }), active: type === "money" },
            { label: W.activityFilters.stage, href: lp.href({ type: "stage" }), active: type === "stage" },
          ]}
        />
      </div>
      <Card
        flush
        title={
          <>
            {W.sections.activity} <Small>{W.activityCount(facts)}</Small>
          </>
        }
        icon={<Icon name="accounts" size={16} />}
        action={
          pendingCount > 0 ? (
            <span>
              <Link href={`/accounts/${a.id}/review`}>
                {PRIORITY_WORDS.suggestionsOnPage(pendingCount).replace(" on this source", "")}
              </Link>
              <Small>{` ${W.pendingReview}`}</Small>
            </span>
          ) : undefined
        }
      >
        {entries.length ? (
          <Timeline layout="rows" entries={entries} />
        ) : (
          <div style={{ padding: "0 var(--s5) var(--s4)" }}>
            <EmptyState title={W.activityEmpty} />
          </div>
        )}
        <div style={{ padding: "var(--s3) var(--s5)", borderTop: "1px solid var(--hairline)" }}>
          <Small>
            {a.countryCode && country ? (
              <>
                <Link href={`/countries/${a.countryCode}`}>{`${country} activity`}</Link>
                {` (every ${country} account) · `}
              </>
            ) : null}
            <Link href="/signals">Signals</Link>
            {" (all of Europe)"}
          </Small>
        </div>
      </Card>
    </Stack>
  );
}

/** QA 11 Nov 2026: what the tender Status and Bid/No-Bid words mean, from TENDER_WORDS and BID_WORDS. */
function procurementHowToRead() {
  // Only the lanes this table shows (open and planned notices); awarded ones are under Purchase history.
  const lanes = (["early", "open", "closing_soon", "closed"] as const)
    .map((k) => TENDER_WORDS.lanes[k])
    .map((l) => `${l.label}: ${l.hint.charAt(0).toLowerCase()}${l.hint.slice(1)}.`)
    .join(" ");
  return [
    { term: "Notice", text: "A planned or open tender notice for this account from an official register, with the register and the day it was published; opens the notice." },
    { term: TENDER_WORDS.status, text: lanes },
    {
      term: BID_WORDS.bidNoBid,
      text: `Our decision on the notice: ${BID_WORDS.stages.undecided} (not decided yet), ${BID_WORDS.stages.no_bid}, or ${BID_WORDS.stages.bid}, then ${BID_WORDS.stages.preparing}, ${BID_WORDS.stages.submitted}, ${BID_WORDS.stages.won} or ${BID_WORDS.stages.lost}.`,
    },
  ];
}

async function ProcurementTab({
  a,
  claims,
}: {
  a: AccountCore;
  claims: ClaimView[];
}) {
  const tenders = await getAccountTenders(a.id);
  const awarded = tenders.filter((t) => t.lane === "awarded");
  const open = tenders.filter((t) =>
    ["early", "open", "closing_soon", "closed"].includes(t.lane),
  );
  const money = claims.filter(
    (c) => c.claimType === "tender" || c.claimType === "grant",
  );
  const missing: string[] = [];
  if (awarded.length === 0 && money.length === 0)
    missing.push(`Past purchases: ${W.notFoundYet.toLowerCase()}.`);
  if (open.length === 0)
    missing.push(`Open or planned tenders: ${W.notFoundYet.toLowerCase()}.`);
  if (!claims.some((c) => c.claimType === "grant"))
    missing.push(`Budget or grant for docks: ${W.notFoundYet.toLowerCase()}.`);
  const tenderCols: Column<(typeof tenders)[number]>[] = [
    {
      key: "title",
      header: "Notice",
      cell: (t) => (
        <Stack gap={1}>
          <a href={t.url} target="_blank" rel="noreferrer noopener">
            {t.title}
          </a>
          <Small>
            {[t.register, t.publishedOn ? `published ${t.publishedOn}` : null]
              .filter(Boolean)
              .join(", ")}
          </Small>
        </Stack>
      ),
    },
    {
      key: "status",
      header: TENDER_WORDS.status,
      cell: (t) => TENDER_WORDS.lanes[t.lane].label,
    },
    {
      key: "bid",
      header: BID_WORDS.bidNoBid,
      cell: (t) => (
        <Link href="/tenders">
          {t.bidStage
            ? ((BID_WORDS.stages as Record<string, string>)[t.bidStage] ??
              t.bidStage)
            : BID_WORDS.stages.undecided}
        </Link>
      ),
    },
  ];
  return (
    <Stack gap={5}>
      <CardGrid cols={2}>
        <Card title={W.sections.purchaseHistory} icon={<Icon name="accounts" size={16} />}>
          {awarded.length || money.length ? (
            <div>
              {awarded.map((t) => (
                <div key={t.id} style={cardRow}>
                  <span>
                    {t.awardedOn ? `${t.awardedOn}: ` : ""}
                    {t.title}
                    {t.supplierNames.length
                      ? `, from ${t.supplierNames.join(", ")}`
                      : ""}
                  </span>
                  <Small>
                    <a href={t.url} target="_blank" rel="noreferrer noopener">
                      {W.foundInRecords}
                    </a>
                  </Small>
                </div>
              ))}
              {money.map((c) => (
                <div key={c.id} style={cardRow}>
                  <Link href={`/claims/${c.id}`}>{c.sentence}</Link>
                  <Small>
                    <EvidenceLine
                      value={c.confidence}
                      setByHand={c.isManual}
                      note={c.when ?? undefined}
                    />
                  </Small>
                </div>
              ))}
            </div>
          ) : (
            <Muted>{W.noPurchases}</Muted>
          )}
        </Card>
        <DataTable
          caption={W.sections.openTenders}
          title={W.sections.openTenders}
          icon={<Icon name="accounts" size={16} />}
          rows={open}
          rowKey={(t) => t.id}
          columns={tenderCols}
          empty={<EmptyState title={W.noOpenTenders} />}
          howToRead={procurementHowToRead()}
        />
      </CardGrid>
      {a.countryCode ? <CountryProcurementPanel countryCode={a.countryCode} asCard /> : null}
      <Card
        title={W.sections.missingData}
        icon={<Icon name="accounts" size={16} />}
        action={<TextLink href="/researcher">{W.askAgent}</TextLink>}
      >
        {missing.length ? (
          <div>
            {missing.map((m) => (
              <div key={m} style={cardRow}>
                {m}
              </div>
            ))}
          </div>
        ) : (
          <Muted>—</Muted>
        )}
      </Card>
    </Stack>
  );
}

/** Source type: how the page came in (note, pasted text, file, CRM), else its source tier. */
function kindLabel(k: string): string {
  if (k === "team_note") return "Team note";
  if (k === "pasted_text") return "Pasted text";
  if (k === "file") return "File";
  if (k === "crm") return "CRM";
  if (k === "crm_call") return "Call";
  if (k === "crm_note") return "Note";
  if (k === "image") return "Image";
  if (k === "video") return "Video";
  return (TIER_WORDS as Record<string, { label: string }>)[k]?.label ?? k;
}

function pageKind(r: SavedPageRow): string {
  // S-local-82: a FlytForce call or note shows its CRM activity type ("Call transcript", "Meeting notes", "Call", "Note").
  if ((r.captureKind === "crm_call" || r.captureKind === "crm_note") && r.capturedFrom) return r.capturedFrom.replace(/^FlytForce · /, "");
  return kindLabel(r.captureKind === "web" || !r.captureKind ? r.tier : r.captureKind);
}

async function SourcesTab({
  a,
  pages,
  lp,
}: {
  a: AccountCore;
  pages: Awaited<ReturnType<typeof getAccountSources>>;
  lp: ReturnType<typeof listParams>;
}) {
  const feeds = await getResearchFeeds(a.id, a.countryCode);
  const country = a.countryCode ? countryName(a.countryCode) : null;
  const cols: Column<SavedPageRow>[] = [
    {
      key: "page",
      header: W.sourceColumns.page,
      cell: (r) => (
        <Link href={`/pages/${r.id}`} style={{ overflowWrap: "anywhere" }}>
          {r.title ?? r.url}
        </Link>
      ),
    },
    {
      key: "pub",
      header: W.sourceColumns.publisher,
      cell: (r) => (r.publisher ? <span style={{ overflowWrap: "anywhere" }}>{r.publisher}</span> : <Muted>—</Muted>),
    },
    { key: "kind", header: W.sourceColumns.kind, cell: (r) => pageKind(r) },
    {
      key: "published",
      header: W.sourceColumns.published,
      help: W.publishedHelp,
      cell: (r) =>
        r.publishDate ? (
          <span style={{ whiteSpace: "nowrap" }}>{formatDay(r.publishDate)}</span>
        ) : (
          <Muted>{W.noPublishDate}</Muted>
        ),
    },
    {
      key: "saved",
      header: W.sourceColumns.saved,
      cell: (r) => (
        <span style={{ whiteSpace: "nowrap" }}>{formatDay(r.savedAt)}</span>
      ),
    },
    {
      key: "facts",
      header: W.sourceColumns.facts,
      help: W.factsHelp,
      align: "right",
      cell: (r) =>
        r.facts > 0 ? (
          <Link href={`/accounts/${a.id}/activity`}>{W.facts(r.facts)}</Link>
        ) : (
          <Muted>0</Muted>
        ),
    },
  ];
  const kinds = Object.entries(pages.byKind).sort((x, y) => y[1] - x[1]);
  return (
    <Stack gap={5}>
      <CardGrid cols={2}>
        <Card title={W.sections.byKind} icon={<Icon name="accounts" size={16} />}>
          {kinds.length ? (
            <>
              <BarList
                label={W.sections.byKind}
                rows={kinds.map(([k, n]) => ({ key: k, label: kindLabel(k), value: n }))}
              />
              <Small>{W.fromAll(pages.total)}</Small>
            </>
          ) : (
            <Muted>—</Muted>
          )}
        </Card>
        <Card title={W.sections.researchedWith} icon={<Icon name="settings" size={16} />}>
          <p style={{ margin: 0 }}>
            {[
              country ? `All ${country} sources (${feeds.country})` : null,
              feeds.own ? `this account's own news watch` : null,
              feeds.europe ? `every Europe source (${feeds.europe})` : null,
            ]
              .filter(Boolean)
              .join(", ")
              .replace(/^./, (c) => c.toUpperCase())}
            .
          </p>
          <div>
            <TextLink href="/settings/data-sources">{W.openResearchSources}</TextLink>
          </div>
        </Card>
      </CardGrid>
      <DataTable
        caption={W.sections.savedPages}
        title={
          <>
            {W.sections.savedPages} <Small>{pages.total}</Small>
          </>
        }
        icon={<Icon name="accounts" size={16} />}
        rows={pages.rows}
        rowKey={(r) => r.id}
        columns={cols}
        empty={<EmptyState title={W.noSources} />}
        foot={
          <Pager
            page={lp.page}
            pageSize={lp.pageSize}
            total={pages.total}
            hrefFor={(p) => lp.href({ page: p })}
            sortNote={W.sourcesSortNote}
          />
        }
        howToRead={[
          { term: W.sourceColumns.page, text: "A saved page that proves a fact on this account or names it, kept exactly as it was read. Open one to see its quotes and which facts came from it." },
          { term: W.sourceColumns.publisher, text: "Who published the page, when it is known." },
          { term: W.sourceColumns.kind, text: "How the page came in (Team note, Pasted text, File, CRM); for a web page, its source type: Agency's own source, Trusted press or Weak source." },
          { term: W.sourceColumns.published, text: "The date the page itself states it was published; Not stated when it gives none. Newest published first; pages with no publish date by the day saved." },
          { term: W.sourceColumns.saved, text: "The day we stored our copy." },
          { term: W.sourceColumns.facts, text: "How many accepted facts on this account cite the page; click it to see them. Only accepted facts appear on the account." },
        ]}
      />
    </Stack>
  );
}

const TABLE_WORD: Record<string, string> = {
  account: "Account",
  claim: "Fact",
  champion: "Contact",
  account_dfr_profile: "Profile",
  employment: "Job",
  lead: "Lead",
};

/** Fields a person sets that automation then leaves alone (precedence ladder): shown as "Set by hand by X on date". */
const HAND_SET_FIELDS = new Set([
  "confidence_override",
  "contact_status",
  "owner_user_id",
  "set_scuba_part",
  "set_parent",
  "correct_fields",
  "set_way_in",
  "fit_override",
]);

function whatChanged(h: HistoryRow): string {
  const table = TABLE_WORD[h.table] ?? historyFieldWord(h.table);
  return h.field ? `${table}: ${historyFieldWord(h.field)}` : table;
}

const CHANGE_FIELD: Record<AccountChangeRow["field"], string> = {
  tier: "Tier",
  stage: "Dock stage",
  dock_evidence: "DJI dock evidence",
  priority: "Priority",
};

/** Changes to computed values found by the nightly check (S-local-35); readable by every role. */
function ComputedChanges({ rows }: { rows: AccountChangeRow[] }) {
  return (
    <DataTable
      caption="Field history"
      title={
        <>
          Field history <Small>Values the app computes from accepted facts, as checked each night.</Small>
        </>
      }
      icon={<Icon name="accounts" size={16} />}
      rows={rows}
      rowKey={(r) => r.id}
      columns={[
        {
          key: "when",
          header: W.historyColumns.when,
          cell: (r) => (
            <span style={{ whiteSpace: "nowrap" }}>{formatDay(r.at)}</span>
          ),
        },
        {
          key: "what",
          header: W.historyColumns.what,
          cell: (r) => CHANGE_FIELD[r.field] ?? r.field,
        },
        {
          key: "from",
          header: W.historyColumns.from,
          cell: (r) => r.fromValue ?? <Muted>None</Muted>,
        },
        {
          key: "to",
          header: W.historyColumns.to,
          cell: (r) => r.toValue ?? <Muted>None</Muted>,
        },
      ]}
      empty={<EmptyState title="No field history yet." />}
      howToRead={[
        { term: W.historyColumns.when, text: "The day the change was found, newest first." },
        { term: W.historyColumns.what, text: "Which computed value changed: Tier, Dock stage, DJI dock evidence or Priority." },
        { term: W.historyColumns.from, text: "The value before the change; None when there was none." },
        { term: W.historyColumns.to, text: "The value after the change; None when it was cleared." },
      ]}
    />
  );
}

async function HistoryTab({ a }: { a: AccountCore }) {
  const [history, changes] = await Promise.all([
    getAccountHistory(a.id),
    listAccountChanges(a.id),
  ]);
  const cols: Column<HistoryRow>[] = [
    {
      key: "when",
      header: W.historyColumns.when,
      cell: (h) => (
        <span style={{ whiteSpace: "nowrap" }}>{formatDay(h.at)}</span>
      ),
    },
    {
      key: "what",
      header: W.historyColumns.what,
      cell: (h) => (
        <Stack gap={1}>
          <span>{whatChanged(h)}</span>
          {h.source === "ui" && h.by && HAND_SET_FIELDS.has(h.field ?? "") ? (
            <Small>{`Set by hand by ${h.by} on ${formatDay(h.at)}`}</Small>
          ) : null}
          {h.reason ? <Small>{h.reason}</Small> : null}
        </Stack>
      ),
    },
    {
      key: "from",
      header: W.historyColumns.from,
      cell: (h) => <span style={{ overflowWrap: "anywhere" }}>{h.from}</span>,
    },
    {
      key: "to",
      header: W.historyColumns.to,
      cell: (h) => <span style={{ overflowWrap: "anywhere" }}>{h.to}</span>,
    },
    {
      key: "source",
      header: W.historyColumns.source,
      cell: (h) =>
        h.sourceItemId ? (
          <Link href={`/pages/${h.sourceItemId}`}>Saved page</Link>
        ) : h.source === "ui" ? (
          "By hand"
        ) : h.source === "job" ? (
          "Job"
        ) : h.source === "ai_agent" ? (
          "AI"
        ) : (
          "Integration" // HubSpot property source (webhook)
        ),
    },
    {
      key: "by",
      header: W.historyColumns.by,
      cell: (h) => h.by ?? <Muted>Automation</Muted>, // Salesforce "Automated Process"
    },
  ];
  return (
    <Stack gap={5}>
      <ComputedChanges rows={changes} />
      {history.canRead ? (
        <DataTable
          caption={W.sections.history}
          title={W.sections.history}
          icon={<Icon name="accounts" size={16} />}
          rows={history.rows}
          rowKey={(h) => h.id}
          columns={cols}
          empty={
            <EmptyState title={W.historyEmptyTitle}>
              {W.historyEmpty}
            </EmptyState>
          }
          foot={
            history.rows.length ? (
              <span>{`${history.rows.length} changes, newest first`}</span>
            ) : undefined
          }
          howToRead={[
            { term: W.historyColumns.when, text: "The day of the change, newest first. History covers the account, its facts and its contacts." },
            { term: W.historyColumns.what, text: "The record and the field that changed. A value a person set shows Set by hand, which automation then leaves alone; a reason shows when one was given." },
            { term: W.historyColumns.from, text: "The value before the change." },
            { term: W.historyColumns.to, text: "The value after the change." },
            { term: W.historyColumns.source, text: "Saved page when the change came from a page (it links to it), else By hand, Job, AI or Integration." },
            { term: W.historyColumns.by, text: "The person who made the change; Automation when no person did." },
          ]}
        />
      ) : (
        <Card title={W.sections.history}>
          <EmptyState
            title={W.historyEmptyTitle}
          >{`${W.historyEmpty} ${W.historyMembers}`}</EmptyState>
        </Card>
      )}
    </Stack>
  );
}

/* ====================================================================
 * /accounts/[id]/kundli (board V7_KundliView)
 * ==================================================================== */

/** The Kundli document: the newest `kundli_doc` as its sections with a contents list; with none, an example from accepted facts. */
export async function KundliDocumentPanel({
  accountId,
}: {
  accountId: string;
}) {
  const core = await getAccountCore(accountId);
  if (core.status === "not_found") notFound();
  if (core.status === "merged") redirect(`/accounts/${core.winnerId}/kundli`);
  const a = core.account;
  const [docs, claims, contacts, canRun] = await Promise.all([
    getKundliDocs(a.id),
    getAccountClaims(a.id),
    listAccountContacts(a.id),
    canGenerateKundli(),
  ]);
  const doc = docs[0] ?? null;
  const names = W.kundliSections;

  let sections: Array<{ id: string; title: string; body: ReactNode }>;
  let pending = false;
  if (doc) {
    const split = splitKundli(doc.markdown);
    sections = split.sections.map((s, i) => ({
      id: `section-${i + 1}`,
      title: split.numbered && names[i] ? names[i] : s.title,
      body: <KundliMarkdown markdown={s.body} idPrefix={`s${i}`} />,
    }));
    if (sections.length === 0)
      sections = [
        {
          id: "section-1",
          title: names[0],
          body: <KundliMarkdown markdown={doc.markdown} />,
        },
      ];
  } else {
    pending = true;
    const stageFacts = claims
      .filter((c) => c.knownDateIso)
      .sort((x, y) =>
        (x.knownDateIso ?? "").localeCompare(y.knownDateIso ?? ""),
      );
    const people = contacts.filter(
      (c) => !c.former && c.status !== "not_relevant",
    );
    sections = [
      { id: "section-1", title: names[0], body: <AiText text={null} /> },
      {
        id: "section-2",
        title: names[1],
        body: stageFacts.length ? (
          <PlainList>
            {stageFacts.map((c) => (
              <li key={c.id}>
                <Link href={`/claims/${c.id}`}>{c.sentence}</Link>{" "}
                <Small>{c.when ?? ""}</Small>
              </li>
            ))}
          </PlainList>
        ) : (
          <Muted>—</Muted>
        ),
      },
      {
        id: "section-7",
        title: names[6],
        body: people.length ? (
          <PlainList>
            {people.map((c) => (
              <li key={c.personId}>
                <Link href={`/contacts/${c.personId}`}>{c.name}</Link>
                {[
                  c.title,
                  c.status ? contactStatusWord(c.status) : null,
                  c.emailState === "not_found"
                    ? "No email found"
                    : emailWord(c.emailState),
                ]
                  .filter(Boolean)
                  .map((p) => `, ${p}`)
                  .join("")}
              </li>
            ))}
          </PlainList>
        ) : (
          <Muted>{W.nobodyNamed}</Muted>
        ),
      },
    ];
  }

  return (
    <>
      <PageHeader
        eyebrow={<Link href={`/accounts/${a.id}`}>{a.name}</Link>}
        title={W.kundliTitle(a.name)}
        description={
          doc ? (
            <>
              <AiMark />{" "}
              {`${W.kundliLine(doc.version, formatDay(doc.createdAt))} ${W.kundliNotFact}`}
            </>
          ) : (
            W.kundliExample(claims.length)
          )
        }
        actions={
          canRun ? (
            <GenerateKundliButton
              accountId={a.id}
              label={doc ? W.regenerate : W.generateKundli}
              variant="primary"
            />
          ) : undefined
        }
      />
      <div className={kundliStyles.layout}>
        <nav aria-label={W.contents} className={kundliStyles.contents}>
          <h2 className={kundliStyles.contentsTitle}>{W.contents}</h2>
          <ol className={kundliStyles.contentsList}>
            {(pending
              ? names.map((n, i) => ({ id: `section-${i + 1}`, title: n }))
              : sections
            ).map((s) => {
              const written = sections.some((x) => x.id === s.id);
              return (
                <li key={s.id} className={kundliStyles.contentsItem}>
                  {written ? (
                    <a href={`#${s.id}`} className={kundliStyles.contentsLink}>
                      {s.title}
                    </a>
                  ) : (
                    <span className={kundliStyles.contentsPending}>{s.title}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        <div className={kundliStyles.document}>
          {sections.map((s) => (
            <section key={s.id} className={kundliStyles.section} aria-labelledby={s.id}>
              <h2 id={s.id} className={kundliStyles.sectionTitle}>
                {s.title}
              </h2>
              {s.body}
            </section>
          ))}
          {pending ? (
            <div className={kundliStyles.otherSections}>
              <Muted>{W.otherSections}</Muted>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
