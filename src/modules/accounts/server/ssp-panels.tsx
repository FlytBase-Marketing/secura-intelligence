import "server-only";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AccountOutreachHeaderAction } from "@/modules/outreach/server";
import {
  CellSub,
  ClearFiltersButton,
  DataTable,
  EmptyState,
  ExpandLink,
  FilterBar,
  Muted,
  NameCell,
  PageHeader,
  Pager,
  SegmentTabs,
  AiMark,
  Tag,
  formatDay,
  listParams,
  kitStyles,
  type Column,
  type SubRow,
} from "@/shared/kit";
import { COMPANY_PROFILE_WORDS as CW, CONFIDENCE_WORDS, SSP_ACCOUNT_WORDS as W, V7_ACCOUNT_WORDS } from "@/shared/ui/words";
import { exportHref } from "../rules/csv-export";
import { contactStatusWord, isContactStatus } from "@/modules/champions";
import { buildTree, countNodes, descendants, filterTree, type TreeNode } from "../rules/ssp-tree";
import { reachTierOf } from "../rules/ssp-reach";
import { AGENCY_TYPE_LABELS } from "../ui/labels";
import { SspPopup } from "../ui/ssp-popup";
import { SspNotesField, SspStatusControl, SspStatusSmall } from "../ui/ssp-status";
import css from "../ui/ssp.module.css";
import { EVIDENCE_LEVELS, REVIEW_STATUSES, getSspDetail, getSspExtras, listSspRows, type SspRecord, type SspRow } from "./ssp-queries";
import { getCompanyProfile } from "./company-profile";
import { getAccountClaims } from "./queries";

/**
 * Owner decision 31 (S-local-112): Accounts › SSP. Every SSP account, each group with its child accounts underneath
 * (Dock Radar 2's Organizations table), the account Status, and the account popup (Dock Radar 2's expanded record:
 * ↑ ↓ through the list, key fields on the left, tabs on the right). The research shown is entered as it is.
 */

type SP = Record<string, string | string[] | undefined>;
type Node = TreeNode<SspRow>;
const PAGE_SIZE = 50;

/**
 * Accounts › Export CSV in the page header: every account the page's filters, quick view and tab select, all pages
 * (owner, 15 Dec 2026). A plain download link: the route answers with a file, not a page.
 */
export function ExportCsvLink({ searchParams }: { searchParams: SP }) {
  return (
    <a className={kitStyles.btn} href={exportHref(searchParams)} download>
      {V7_ACCOUNT_WORDS.bulk.exportCsv}
    </a>
  );
}

/**
 * The SSP table's rows as the filters leave them: groups with their child accounts, filtered by search, country,
 * status and evidence. One definition for the table and Export CSV.
 */
export function sspTree(rows: SspRow[], get: (name: string) => string): { tree: Node[]; filtered: boolean } {
  const q = get("q").trim().toLowerCase();
  const country = get("country");
  const status = get("status");
  const evidence = get("evidence");
  const match = (r: SspRow) =>
    (!q || [r.name, r.domain, r.website, ...r.partners].filter(Boolean).join(" ").toLowerCase().includes(q)) &&
    (!country || r.countryCode === country) &&
    (!status || (status === "none" ? !r.status : r.status === status)) &&
    (!evidence || r.evidence === evidence);
  const filtered = Boolean(q || country || status || evidence);
  return { tree: filtered ? filterTree(buildTree(rows), match) : buildTree(rows), filtered };
}


