import "server-only";
import { parseSegment } from "@/shared/segment";
import { notFound } from "next/navigation";
import { AGENCY_TYPE_LABELS, type AgencyType } from "@/modules/accounts";
import {
  AiText,
  Banner,
  Breadcrumb,
  Card,
  CellSub,
  DataTable,
  Disclosure,
  EvidenceLine,
  H3,
  KeyFields,
  LinkButton,
  Muted,
  Num,
  PageHeader,
  PriorityPill,
  Pager,
  PlainList,
  QuickViews,
  SegmentTabs,
  Row,
  Section,
  Small,
  StatusLine,
  Stack,
  Tabs,
  TextLink,
  TileMap,
  EUROPE_TILES,
  formatDay,
  listParams,
  parseSort,
  sortRows,
  tableSort,
  type Column,
  type Tile,
} from "@/shared/kit";
import { getScopeCountry } from "@/shared/shell/scope";
import { Icon } from "@/shared/shell/icons";
import { COUNTRY_PRIORITY_WORDS as PW } from "@/shared/ui/words";
import { getCountrySummaryText, WriteNowButton } from "@/modules/extraction/server";
import { createClient } from "@/shared/supabase/server";
import { NO_RULE_FOUND, PRIORITY_WORDS, RULE_LEVEL_WORDS, SECTION_WORDS, type CountryFactSection } from "../rules/vocab";
import { NotFoundYet, FactRows, SourceLine, checkedLine, researchHref } from "../ui/fact-rows";
import { AddFactButton, AddFrameworkButton, BuildReportButton, DecideButtons, SetPriorityButton } from "../ui/forms";
import m from "../ui/markets.module.css";
import {
  getAgencyTypeCounts,
  getCountryFactPages,
  getCountryFacts,
  getCountryMarket,
  getCountryResellers,
  getCountryRow,
  getCountrySources,
  getDockAccounts,
  getFrameworks,
  getMarketReports,
  getMarketsViewer,
  getOpenDockTenders,
  type CountryFactRow,
  type CountryMarketRow,
  type DockAccountRow,
  type FrameworkRow,
} from "./queries";

type SearchParams = Record<string, string | string[] | undefined>;

const MARKET_TABS = [
  { label: "Countries", href: "/markets" },
  { label: "Reports", href: "/markets/reports" },
];

/** Markets lists the European countries on the tile map (the country table may hold others, e.g. US). */
const inEurope = (rows: CountryMarketRow[]) => rows.filter((r) => r.code in EUROPE_TILES);

const priorityWord = (p: CountryMarketRow["priority"]) => PRIORITY_WORDS[p];
const PRIORITY_RANK: Record<CountryMarketRow["bucket"], number> = { high: 0, medium: 1, low: 2, no_dock: 3 };
const tone = (r: CountryMarketRow): Tile["tone"] => (r.bucket === "no_dock" ? "none" : r.priority);

const chineseRuleWord = (r: CountryMarketRow) => (r.chineseRuleLevel ? (r.chineseRuleLabel ?? RULE_LEVEL_WORDS[r.chineseRuleLevel].label) : NO_RULE_FOUND);

const setByHandNote = (r: CountryMarketRow) =>
  r.override ? `Set by hand${r.override.by ? ` by ${r.override.by}` : ""} on ${formatDay(r.override.at)}; ${PW.calculatedNote(priorityWord(r.computed))}` : null;

/* =====================================================================
 * /markets › Countries
 * ===================================================================== */

const VIEWS = ["high", "medium", "low", "no_dock"] as const;
type View = (typeof VIEWS)[number] | "all" | "";

export async function MarketsCountriesPanel({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const lp = listParams("/markets", sp);
  const segment = parseSegment(lp.get("seg"));
  const [market, scope] = await Promise.all([getCountryMarket(segment), getScopeCountry()]);
  const all = inEurope(market);
  const scoped = scope ? all.filter((r) => r.code === scope) : all;
  const view = lp.get("view") as View;
  const count = (b: (typeof VIEWS)[number]) => scoped.filter((r) => r.bucket === b).length;
  const withDock = scoped.filter((r) => r.bucket !== "no_dock");
  const filtered = view === "all" ? scoped : (VIEWS as readonly string[]).includes(view) ? scoped.filter((r) => r.bucket === view) : withDock;
  // Decision 30: one table pattern; sorted by Accounts with a dock unless a header was clicked (ties keep Priority order).
  const sortValue: Record<string, (r: CountryMarketRow) => string | number> = {
    country: (r) => r.name,
    priority: (r) => PRIORITY_RANK[r.bucket],
    accounts: (r) => r.accounts,
    dock: (r) => r.accountsWithDock,
    dji: (r) => r.djiVerified,
    maker: (r) => r.makerNotNamed,
    comp: (r) => r.competitor,
    tenders: (r) => r.openDockTenders,
    china: (r) => (r.chineseRuleLevel ? chineseRuleWord(r) : ""),
  };
  const sortState = parseSort(lp, Object.keys(sortValue), { key: "dock", dir: "desc" });
  const sortBy = sortValue[sortState.key] ?? sortValue.dock;
  const rows = sortBy ? sortRows(filtered, sortBy, sortState.dir) : filtered;
  const shown = rows.slice(lp.offset, lp.offset + lp.pageSize);
  const exportHref = `/markets/export${view ? `?view=${view}` : ""}`;

  // Owner, 18 Nov 2026: plain numbers (no bars), Priority as one clear mark. Decision 30: the Country column is
  // frozen with the region under it; the Why text lives on the country's record (its status line), not in the table.
  // Override priority lives on the country page (one button there), not on every row.
  const count0 = (n: number) => (n > 0 ? <Num>{n}</Num> : <Muted>0</Muted>);
  const columns: Column<CountryMarketRow>[] = [
    {
      key: "country",
      header: "Country",
      frozen: true,
      sortFirst: "asc",
      cell: (r) => (
        <>
          <TextLink href={`/countries/${r.code}`}>{r.name}</TextLink>
          {r.region ? <CellSub>{r.region}</CellSub> : null}
        </>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      help: PW.calculatedHelp,
      sortFirst: "asc",
      cell: (r) => (
        <Stack gap={1}>
          <span style={{ whiteSpace: "nowrap" }}>{r.priority === "high" ? <PriorityPill label={priorityWord(r.priority)} /> : priorityWord(r.priority)}</span>
          {r.override ? <CellSub>{setByHandNote(r)}</CellSub> : null}
        </Stack>
      ),
    },
    { key: "accounts", header: "Accounts", align: "right", sortFirst: "desc", cell: (r) => count0(r.accounts) },
    { key: "dock", header: "Accounts with a dock", align: "right", sortFirst: "desc", help: "Agencies with any dock on a saved page, each counted once.", cell: (r) => count0(r.accountsWithDock) },
    { key: "dji", header: "Verified DJI", align: "right", sortFirst: "desc", cell: (r) => count0(r.djiVerified) },
    { key: "maker", header: "Maker not named", align: "right", sortFirst: "desc", cell: (r) => count0(r.makerNotNamed) },
    { key: "comp", header: "Competitor", align: "right", sortFirst: "desc", cell: (r) => count0(r.competitor) },
    { key: "tenders", header: "Open dock tenders", align: "right", sortFirst: "desc", cell: (r) => count0(r.openDockTenders) },
    { key: "china", header: "Rules on Chinese drones", cell: (r) => (r.chineseRuleLevel ? chineseRuleWord(r) : <Muted>{chineseRuleWord(r)}</Muted>) },
  ];
  const sortedByLabel = columns.find((c) => c.key === sortState.key)?.header ?? "Accounts with a dock";

  const tiles: Tile[] = all.map((r) => ({
    code: r.code,
    name: r.name,
    href: `/countries/${r.code}`,
    tone: tone(r),
    note: r.accountsWithDock > 0 ? `${r.accountsWithDock} with a dock` : undefined,
    label: `${r.name}: ${r.bucket === "no_dock" ? "No dock found" : `${priorityWord(r.priority)} priority, ${r.accountsWithDock} ${r.accountsWithDock === 1 ? "agency" : "agencies"} with a dock, ${r.djiVerified + r.djiNotVerified} DJI`}`,
  }));
  const allCount = (b: (typeof VIEWS)[number]) => all.filter((r) => r.bucket === b).length;

  return (
    <>
      <PageHeader
        title="Markets"
        description="Which countries to work first, from accepted facts. Priority follows a proposed rule; a person can set any country by hand."
        actions={<LinkButton href={exportHref} prefetch={false}>Export</LinkButton>}
      />
      <Tabs items={MARKET_TABS} active="/markets" label="Markets" />
      <SegmentTabs lp={lp} segment={segment} />
      <QuickViews
        items={[
          { label: "All", href: lp.href({ view: "all" }), count: scoped.length, active: view === "all" },
          { label: "High", href: lp.href({ view: "high" }), count: count("high"), active: view === "high" },
          { label: "Medium", href: lp.href({ view: "medium" }), count: count("medium"), active: view === "medium" },
          { label: "Low", href: lp.href({ view: "low" }), count: count("low"), active: view === "low" },
          { label: "No dock found", href: lp.href({ view: "no_dock" }), count: count("no_dock"), active: view === "no_dock" },
        ]}
      />
      <Section title="Map" icon={<Icon name="markets" size={16} />} id="markets-map" description="Each square is a country, placed roughly where it sits in Europe">
        <div className={m.legendRow}>
          {(["high", "medium", "low", "no_dock"] as const).map((b) => (
            <span key={b}>
              <span className={m.swatch} data-tone={b === "no_dock" ? "none" : b} aria-hidden="true" />
              {PRIORITY_WORDS[b]} <Num>{allCount(b)}</Num>
            </span>
          ))}
        </div>
        <TileMap tiles={tiles} label="Countries by priority" />
        <Small>Open a country for its record. The table below has every number.</Small>
      </Section>
      <Section>
        <DataTable
          caption="Countries"
          columns={columns}
          rows={shown}
          rowKey={(r) => r.code}
          sort={tableSort(lp, sortState)}
          minWidth={1100}
          foot={
            <>
              <span>
                {view === "" ? `${withDock.length} countries with a dock agency; the ${count("no_dock")} without one are grey on the map · sorted by ${String(sortedByLabel)}` : `sorted by ${String(sortedByLabel)}`}
              </span>
              <Pager page={lp.page} pageSize={lp.pageSize} total={rows.length} hrefFor={(p) => lp.href({ page: p })} />
            </>
          }
          howToRead={[
            { term: "Country", text: "Opens the country's record, with its rules, buying process and sources. The grey line is its region." },
            { term: "Priority", text: "High: 2 or more Verified DJI docks and no binding rule against Chinese drones. Medium: at least 1 DJI dock and no ban for police or fire. Low: everything else. A priority set by hand says so, with the calculated one next to it; change it on the country's record. The facts that set the priority are on the country's record." },
            { term: "Accounts", text: "Accounts in this country (on the DFR or SSP tab, only that side's)." },
            { term: "Accounts with a dock", text: "Agencies with any dock on a saved page, each counted once." },
            { term: "Verified DJI", text: "Accounts with a Verified DJI dock. A DJI dock-only aircraft (Matrice 3D/3TD, 4D/4TD, 5TD) counts as a DJI dock." },
            { term: "Maker not named", text: "Accounts with a dock whose maker no page names." },
            { term: "Competitor", text: "Accounts with a dock from another maker, such as Skydio." },
            { term: "Open dock tenders", text: "Public tenders for docks with no winner yet." },
            { term: "Rules on Chinese drones", text: "Advice: guidance only. Review: the government is reviewing it. Restriction: a binding rule limits use in some cases. Ban: police or fire may not use them. None found: no rule on a saved page." },
          ]}
        />
      </Section>
    </>
  );
}

/** Export CSV (route handler): the Countries table with every number. */
export async function marketsCsv(view: string): Promise<string> {
  const [market, scope] = await Promise.all([getCountryMarket(), getScopeCountry()]);
  const all = inEurope(market);
  const scoped = scope ? all.filter((r) => r.code === scope) : all;
  const rows = view === "all" ? scoped : (VIEWS as readonly string[]).includes(view) ? scoped.filter((r) => r.bucket === view) : scoped.filter((r) => r.bucket !== "no_dock");
  const esc = (v: string | number | boolean | null) => {
    const s = v === null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ["Country", "Code", "Priority", "Calculated priority", "Set by hand", "Reason", "Accounts", "Accounts with a dock", "DJI dock, verified", "DJI dock, not Verified yet", "Dock, maker not named", "Competitor dock", "Open dock tenders", "Rules on Chinese drones", "Why"];
  const lines = rows.map((r) =>
    [r.name, r.code, priorityWord(r.priority), priorityWord(r.computed), r.override ? setByHandNote(r) : "", r.override?.reason ?? "", r.accounts, r.accountsWithDock, r.djiVerified, r.djiNotVerified, r.makerNotNamed, r.competitor, r.openDockTenders, chineseRuleWord(r), r.why]
      .map(esc)
      .join(","),
  );
  return [head.join(","), ...lines].join("\n") + "\n";
}

/* =====================================================================
 * /markets/reports
 * ===================================================================== */

export async function MarketsReportsPanel() {
  const reports = await getMarketReports();
  type R = (typeof reports)[number];
  const columns: Column<R>[] = [
    { key: "name", header: "Report", frozen: true, cell: (r) => r.name },
    { key: "covers", header: "Covers", cell: (r) => r.covers },
    {
      key: "built",
      header: "Built",
      cell: (r) =>
        r.builtAt ? `${formatDay(r.builtAt)}, ${r.versions} ${r.versions === 1 ? "version" : "versions"}` : `Requested ${formatDay(r.createdAt)}`,
    },
    { key: "status", header: "Status", cell: (r) => (r.status === "ready" ? "Ready" : "Proposed") },
    { key: "file", header: "File", cell: (r) => (r.storagePath ? <TextLink href={`/markets/reports/${r.id}`}>Open</TextLink> : <Small>Not built yet</Small>) },
  ];
  const latestReady = reports.filter((r) => r.status === "ready").sort((a, b) => (b.builtAt ?? "").localeCompare(a.builtAt ?? ""))[0];
  return (
    <>
      <PageHeader title="Markets" description="Reports built from accepted facts, dated and kept." actions={<BuildReportButton />} />
      <Tabs items={MARKET_TABS} active="/markets/reports" label="Markets" />
      <Banner>
        Build report records a request. The report generator (<code>scripts/research/report-eu/run.sh</code>) builds the file from the database and uploads it here as a new Ready version.
      </Banner>
      <Section title="Reports" icon={<Icon name="markets" size={16} />} id="reports">
        <DataTable
          caption="Reports"
          columns={columns}
          rows={reports}
          rowKey={(r) => r.id}
          empty={<Small>No reports yet. Build report records the first one.</Small>}
          howToRead={[
            { term: "Report", text: "One report, shown at its latest version. Reports use accepted facts only." },
            { term: "Covers", text: "The countries or topics the report covers." },
            { term: "Built", text: "The day the latest version was built and how many versions there are; each build is dated and kept, so two versions can be compared line by line. A report not built yet shows the day it was requested." },
            { term: "Status", text: "Ready once a built file is uploaded; Proposed while it is only a request." },
            { term: "File", text: "Opens the built file; Not built yet when there is none." },
          ]}
        />
      </Section>
      <Section title="What changed since the last version" id="changes">
        {latestReady?.changesMd ? <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{latestReady.changesMd}</p> : <Small>Not written yet</Small>}
      </Section>
    </>
  );
}

/* =====================================================================
 * /countries/[cc] (+ /procurement, /flight-rules, /market, /sources)
 * ===================================================================== */

export type CountryTab = "overview" | "procurement" | "flight" | "market" | "sources";

const countryTabs = (cc: string) => [
  { label: "Overview", href: `/countries/${cc}` },
  { label: "Procurement rules", href: `/countries/${cc}/procurement` },
  { label: "Flight rules", href: `/countries/${cc}/flight-rules` },
  { label: "Market", href: `/countries/${cc}/market` },
  { label: "Sources", href: `/countries/${cc}/sources` },
];
const TAB_HREF: Record<CountryTab, (cc: string) => string> = {
  overview: (cc) => `/countries/${cc}`,
  procurement: (cc) => `/countries/${cc}/procurement`,
  flight: (cc) => `/countries/${cc}/flight-rules`,
  market: (cc) => `/countries/${cc}/market`,
  sources: (cc) => `/countries/${cc}/sources`,
};

const bySection = (facts: CountryFactRow[], s: CountryFactSection) => facts.filter((f) => f.section === s);

export async function CountryPanel({ params, tab, searchParams }: { params: Promise<{ cc: string }>; tab: CountryTab; searchParams?: Promise<SearchParams> }) {
  const cc = (await params).cc.toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) notFound();
  const [row, facts, viewer] = await Promise.all([getCountryRow(cc), getCountryFacts(cc), getMarketsViewer()]);
  if (!row) notFound();
  const lastFact = facts.map((f) => f.createdAt).sort().pop();
  const djiTotal = row.djiVerified + row.djiNotVerified;
  const keyFields = [
    { label: "Accounts", value: <Num>{row.accounts.toLocaleString("en-GB")}</Num>, note: `${row.accountsWithDock} with a dock` },
    {
      label: "Accounts with known DJI Docks",
      value: <Num>{djiTotal}</Num>,
      note: `${row.djiVerified} Verified${row.djiVerifiedByHand ? `, ${row.djiVerifiedByHand} set by hand` : ""}`,
    },
    ...(row.competitor > 0 ? [{ label: "Competitor docks", value: <Num>{row.competitor}</Num> }] : []),
    { label: "Open dock tenders", value: <Num>{row.openDockTenders}</Num> },
    {
      label: "Rules on Chinese drones",
      value: row.chineseRuleLevel ? RULE_LEVEL_WORDS[row.chineseRuleLevel].label : NO_RULE_FOUND,
      note: row.chineseRuleLevel ? PW.bindingLabel(row.bindingRule) : undefined,
      help: PW.bindingHelp,
    },
    ...(row.override ? [{ label: PW.calculated, value: priorityWord(row.computed), help: PW.calculatedHelp }] : []),
  ];
  return (
    <>
      <Breadcrumb items={[{ label: "Markets", href: "/markets" }, { label: row.name }]} />
      <PageHeader
        title={row.name}
        description={`${row.accounts.toLocaleString("en-GB")} accounts${lastFact ? ` · research files from ${formatDay(lastFact)}` : ""}`}
        actions={
          <>
            {viewer.canDecide ? <SetPriorityButton country={row.code} countryName={row.name} current={row.override?.value ?? null} computed={priorityWord(row.computed)} /> : null}
            <LinkButton href={researchHref(row.name)}>Research this country</LinkButton>
          </>
        }
      />
      <StatusLine items={[`${priorityWord(row.priority)} priority: ${row.why}`, row.override ? setByHandNote(row) : null]} />
      <KeyFields fields={keyFields} />
      <Tabs items={countryTabs(cc)} active={TAB_HREF[tab](cc)} label={`${row.name} sections`} />
      {tab === "overview" ? <OverviewTab row={row} facts={facts} canDecide={viewer.canDecide} /> : null}
      {tab === "procurement" ? (
        <>
          <CountryAiSummary row={row} facts={facts} canDecide={viewer.canDecide} field="procurement" />
          <ProcurementBody row={row} facts={facts} canDecide={viewer.canDecide} canPropose={viewer.canPropose} />
        </>
      ) : null}
      {tab === "flight" ? <FlightTab row={row} facts={facts} canDecide={viewer.canDecide} canPropose={viewer.canPropose} /> : null}
      {tab === "market" ? <MarketTab row={row} /> : null}
      {tab === "sources" ? <SourcesTab row={row} searchParams={searchParams} /> : null}
    </>
  );
}

function FactSection({
  row,
  facts,
  section,
  canDecide,
  canPropose,
  description,
  title,
  topic,
}: {
  row: CountryMarketRow;
  facts: CountryFactRow[];
  section: CountryFactSection;
  canDecide: boolean;
  canPropose: boolean;
  description?: string;
  title?: string;
  topic?: string;
}) {
  const rows = bySection(facts, section);
  const checked = checkedLine(rows);
  return (
    <Section title={title ?? SECTION_WORDS[section]} id={`sec-${section}`} description={description} action={canPropose ? <AddFactButton country={row.code} section={section} /> : undefined}>
      {rows.length === 0 ? (
        <NotFoundYet countryName={row.name} topic={topic ?? SECTION_WORDS[section].toLowerCase()} />
      ) : (
        <>
          <FactRows facts={rows} canDecide={canDecide} country={row.code} />
          {checked ? <Small>{checked}</Small> : null}
        </>
      )}
    </Section>
  );
}

/** V7-10: the AI country Summary / Procurement summary, written from accepted country facts only (null → "Not written yet"). */
async function CountryAiSummary({ row, facts, canDecide, field }: { row: CountryMarketRow; facts: CountryFactRow[]; canDecide: boolean; field: "summary" | "procurement" }) {
  const text = await getCountrySummaryText(row.code);
  const accepted = facts.some((f) => f.status === "accepted");
  return (
    <Section title="Summary" id={field === "summary" ? "summary" : "procurement-summary"} action={canDecide && accepted ? <WriteNowButton step="country_summary" itemKey={row.code} /> : undefined}>
      <AiText text={text[field]} />
    </Section>
  );
}

async function OverviewTab({ row, facts, canDecide }: { row: CountryMarketRow; facts: CountryFactRow[]; canDecide: boolean }) {
  const types = await getAgencyTypeCounts(row.code);
  const membership = row.eu ? "EU member" : row.eea ? "EEA member, not in the EU" : "Not in the EU or the EEA";
  const china = bySection(facts, "chinese_drones");
  return (
    <>
      <CountryAiSummary row={row} facts={facts} canDecide={canDecide} field="summary" />
      <Section title="Country basics" id="sec-basics" description="The background facts that rarely change. Read them before working this country." action={<AddFactButton country={row.code} section="basics" />}>
        <FactRows
          facts={bySection(facts, "basics")}
          canDecide={canDecide}
          country={row.code}
          extra={
            <div className={m.factRow}>
              <span className={m.factLabel}>EU and EEA</span>
              <div className={m.factBody}>
                <span>{membership}</span>
              </div>
            </div>
          }
        />
        {bySection(facts, "basics").length === 0 ? <NotFoundYet countryName={row.name} topic="country basics (languages, levels of government, police and fire structure)" /> : <Small>{checkedLine(bySection(facts, "basics")) ?? ""}</Small>}
      </Section>
      <Section title="Agency types" icon={<Icon name="accounts" size={16} />} id="agency-types">
        <DataTable
          caption="Agency types"
          columns={[
            { key: "type", header: "Agency type", cell: (t: { type: string; count: number }) => AGENCY_TYPE_LABELS[t.type as AgencyType] ?? "Not set" },
            { key: "count", header: "Accounts", align: "right", cell: (t) => <Num>{t.count.toLocaleString("en-GB")}</Num> },
          ]}
          rows={types}
          rowKey={(t) => t.type}
          empty={<Small>No accounts in this country yet.</Small>}
          howToRead={[
            { term: "Agency type", text: "The type set on the account; Not set when nobody has set one." },
            { term: "Accounts", text: "Accounts of that type in this country, merged duplicates left out, most first." },
          ]}
        />
      </Section>
      <Section title="Rules on Chinese drones" id="sec-chinese_drones" action={<AddFactButton country={row.code} section="chinese_drones" />}>
        {china.length === 0 ? <NotFoundYet countryName={row.name} topic="rules on Chinese drones for police and fire" /> : <FactRows facts={china} canDecide={canDecide} country={row.code} />}
      </Section>
    </>
  );
}

async function ProcurementBody({ row, facts, canDecide, canPropose }: { row: CountryMarketRow; facts: CountryFactRow[]; canDecide: boolean; canPropose: boolean }) {
  const [frameworks, tenders] = await Promise.all([getFrameworks(row.code), getOpenDockTenders(row.code)]);
  const bands = bySection(facts, "money_band");
  const bandCols: Column<CountryFactRow>[] = [
    { key: "amount", header: "Amount, excluding VAT", cell: (f) => f.label },
    { key: "procedure", header: "Procedure", cell: (f) => f.fact },
    {
      key: "who",
      header: "Approvers",
      cell: (f) => (
        <Stack gap={1}>
          <span>{f.whoDecides ?? ""}</span>
          <SourceLine quote={f.quote} page={f.page} country={row.code} />
          {f.status === "proposed" ? <Small>Pending review</Small> : null}
        </Stack>
      ),
    },
  ];
  const fwCols: Column<FrameworkRow>[] = [
    {
      key: "name",
      header: "Framework",
      cell: (f) => (
        <Stack gap={1}>
          <span>{f.name}</span>
          <SourceLine quote={f.quote} page={f.page} country={row.code} />
          {f.status === "proposed" ? <Small>Pending review</Small> : null}
          {f.status === "proposed" && canDecide ? <FrameworkDecide id={f.id} country={row.code} /> : null}
        </Stack>
      ),
    },
    { key: "who", header: "Eligible buyers", cell: (f) => f.whoCanBuy ?? "Not found yet" },
    { key: "value", header: "Value and term", cell: (f) => [f.value, f.term].filter(Boolean).join(" · ") || "Not found yet" },
    { key: "holders", header: "Suppliers", cell: (f) => (f.holderAccount ? <TextLink href={`/accounts/${f.holderAccount.id}`}>{f.holderAccount.name}</TextLink> : (f.holders ?? "Not found yet")) },
  ];
  const pendingBands = bands.filter((b) => b.status === "proposed");
  return (
    <>
      <Section title="Money bands" icon={bands.length ? <Icon name="markets" size={16} /> : undefined} id="sec-money_band" action={canPropose ? <AddFactButton country={row.code} section="money_band" /> : undefined}>
        {bands.length === 0 ? (
          <NotFoundYet countryName={row.name} topic="procurement money bands and who decides at each band" />
        ) : (
          <>
            <DataTable
              caption="Money bands"
              columns={bandCols}
              rows={bands}
              rowKey={(f) => f.id}
              foot={<span>{checkedLine(bands) ?? ""}</span>}
              howToRead={[
                { term: "Amount, excluding VAT", text: "The contract value band, as the source states it." },
                { term: "Procedure", text: "How a public body must buy within that band." },
                { term: "Approvers", text: "Who signs off a purchase in that band, with the quote and the saved page it comes from. Pending review means nobody has accepted the row yet." },
              ]}
            />
            {pendingBands.length && canDecide ? (
              <Disclosure summary={`Pending review (${pendingBands.length})`}>
                <FactRows facts={pendingBands} canDecide={canDecide} country={row.code} />
              </Disclosure>
            ) : null}
          </>
        )}
      </Section>
      <FactSection row={row} facts={facts} section="approvers" canDecide={canDecide} canPropose={canPropose} topic="who decides a drone purchase" />
      <Section title="Frameworks" icon={frameworks.length ? <Icon name="markets" size={16} /> : undefined} id="frameworks" action={canPropose ? <AddFrameworkButton country={row.code} /> : undefined}>
        {frameworks.length === 0 ? (
          <NotFoundYet countryName={row.name} topic="drone framework agreements and who can call off" />
        ) : (
          <DataTable caption="Frameworks" columns={fwCols} rows={frameworks} rowKey={(f) => f.id} howToRead={[
            { term: "Framework", text: "A drone framework agreement, with the quote and saved page it comes from. Pending review means nobody has accepted it yet. A call-off usually has no award notice, so call-offs show up in annual reports and news rather than on TED." },
            { term: "Eligible buyers", text: "Which public bodies may call off from the framework; Not found yet when the source does not say." },
            { term: "Value and term", text: "The framework's value and how long it runs; Not found yet when the source does not say." },
            { term: "Suppliers", text: "The suppliers on the framework, linked when they are an account; Not found yet when unknown." },
          ]} />
        )}
      </Section>
      <FactSection row={row} facts={facts} section="thresholds" canDecide={canDecide} canPropose={canPropose} topic="EU or national tender thresholds" />
      <FactSection row={row} facts={facts} section="procurement" title="Procurement" canDecide={canDecide} canPropose={canPropose} topic="how public bodies buy drones" />
      <FactSection row={row} facts={facts} section="buying_window" canDecide={canDecide} canPropose={canPropose} topic="when agencies buy (budget cycle)" />
      <Section title="Open dock tenders" id="open-dock-tenders" action={<LinkButton href="/signals">Open in Signals</LinkButton>}>
        <Row gap={3}>
          <Num>{tenders.length}</Num>
        </Row>
        {tenders.length ? (
          <PlainList>
            {tenders.map((t) => (
              <li key={t.id}>
                <Stack gap={1}>
                  <span>{t.buyer}</span>
                  <Small>
                    {t.title ?? ""}
                    {t.deadline ? ` · deadline ${formatDay(t.deadline)}` : ""} · <TextLink href={`/pages/${t.sourceItemId}`}>Notice</TextLink>
                  </Small>
                </Stack>
              </li>
            ))}
          </PlainList>
        ) : (
          <Small>No open dock tenders.</Small>
        )}
      </Section>
    </>
  );
}

function FrameworkDecide({ id, country }: { id: string; country: string }) {
  return <DecideButtons id={id} country={country} kind="framework" />;
}

/** For the account Procurement tab (another V7 phase): the country's procurement rules. */
export async function CountryProcurementPanel({ countryCode, asCard }: { countryCode: string; asCard?: boolean }) {
  const cc = countryCode.toUpperCase();
  const [row, facts] = await Promise.all([getCountryRow(cc), getCountryFacts(cc)]);
  if (!row) return <Small>No country profile for {cc}.</Small>;
  // V9 account record (board V9_AccProcurement): the same rules as one card.
  if (asCard)
    return (
      <Card title={`Country rules: ${row.name}`} icon={<Icon name="markets" size={16} />} action={<TextLink href={`/countries/${cc}/procurement`}>Open the country</TextLink>}>
        <ProcurementBody row={row} facts={facts.filter((f) => f.status === "accepted")} canDecide={false} canPropose={false} />
      </Card>
    );
  return (
    <Stack gap={2}>
      <Row justify="between">
        <H3>Country rules: {row.name}</H3>
        <TextLink href={`/countries/${cc}/procurement`}>Open the country</TextLink>
      </Row>
      <ProcurementBody row={row} facts={facts.filter((f) => f.status === "accepted")} canDecide={false} canPropose={false} />
    </Stack>
  );
}

function FlightTab({ row, facts, canDecide, canPropose }: { row: CountryMarketRow; facts: CountryFactRow[]; canDecide: boolean; canPropose: boolean }) {
  return (
    <FactSection
      row={row}
      facts={facts}
      section="flight"
      canDecide={canDecide}
      canPropose={canPropose}
      description="What a police or fire service needs before it can fly a drone, and what more a dock needs. Each row says what it means for us."
      topic="flight rules for police and fire drones and docks"
    />
  );
}

async function MarketTab({ row }: { row: CountryMarketRow }) {
  const [docks, resellers] = await Promise.all([getDockAccounts(row.code), getCountryResellers(row.code)]);
  const cols: Column<DockAccountRow>[] = [
    { key: "account", header: "Account", cell: (d) => <TextLink href={`/accounts/${d.accountId}`}>{d.name}</TextLink> },
    {
      key: "dock",
      header: "Dock",
      cell: (d) => (
        <Stack gap={1}>
          <span>{d.dock}</span>
          {d.parentDji ? <Small>DJI dock at parent: {d.parentDji}</Small> : null}
        </Stack>
      ),
    },
    { key: "evidence", header: "Evidence", cell: (d) => <EvidenceLine value={d.evidence} setByHand={d.setByHand} /> },
    { key: "stage", header: "Dock stage", cell: (d) => (d.stage ? d.stage[0]?.toUpperCase() + d.stage.slice(1) : "Not known yet") },
    { key: "means", header: "Next step", cell: (d) => d.nextAction ?? "" },
  ];
  const docksHowTo = [
    { term: "Account", text: "An account in this country with a dock fact of its own, counted once in the table of its strongest proof: DJI Verified, then DJI not Verified, then a competitor, then maker not named. Sorted by name." },
    { term: "Dock", text: "The maker, model and number of docks from the fact behind the row. A DJI dock at a parent account shows below; it never counts for this account." },
    { term: "Evidence", text: "Verified, Likely, Single weak source or Sources disagree for that fact; a word set by hand says so." },
    { term: "Dock stage", text: "How far the account's dock or DFR programme has got, from facts about the dock only; Not known yet when no fact says." },
    { term: "Next step", text: "The next step written on that fact, when there is one." },
  ];
  const dji = docks.filter((d) => d.dockClass === "dji_verified" || d.dockClass === "dji_not_verified");
  const unnamed = docks.filter((d) => d.dockClass === "maker_not_named");
  const comp = docks.filter((d) => d.dockClass === "competitor");
  const byVendor = new Map<string, number>();
  for (const d of comp) for (const v of d.vendors) byVendor.set(v, (byVendor.get(v) ?? 0) + 1);
  const vendorNames = [...byVendor.keys()];
  const summary = [`${dji.length} DJI`, `${unnamed.length} maker not named`, ...[...byVendor.entries()].map(([v, n]) => `${n} ${v}`)].join(", ");
  return (
    <>
      <Section title="Accounts with a dock" id="accounts-with-dock" description="Every account in this country with a dock fact, grouped by dock maker. Only a DJI dock can make a Marketing Qualified Lead (MQL); the rest are watched.">
        {docks.length === 0 ? (
          <NotFoundYet countryName={row.name} topic="which police and fire agencies have a drone dock, and its maker" />
        ) : (
          <Stack gap={4}>
            <Stack gap={2}>
              <DataTable
                title={
                  <>
                    DJI docks <Small>Can become an MQL with a Verified DJI dock, an approachable champion and Tier 1 or 2.</Small>
                  </>
                }
                icon={<Icon name="leads" size={16} />}
                caption="DJI docks" columns={cols} rows={dji} rowKey={(d) => d.accountId} empty={<Small>None yet.</Small>} howToRead={docksHowTo} />
            </Stack>
            {unnamed.length ? (
              <Stack gap={2}>
                <DataTable
                  title={
                    <>
                      Maker not named <Small>A dock is on record but no page names the maker yet.</Small>
                    </>
                  }
                  icon={<Icon name="accounts" size={16} />}
                  caption="Maker not named" columns={cols} rows={unnamed} rowKey={(d) => d.accountId} howToRead={docksHowTo} />
              </Stack>
            ) : null}
            {comp.length ? (
              <Stack gap={2}>
                <DataTable
                  title={
                    <>
                      Competitor docks{vendorNames.length ? `: ${vendorNames.join(", ")}` : ""} <Small>Not leads, because we only qualify DJI docks. Watch them for a contract ending.</Small>
                    </>
                  }
                  icon={<Icon name="accounts" size={16} />}
                  caption="Competitor docks" columns={cols} rows={comp} rowKey={(d) => d.accountId} howToRead={docksHowTo} />
              </Stack>
            ) : null}
            <Small>
              {docks.length} accounts: {summary}. Each account is counted once.
            </Small>
          </Stack>
        )}
      </Section>
      <Section title="Competitors" icon={<Icon name="markets" size={16} />} id="competitors">
        <DataTable
          caption="Competitors"
          columns={[
            { key: "name", header: "Competitor", cell: (c: { name: string; n: number }) => c.name },
            { key: "n", header: "Accounts", align: "right", cell: (c) => <Num>{c.n}</Num> },
          ]}
          rows={[...byVendor.entries()].map(([name, n]) => ({ name, n }))}
          rowKey={(c) => c.name}
          empty={<Small>No competitor dock found.</Small>}
          howToRead={[
            { term: "Competitor", text: "A competitor dock maker, such as Skydio, named in a dock fact in this country." },
            { term: "Accounts", text: "Accounts in the Competitor docks table with a dock fact naming that maker; an account with two makers counts for each." },
          ]}
        />
      </Section>
      <Section title="Resellers" icon={<Icon name="markets" size={16} />} id="resellers">
        <DataTable
          caption="Resellers"
          columns={[
            { key: "name", header: "Reseller", cell: (r: (typeof resellers)[number]) => <TextLink href={`/accounts/${r.accountId}`}>{r.name}</TextLink> },
            { key: "says", header: "Brands", cell: (r) => (r.resellsFor ? `Resells ${r.resellsFor}` : "") },
          ]}
          rows={resellers}
          rowKey={(r) => r.accountId}
          empty={<Small>No reseller recorded yet.</Small>}
          howToRead={[
            { term: "Reseller", text: "A reseller account based in this country, or recorded as reselling to an account here; opens the account. Sorted by name." },
            { term: "Brands", text: "The makers it is recorded as reselling now; empty when none is recorded." },
          ]}
        />
      </Section>
    </>
  );
}

const LANE_WORDS: Record<string, string> = { news: "News", register: "Register", agency_site: "Agency site" };
const schedule = (days: number) => (days <= 1 ? "Daily" : days === 7 ? "Weekly" : days >= 28 && days <= 31 ? "Monthly" : `Every ${days} days`);

async function SourcesTab({ row, searchParams }: { row: CountryMarketRow; searchParams?: Promise<SearchParams> }) {
  const sp = searchParams ? await searchParams : {};
  const lp = listParams(`/countries/${row.code}/sources`, sp, 10);
  const [{ rows, total }, pages] = await Promise.all([getCountrySources(row.code, lp.offset, lp.pageSize), getCountryFactPages(row.code)]);
  type S = (typeof rows)[number];
  const cols: Column<S>[] = [
    { key: "name", header: "Source", cell: (r) => r.name },
    { key: "lane", header: "Lane", cell: (r) => LANE_WORDS[r.lane] ?? r.lane },
    { key: "schedule", header: "Schedule", cell: (r) => schedule(r.cadenceDays) },
    { key: "pages", header: "Pages read", align: "right", cell: (r) => <Num>{r.pagesTotal.toLocaleString("en-GB")}</Num> },
    { key: "facts", header: "With facts", align: "right", cell: (r) => <Num>{r.pagesWithFacts.toLocaleString("en-GB")}</Num> },
    { key: "status", header: "Status", cell: (r) => (r.enabled ? "On" : "Off") },
  ];
  return (
    <>
      <Section title={`Research sources for ${row.name}`} icon={<Icon name="settings" size={16} />} id="sources" action={<LinkButton href="/settings/data-sources">Add source</LinkButton>}>
        <DataTable
          caption="Research sources"
          columns={cols}
          rows={rows}
          rowKey={(r) => r.id}
          empty={<Small>No sources for this country yet.</Small>}
          foot={
            <>
              <span>
                {total} {total === 1 ? "source" : "sources"} · sorted by pages read
              </span>
              <Pager page={lp.page} pageSize={lp.pageSize} total={total} hrefFor={(p) => lp.href({ page: p })} />
            </>
          }
          howToRead={[
            { term: "Source", text: "A saved search or feed for this country." },
            { term: "Lane", text: "News (news searches and feeds), Register (official tender or permit records) or Agency site." },
            { term: "Schedule", text: "How often the source runs: Daily, Weekly, Monthly or every so many days." },
            { term: "Pages read", text: "Every page the source has found, at any time. The table lists the sources with the most first." },
            { term: "With facts", text: "Pages from this source that a fact cites, archived facts left out." },
            { term: "Status", text: "On when the source runs; Off when it is switched off." },
          ]}
        />
      </Section>
      <Section title="Pages" id="fact-pages" description="Saved pages behind this country's facts and frameworks.">
        {pages.length === 0 ? (
          <Small>No facts yet, so no pages.</Small>
        ) : (
          <PlainList>
            {pages.map((p) => (
              <li key={p.id}>
                <Stack gap={1}>
                  <TextLink href={`/pages/${p.id}`}>{p.title ?? p.url}</TextLink>
                  <Small>
                    {p.publisher ?? new URL(p.url).hostname} · {p.facts} {p.facts === 1 ? "fact" : "facts"}
                  </Small>
                </Stack>
              </li>
            ))}
          </PlainList>
        )}
      </Section>
      <Section>
        <PlainList>
          <li>
            <TextLink href="/settings/data-sources">Every Europe source</TextLink>
          </li>
          <li>
            <TextLink href="/research">Research sources</TextLink>
          </li>
          <li>
            <Stack gap={1}>
              <span>Cannot be fetched</span>
              <Small>LinkedIn, event apps and paywalled news: added by hand as pasted text or files.</Small>
            </Stack>
          </li>
        </PlainList>
      </Section>
    </>
  );
}

/** Signed link to a ready report file in the private bucket (route /markets/reports/[id]). */
export async function marketReportFileUrl(id: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("market_report").select("storage_path").eq("id", id).maybeSingle();
  if (!data?.storage_path) return null;
  const { data: signed } = await supabase.storage.from("market-reports").createSignedUrl(data.storage_path, 300);
  return signed?.signedUrl ?? null;
}