const money = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString("en-GB")}`;
  }
};
const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};
const typeWord = (r: SspRow) => (r.kind === "parent_body" ? W.group : (AGENCY_TYPE_LABELS as Record<string, string>)[r.agencyType ?? ""] ?? null);
const statusLine = (r: SspRow, who: string | null) => (r.status && r.setAt ? W.setBy(who ?? "a colleague", formatDay(r.setAt)) : undefined);

function Evidence({ level }: { level: string }) {
  return (
    <span className={css.lv} data-lv={level}>
      {W.evidence[level] ?? level}
    </span>
  );
}
function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export async function SspAccountsPanel({ searchParams }: { searchParams: SP }) {
  const lp = listParams("/accounts", searchParams, PAGE_SIZE);
  const rows = await listSspRows();

  const { tree, filtered } = sspTree(rows, lp.get);
  const reachOf = (r: SspRow) => reachTierOf(r, rows);
  const order = tree.flatMap((n) => [n.row, ...descendants(n).map((d) => d.row)]);
  const top = tree.slice(lp.offset, lp.offset + lp.pageSize);

  const closedIds = new Set(lp.get("closed").split(",").filter(Boolean));
  const isOpen = (id: string) => !closedIds.has(id);
  const toggleHref = (id: string) => {
    const next = new Set(closedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return lp.href({ closed: [...next].join(","), page: String(lp.page) });
  };
  const popupHref = (id: string) => lp.href({ account: id, page: String(lp.page) });

  const cells = (r: SspRow, nested: number): Partial<Record<string, ReactNode>> => ({
    status: <SspStatusControl accountId={r.id} name={r.name} status={r.status ?? ""} reason={r.reason ?? ""} notes={r.notes ?? ""} />,
    reach: reachOf(r) ? <Tag tone="settings">{reachOf(r)}</Tag> : <Muted>{"–"}</Muted>,
    type: typeWord(r) ? <Tag tone="settings">{typeWord(r)}</Tag> : <Muted>{W.notFound}</Muted>,
    country: r.countryName ?? <Muted>{W.notFound}</Muted>,
    revenue: r.revenue ? (
      <>
        {money(r.revenue.amount, r.revenue.currency)}
        <CellSub>{[r.revenue.year ? `FY${r.revenue.year}` : null, r.revenue.scope === "group" ? "group" : null].filter(Boolean).join(" · ") || undefined}</CellSub>
      </>
    ) : (
      <Muted>{W.notFound}</Muted>
    ),
    evidence: <Evidence level={r.evidence} />,
    partners: r.partners.length || r.usesFlytbase ? (
      <>
        <b style={{ fontWeight: 600 }}>{r.partners.length ? r.partners.join(", ") : "FlytBase"}</b>
        {r.partners.length && r.usesFlytbase ? <CellSub>Uses FlytBase</CellSub> : null}
      </>
    ) : (
      <Muted>{W.noPartner}</Muted>
    ),
    linkedin: r.linkedinUrl ? <Ext href={r.linkedinUrl}>LinkedIn</Ext> : <Muted>{W.notFound}</Muted>,
    website: r.website ? <Ext href={r.website}>{host(r.website)}</Ext> : <Muted>{W.notFound}</Muted>,
    account: nested ? (
      <span className={css.child} style={{ paddingLeft: (nested - 1) * 16 }}>
        <i className={css.childMark} aria-hidden="true" />
        <Link href={popupHref(r.id)} scroll={false} style={{ fontWeight: 500, textDecoration: "none" }}>
          {r.name}
        </Link>
      </span>
    ) : undefined,
  });

  const columns: Column<Node>[] = [
    {
      key: "account",
      header: W.columns.account,
      frozen: true,
      width: "320px",
      cell: (n) => {
        const kids = countNodes(n.children);
        const open = isOpen(n.row.id);
        return (
          <NameCell expand={kids ? <ExpandLink href={toggleHref(n.row.id)} open={open}>{W.childButton(kids)}</ExpandLink> : undefined}>
            <Link href={popupHref(n.row.id)} scroll={false} style={{ fontWeight: 500, textDecoration: "none" }}>
              {n.row.name}
            </Link>
          </NameCell>
        );
      },
    },
    ...(["evidence", "partners", "status", "reach", "revenue", "type", "country", "linkedin", "website"] as const).map(
      (key): Column<Node> => ({
        key,
        header: W.columns[key],
        align: key === "revenue" ? "right" : undefined,
        width: key === "status" ? "220px" : key === "reach" ? "80px" : undefined,
        cell: (n) => cells(n.row, 0)[key],
      }),
    ),
  ];
  const subRows = (n: Node): SubRow[] | null =>
    isOpen(n.row.id) ? descendants(n).map((d) => ({ key: d.row.id, cells: cells(d.row, d.depth) })) : null;

  const groups = rows.filter((r) => r.kind === "parent_body").length;
  const countries = [...new Map(rows.filter((r) => r.countryCode).map((r) => [r.countryCode!, r.countryName ?? r.countryCode!])).entries()] // safe: filtered to rows with a country code
    .sort((a, b) => a[1].localeCompare(b[1]));
  const popupId = lp.get("account");

  return (
    <>
      <PageHeader title="Accounts" description={W.description(rows.length, groups)} actions={<ExportCsvLink searchParams={searchParams} />} />
      <SegmentTabs lp={lp} segment="ssp" />
      <FilterBar
        keep={["seg"]}
        selects={[
          { name: "country", label: W.filters.country, options: countries.map(([value, label]) => ({ value, label })) },
          { name: "status", label: W.filters.status, options: [...REVIEW_STATUSES.map((s) => ({ value: s, label: W.statuses[s] ?? s })), { value: "none", label: W.noStatus }] },
          { name: "evidence", label: W.filters.evidence, options: EVIDENCE_LEVELS.map((e) => ({ value: e, label: W.evidence[e] ?? e })) },
        ]}
        search={{ label: W.filters.search, placeholder: W.filters.searchPlaceholder }}
      />
      <DataTable
        caption="SSP accounts"
        rows={top}
        rowKey={(n) => n.row.id}
        columns={columns}
        subRows={subRows}
        minWidth={1480}
        empty={<EmptyState title={W.empty} action={filtered ? <ClearFiltersButton keep={["seg"]} /> : undefined} />}
        foot={<Pager page={lp.page} pageSize={lp.pageSize} total={tree.length} hrefFor={(p) => lp.href({ page: String(p) })} sortNote="Groups first, then A to Z" />}
        howToRead={[...W.howToRead]}
      />
      {popupId ? <SspAccountPopup id={popupId} order={order.map((r) => r.id)} lp={lp} /> : null}
    </>
  );
}

type LP = ReturnType<typeof listParams>;
type Dock = SspRecord["docks"][number];

const ROLE_RANK: Record<string, number> = { operates: 0, trial: 1, sells: 2, resells: 2, writes_about: 3 };
const byRole = <T extends { role: string }>(xs: T[]) => [...xs].sort((a, b) => (ROLE_RANK[a.role] ?? 4) - (ROLE_RANK[b.role] ?? 4));
const djiModel = (d: Dock) => /dock\s?\d/i.exec(d.model)?.[0]?.replace(/dock\s?/i, "Dock ") ?? null;
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** One plain sentence, written by code, about the account's drone work (the popup's status line). */
function droneSentence(r: SspRow, rec: SspRecord | null): string {
  const docks = byRole(rec?.docks ?? []);
  if (r.evidence === "dji") {
    const d = docks.find((x) => /dji/i.test(x.maker)) ?? docks[0];
    const model = d ? djiModel(d) : null;
    const what = model ? `DJI ${model}` : "DJI Docks";
    if (!d || d.role === "operates") return `Runs ${what}.`;
    if (d.role === "trial") return `Has trialled ${what}.`;
    if (d.role === "sells" || d.role === "resells") return `Sells ${what}.`;
    return `Writes about ${what}.`;
  }
  if (r.evidence === "dock") {
    const d = docks.find((x) => x.role !== "writes_about");
    const maker = d && d.maker && d.maker !== "Unknown" ? `a ${d.maker} dock` : "a dock, maker not named";
    if (!d || d.role === "operates") return `Runs ${maker}.`;
    if (d.role === "trial") return `Has trialled ${maker}.`;
    return `Sells ${maker}.`;
  }
  if (r.evidence === "drone") return "Uses drones; no dock found.";
  if (r.evidence === "mention") return "Writes about drones; no drone work of its own found.";
  return "No drone work found on the pages we read.";
}
function partnerSentence(r: SspRow): string {
  if (r.partners.length) return `Works with ${list(r.partners)}${r.usesFlytbase ? " and uses FlytBase" : ""}.`;
  if (r.usesFlytbase) return "Uses FlytBase.";
  return "No link to our partners found.";
}

const TABS = ["docks", "drones", "partners", "company", "people", "sources"] as const;
type Tab = (typeof TABS)[number];

async function SspAccountPopup({ id, order, lp }: { id: string; order: string[]; lp: LP }) {
  const closeHref = lp.href({ account: "", tab: "", page: String(lp.page) });
  const d = await getSspDetail(id);
  if (!d) return null;
  const [profile, claims, extras] = await Promise.all([getCompanyProfile(id), getAccountClaims(id), getSspExtras(id)]);
  const otherFacts = claims.filter((c) => !["service_offered", "client_served", "company_revenue"].includes(c.claimType));
  const r = d.row;
  const rec = d.record;
  const T = W.tabs;
  const at = order.indexOf(id);
  const go = (to: string | undefined) => (to ? lp.href({ account: to, tab: lp.get("tab"), page: String(lp.page) }) : undefined);
  const prev = at > 0 ? order[at - 1] : undefined;
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : undefined;
  const accountHref = (to: string) => lp.href({ account: to, tab: "", page: String(lp.page) });
  const tab: Tab = (TABS as readonly string[]).includes(lp.get("tab")) ? (lp.get("tab") as Tab) : "docks";
  const tabHref = (t: Tab) => lp.href({ account: id, tab: t === "docks" ? "" : t, page: String(lp.page) });

  const docks = byRole(rec?.docks ?? []);
  const drones = byRole(rec?.drone_operations ?? []);
  const software = rec?.software ?? [];
  const revenues = rec ? uniqueRevenue(rec) : [];
  const branches = rec?.structure.regional_bodies ?? [];
  const posts = rec?.linkedin_posts ?? [];
  const counts: Record<Tab, number> = {
    docks: docks.length,
    drones: drones.length,
    partners: (rec?.partners.length ?? 0) + (rec?.other_drone_suppliers.length ?? 0) + software.length,
    company: revenues.length + profile.services.length + profile.customers.length + profile.competitors.length,
    people: d.contacts.length + posts.length + extras.events.length,
    sources: (rec?.pages_checked.opened ?? 0),
  };

  const dockWhat = (x: Dock) => `${x.maker && x.maker !== "Unknown" ? `${x.maker} ` : ""}${x.model || ""}`.replace(/\s+/g, " ").trim() || "Maker not named";
  const reach = reachTierOf(r, (await listSspRows()));
  const props: [string, ReactNode][] = [
    ...(reach ? [[W.reach, <span key="rc" title={W.reachHint[reach]}>{reach}</span>] as [string, ReactNode]] : []),
    [W.columns.evidence, <span key="ev" className={css.evLine}><i className={css.dot} data-lv={r.evidence} aria-hidden="true" />{W.evidence[r.evidence] ?? r.evidence}</span>],
    [W.drawer.docks, docks.length ? <span key="dk">{docks.length} <span className={css.mut}>{list([...new Set(docks.map(dockWhat))].slice(0, 2))}</span></span> : <span className={css.mut}>{W.notFound}</span>],
    [W.drawer.software, software.length ? list([...new Set(software.map((x) => x.name))]) : r.usesFlytbase ? "FlytBase" : <span className={css.mut}>{W.notFound}</span>],
    [W.columns.partners, r.partners.length ? list(r.partners) : <span className={css.mut}>{W.noPartner}</span>],
    [W.columns.revenue, r.revenue ? <span key="rv">{money(r.revenue.amount, r.revenue.currency)}<span className={css.sub}>{[r.revenue.year ? `FY ${r.revenue.year}` : null, r.revenue.scope === "group" ? "group" : null, r.revenue.basis ? W.basisShort[r.revenue.basis] : null].filter(Boolean).join(", ")}</span></span> : <span className={css.mut}>{W.notFound}</span>],
    [W.columns.type, typeWord(r) ?? <span className={css.mut}>{W.notFound}</span>],
    [W.columns.country, r.countryName ?? <span className={css.mut}>{W.notFound}</span>],
    [W.drawer.parent, d.parent ? <Link key="pa" href={accountHref(d.parent.id)} scroll={false}>{d.parent.name}</Link> : rec?.structure.parent ? parentName(rec.structure.parent.name) : <span className={css.mut}>{W.notFound}</span>],
    ...(d.children.length ? [[W.drawer.children, `${d.children.length}`] as [string, ReactNode]] : []),
    ...(rec?.employees ? [[W.drawer.employees, rec.employees.value] as [string, ReactNode]] : []),
    [W.columns.linkedin, r.linkedinUrl ? <Ext key="li" href={r.linkedinUrl}>{rec?.linkedin?.page_name || "LinkedIn"}</Ext> : <span className={css.mut}>{W.notFound}</span>],
    ...(d.crm.length ? [[W.drawer.crm, d.crm.map((c) => [c.kind, c.status].filter((v) => v && v !== "none").join(", ").replace(/_/g, " ")).join("; ")] as [string, ReactNode]] : []),
    [W.notes, <SspNotesField key="nt" accountId={r.id} name={r.name} status={r.status ?? ""} reason={r.reason ?? ""} notes={r.notes ?? ""} />],
  ];

  return (
    <SspPopup
      closeHref={closeHref}
      prevHref={go(prev)}
      nextHref={go(next)}
      position={at >= 0 ? `${at + 1} of ${order.length}` : undefined}
      title={r.name}
      homeHref={r.website}
      status={<SspStatusSmall accountId={r.id} name={r.name} status={r.status ?? ""} reason={r.reason ?? ""} notes={r.notes ?? ""} setLine={statusLine(r, d.setByName)} />}
      actions={
        <>
          <Suspense fallback={null}>
            <AccountOutreachHeaderAction accountId={r.id} />
          </Suspense>
          <Link href={`/accounts/${r.id}`} className={css.pill}>
            {W.drawer.openRecord}
          </Link>
        </>
      }
      meta={
        <>
          <span>{`${droneSentence(r, rec)} ${partnerSentence(r)}`}</span>
          <span className={css.metaSub}>
            {[typeWord(r), r.countryName].filter(Boolean).join(", ")}
            {d.researchedOn ? `. ${W.drawer.researchShort(formatDay(d.researchedOn))}, entered as it is.` : ""}
          </span>
        </>
      }
    >
      <div className={css.rbody}>
        <aside className={css.props} aria-label="Key fields">
          {props.map(([k, v]) => (
            <div key={k} className={css.pr}>
              <span className={css.k}>{k}</span>
              <div>{v}</div>
            </div>
          ))}
        </aside>

        <div className={css.rmain}>
          {d.summary ? (
            <div className={css.box}>
              <p className={css.boxText}>{d.summary}</p>
              <span className={css.sub}>
                <AiMark /> {W.drawer.summary}
              </span>
            </div>
          ) : null}

          <nav className={css.dtabs} aria-label="Account sections">
            {TABS.map((t) => (
              <Link key={t} href={tabHref(t)} scroll={false} className={css.dtab} aria-current={t === tab ? "page" : undefined}>
                {T[t]}
                {counts[t] ? <span className={css.dcount}>{counts[t]}</span> : null}
              </Link>
            ))}
          </nav>

          {tab === "docks" ? (
            docks.length ? (
              <>
                <table className={css.jt}>
                  <thead>
                    <tr>
                      <th style={{ width: 24 }}>#</th>
                      <th>{W.cols.dock}</th>
                      <th>{W.cols.site}</th>
                      <th style={{ width: "16%" }}>{W.cols.role}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {docks.map((x, i) => (
                      <tr key={i}>
                        <td className={css.mut}>{i + 1}</td>
                        <td>
                          <b>{dockWhat(x)}</b>
                        </td>
                        <td>{x.client_or_site || <span className={css.mut}>{W.notStated}</span>}</td>
                        <td>{W.role[x.role] ?? x.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className={css.h3}>{W.latestSources}</div>
                <Timeline items={docks.map((x) => ({ title: dockWhat(x), text: x.status_words, q: x, url: x.source_url, date: x.page_date, tone: /dji/i.test(x.maker) ? "dji" : "dock" }))} />
              </>
            ) : (
              <div className={css.empty}>{W.groups.docks.none}</div>
            )
          ) : null}

          {tab === "drones" ? (
            drones.length ? (
              <Timeline items={drones.map((x) => ({ title: x.summary || (W.kind[x.kind] ?? x.kind), text: [W.kind[x.kind] ?? x.kind, W.role[x.role] ?? x.role, [x.maker, x.model].filter(Boolean).join(" ")].filter(Boolean).join(", "), q: x, url: x.source_url, date: x.page_date, tone: x.role === "writes_about" ? "none" : "drone" }))} />
            ) : (
              <div className={css.empty}>{W.groups.drones.none}</div>
            )
          ) : null}

          {tab === "partners" ? (
            <>
              <div className={css.h3}>{W.drawer.partners}</div>
              {rec?.partners.length ? rec.partners.map((x, i) => <Box key={i} title={x.partner} sub={x.relation} q={x} url={x.source_url} />) : <div className={css.empty}>{W.groups.partners.none}</div>}
              {r.usesFlytbase ? <div className={css.box}><b>FlytBase</b><span className={css.sub}>{W.usesFlytbaseLine}</span></div> : null}
              {software.length ? (
                <>
                  <div className={css.h3}>{W.drawer.software}</div>
                  {software.map((x, i) => <Box key={i} title={x.name} q={x} url={x.source_url} />)}
                </>
              ) : null}
              {rec?.other_drone_suppliers.length ? (
                <>
                  <div className={css.h3}>{W.drawer.otherSuppliers}</div>
                  {rec.other_drone_suppliers.map((x, i) => <Box key={i} title={x.name} sub={x.relation} q={x} url={x.source_url} />)}
                </>
              ) : null}
            </>
          ) : null}

          {tab === "company" ? (
            <>
              <div className={css.h3}>{W.drawer.revenue}</div>
              {revenues.length ? (
                <table className={css.jt}>
                  <thead>
                    <tr>
                      <th>{W.cols.amount}</th>
                      <th>{W.cols.year}</th>
                      <th>{W.cols.scope}</th>
                      <th>{W.cols.source}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {revenues.map((x, i) => (
                      <tr key={i}>
                        <td><b>{money(x.amount, x.currency)}</b></td>
                        <td>{x.year ? `FY ${x.year}` : <span className={css.mut}>{W.notStated}</span>}</td>
                        <td>{x.scope === "group" ? "Group" : "Company"}</td>
                        <td>{x.source_url ? <Ext href={x.source_url}>{W.basis[x.basis] ?? x.basis}</Ext> : W.basis[x.basis] ?? x.basis}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className={css.empty}>{W.groups.size.none}</div>
              )}
              <div className={css.h3}>{CW.title}</div>
              <div className={css.cprops}>
                <div className={css.pr}>
                  <span className={css.k}>{CW.services}</span>
                  <div>{profile.services.length ? <span className={css.chips}>{profile.services.map((x) => <span key={x.claimId} className={css.chip}>{CW.serviceLabels[x.service] ?? x.service}</span>)}</span> : <span className={css.mut}>{CW.servicesNone}</span>}</div>
                </div>
                <div className={css.pr}>
                  <span className={css.k}>{CW.customers}</span>
                  <div className={css.stackList}>{profile.customers.length ? profile.customers.map((c) => <span key={c.claimId}>{c.name}{c.droneService ? <span className={css.mut}> ({CW.droneFor})</span> : null}</span>) : <span className={css.mut}>{CW.customersNone}</span>}</div>
                </div>
                <div className={css.pr}>
                  <span className={css.k}>{CW.competitors}</span>
                  <div className={css.stackList}>{profile.competitors.length ? profile.competitors.map((c) => <span key={c.accountId}><Link href={accountHref(c.accountId)} scroll={false}>{c.name}</Link> <span className={css.mut}>{CW.competitorWhy[c.reason] ?? c.reason}</span></span>) : <span className={css.mut}>{CW.competitorsNone}</span>}</div>
                </div>
              </div>
              {d.children.length || branches.length ? (
                <>
                  <div className={css.h3}>{W.hierarchy}</div>
                  <div className={css.cprops}>
                    {d.children.length ? (
                      <div className={css.pr}>
                        <span className={css.k}>{W.drawer.children}</span>
                        <div className={css.stackList}>{d.children.map((c) => <Link key={c.id} href={accountHref(c.id)} scroll={false}>{c.name}</Link>)}</div>
                      </div>
                    ) : null}
                    {branches.length ? (
                      <div className={css.pr}>
                        <span className={css.k}>{W.drawer.branches}</span>
                        <div className={css.stackList}>{branches.map((x, i) => <span key={i}>{x.source_url ? <Ext href={x.source_url}>{x.name}</Ext> : x.name}{x.place ? <span className={css.mut}> {x.place}</span> : null}</span>)}</div>
                      </div>
                    ) : null}
                  </div>
                </>
              ) : null}
            </>
          ) : null}

          {tab === "people" ? (
            <>
              <div className={css.h3}>{W.drawer.contacts}</div>
              {d.contacts.length ? (
                d.contacts.map((c) => (
                  <div key={c.personId} className={css.box}>
                    <b>
                      <Link href={`/contacts/${c.personId}`}>{c.name}</Link>
                    </b>
                    <span className={css.sub}>{[c.title, c.status && isContactStatus(c.status) ? contactStatusWord(c.status) : null].filter(Boolean).join(", ")}</span>
                  </div>
                ))
              ) : (
                <div className={css.empty}>{W.drawer.noContacts}</div>
              )}
              {posts.length ? (
                <>
                  <div className={css.h3}>{W.drawer.posts}</div>
                  <Timeline items={posts.map((x) => ({ title: x.author || "LinkedIn post", text: "", q: x, url: x.post_url || undefined, date: x.date_shown, tone: "drone" }))} />
                </>
              ) : null}
              {extras.events.length ? (
                <>
                  <div className={css.h3}>{W.drawer.events}</div>
                  <Timeline items={extras.events.map((e) => ({ title: [e.series, e.edition].filter(Boolean).join(" "), text: e.role.replace(/_/g, " "), q: { quote: e.words }, date: e.date ? formatDay(e.date) : "", tone: "none" }))} />
                </>
              ) : null}
            </>
          ) : null}

          {tab === "sources" ? (
            <>
              <div className={css.cprops}>
                <div className={css.pr}><span className={css.k}>{W.method.researched}</span><div>{d.researchedOn ? `${formatDay(d.researchedOn)}. ${W.method.asIs}` : W.drawer.notResearched}</div></div>
                {rec ? <div className={css.pr}><span className={css.k}>{W.method.pages}</span><div>{W.drawer.sourcesLine(rec.pages_checked.opened, rec.pages_checked.read)}</div></div> : null}
                {rec?.pages_checked.websites.length ? <div className={css.pr}><span className={css.k}>{W.method.websites}</span><div>{rec.pages_checked.websites.join(", ")}</div></div> : null}
                {rec?.gaps ? <div className={css.pr}><span className={css.k}>{W.drawer.gaps}</span><div>{rec.gaps}</div></div> : null}
                <div className={css.pr}><span className={css.k}>{W.groups.app.label}</span><div>{`${otherFacts.length} accepted`}{extras.pendingSuggestions ? <>{`, ${extras.pendingSuggestions} AI suggestions waiting. `}<Link href={`/accounts/${r.id}/review`}>{W.drawer.review}</Link></> : null}</div></div>
              </div>
              {rec?.browser_checks.length ? (
                <>
                  <div className={css.h3}>{W.drawer.browser}</div>
                  <Timeline items={rec.browser_checks.map((b) => ({ title: b.found, text: "", q: b, url: b.url, tone: "none" }))} />
                </>
              ) : null}
              {otherFacts.length ? (
                <>
                  <div className={css.h3}>{W.drawer.facts}</div>
                  <Timeline items={otherFacts.map((c) => ({ title: c.sentence, text: `${CONFIDENCE_WORDS[c.confidence as keyof typeof CONFIDENCE_WORDS]?.label ?? c.confidence}${c.when ? `, ${c.when}` : ""}`, q: { quote: c.bestQuote ? c.bestQuote.translation ?? c.bestQuote.quote : "" }, url: c.bestQuote?.sourceUrl, tone: "dock" }))} />
                </>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </SspPopup>
  );
}

type TimelineItem = { title: string; text?: string; q: { quote: string; quote_original?: string }; url?: string; date?: string; tone: "dji" | "dock" | "drone" | "none" };

/** Dock Radar 2's source timeline: a line with one dot per source, date and link, the point, the quote. */
function Timeline({ items }: { items: TimelineItem[] }) {
  const shown = items.slice(0, 6);
  const rest = items.slice(6);
  const row = (x: TimelineItem, i: number) => {
    const when = x.date && !/^no (visible )?date/i.test(x.date) ? x.date : "";
    return (
      <div key={i} className={css.tev} data-tone={x.tone}>
        <div className={css.td}>
          {x.url ? <Ext href={x.url}>{host(x.url)}</Ext> : null}
          {when ? <span>{when}</span> : null}
          {x.q.quote_original ? <span>{W.drawer.translated}</span> : null}
        </div>
        <div className={css.tevl}>
          <b>{x.title}</b>
          {x.text ? <span className={css.mut}> {x.text}</span> : null}
        </div>
        {x.q.quote ? <q className={css.tq}>{x.q.quote}</q> : null}
      </div>
    );
  };
  return (
    <div className={css.tl}>
      {shown.map(row)}
      {rest.length ? (
        <details className={css.tmore}>
          <summary>{W.drawer.showMore(rest.length)}</summary>
          {rest.map((x, i) => row(x, i + 6))}
        </details>
      ) : null}
    </div>
  );
}

/** Dock Radar 2's box: a name, one muted line, the quote and its source. */
function Box({ title, sub, q, url }: { title: string; sub?: string; q: { quote: string; quote_original?: string }; url?: string }) {
  return (
    <div className={css.box}>
      <b>{title}</b>
      {sub ? <span className={css.sub}>{sub}</span> : null}
      {q.quote ? <q className={css.tq}>{q.quote}</q> : null}
      {url ? <span className={css.sub}><Ext href={url}>{host(url)}</Ext>{q.quote_original ? ` ${W.drawer.translated}` : ""}</span> : null}
    </div>
  );
}

/** The parent's name as the company's site gives it, without the ownership note that may follow in brackets. */
const parentName = (name: string) => name.split(/\s\(|;/)[0]!.trim(); // safe: split always returns at least one part
/** Revenue figures, one per amount, year and scope (the research and the app's own fact can hold the same figure). */
const uniqueRevenue = (rec: SspRecord) => {
  const seen = new Set<string>();
  return rec.revenue.filter((x) => {
    const k = `${Math.round(x.amount)}|${x.currency}|${x.year ?? ""}|${x.scope}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};



