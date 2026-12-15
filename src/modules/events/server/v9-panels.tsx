import "server-only";
import Link from "next/link";
import type { ReactNode } from "react";
import { FilterBar, listParams, PageHeader, Tabs } from "@/shared/kit";
import { countryName, getScopeCountry } from "@/shared/shell/scope";
import { EVENTS_V8_WORDS, EVENTS_V9_WORDS as W } from "@/shared/ui/words-v8-events";
import { ATTENDANCE_RANK } from "../rules/attendance";
import { PRIORITY_RANK, type EventPriority } from "../rules/priority";
import { dateRange, parseSegment } from "../rules/v8";
import type { EventSegment } from "../rules/vocab";
import { AddEventButton } from "../ui/v7-forms";
import { AttendanceSelect, DialogButton } from "../ui/v9-controls";
import st from "../ui/events-v9.module.css";
import { EventsPanel } from "./v8-panels";
import { OverviewView } from "./v9-overview";
import { listPriorityPartners, type EditionPartnerRow, type PriorityPartnerSummary } from "@/modules/partners/server";
import { editionTitle } from "../rules/format";
import { filterRows, getEventsBoard, searchSeries, type EditionWhen, type EventRow, type EventsBoard, type SeriesHit } from "./v9-queries";

/**
 * /events (boards V12 Overview, V13 By partner, V15 All events; S-local-91): segment All / DFR / SSP (`?seg=`),
 * views Overview (default) / By partner (`?view=partners`) / All events (`?view=all`). The S-local-60 views
 * List / Calendar / Series still answer at `?view=list|calendar|series`.
 */
type SearchParams = Record<string, string | string[] | undefined>;
const VIEWS = ["overview", "partners", "all"] as const;
type View = (typeof VIEWS)[number];
const LEGACY = ["list", "calendar", "series"];

const place = (r: Pick<EventRow, "city" | "countryCode">) => [r.city, countryName(r.countryCode)].filter(Boolean).join(", ");
const daysUntil = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export function SegmentTagsV9({ segments }: { segments: readonly EventSegment[] }) {
  // S-local-106 (owner, 20 Nov 2026): no DFR or SSP account present (and none set by hand) → no tag.
  if (segments.length === 0) return null;
  return (
    <span className={st.tags}>
      {segments.includes("dfr") ? (
        <span className={st.tag} data-seg="dfr">
          DFR
        </span>
      ) : null}
      {segments.includes("ssp") ? (
        <span className={st.tag} data-seg="ssp">
          SSP
        </span>
      ) : null}
    </span>
  );
}

export function PriorityMark({ p }: { p: EventPriority }) {
  return (
    <span className={st.pr} data-p={p}>
      {W.priority[p]}
    </span>
  );
}

/** Ongoing / In N days chip. */
export function WhenChip({ row, today }: { row: Pick<EventRow, "start" | "end">; today: string }) {
  const ongoing = row.start <= today && today <= row.end;
  const n = daysUntil(today, row.start);
  return (
    <span className={st.chip} data-when={ongoing ? "now" : n <= 7 ? "soon" : "later"}>
      {ongoing ? W.ongoing : W.inDays(n)}
    </span>
  );
}

export function PartnerPill({ p }: { p: EventRow["partners"][number] }) {
  return (
    <Link href={`/partners/${p.partnerId}`} className={st.pchip} data-priority={p.isPriority ? "yes" : undefined}>
      {p.name}
    </Link>
  );
}

export async function EventsV9Panel({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const lp = listParams("/events", sp);
  const rawView = lp.get("view");
  if (LEGACY.includes(rawView)) return <EventsPanel searchParams={Promise.resolve(sp)} />;
  const view: View = (VIEWS as readonly string[]).includes(rawView) ? (rawView as View) : "overview";
  const scope = await getScopeCountry();
  const segment = parseSegment(lp.get("seg"));
  const board = await getEventsBoard(scope);
  const q = lp.get("q") || null;
  const rows = filterRows(board.rows, { scope, segment, q: view === "all" ? q : null });

  const keepSeg = segment ? `?seg=${segment}` : "";
  const viewItems = [
    { label: W.views.overview, href: `/events${keepSeg}` },
    { label: W.views.partners, href: `/events?view=partners${segment ? `&seg=${segment}` : ""}` },
    // Owner, 10 Dec 2026: All events opens the All events section on the Overview (the older list stays at ?view=all for search).
    { label: W.views.all, href: `/events${keepSeg}#all-events` },
  ];
  const viewActive = viewItems[VIEWS.indexOf(view)]?.href ?? "";

  // S-local-94: All events › Companies › Closed to companies shows the series closed to companies instead of the list.
  const showClosed = view === "all" && lp.get("companies") === "closed";
  const undatedRows = view === "all" && !showClosed ? filterRows(board.undatedRows, { scope, segment, q }) : [];
  const allRows = showClosed ? filterRows(board.closedRows, { scope, segment, q }) : rows;
  // Owner, 20 Nov 2026: a search also finds series with no edition in the next 12 months (past only, or later).
  const seriesHits =
    view === "all" && q && !showClosed ? searchSeries(board.seriesIndex, q, new Set([...allRows, ...undatedRows].map((r) => r.seriesId)), segment) : [];
  // Partners whose name matches the search, from the events in the lists (each links to its partner page).
  const nq = q ? q.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim() : "";
  const partnerHits = new Map<string, EditionPartnerRow>();
  if (view === "all" && nq)
    for (const r of [...board.rows, ...board.undatedRows, ...board.closedRows])
      for (const p of r.partners) if (p.name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().includes(nq)) partnerHits.set(p.partnerId, p);
  const keepHidden = (["seg", ...(view === "all" ? ["priority", "partners", "companies", "sort"] : [])] as const)
    .map((k) => [k, lp.get(k)] as const)
    .filter(([, v]) => v);
  const body =
    view === "partners" ? <ByPartnerView board={board} rows={rows} priorityList={await listPriorityPartners()} />
    : view === "all" ? <AllEventsView rows={allRows} undatedRows={undatedRows} seriesHits={seriesHits} today={board.today} lp={lp} />
    : <OverviewView board={board} rows={rows} undatedRows={filterRows(board.undatedRows, { scope, segment, q: null })} />;

  return (
    <div className={st.page}>
      <PageHeader title="Industry Events" actions={<AddEventButton />} />
      <div className={st.switches}>
        <Tabs label={W.viewsLabel} items={viewItems} active={viewActive} />
        {/* Owner, 19 Nov 2026: one search for an event or a partner, on every tab; results open in All events. */}
        <div className={st.toolsRight}>
        <form role="search" action="/events" method="get" className={st.search}>
          <input type="hidden" name="view" value="all" />
          {keepHidden.map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <label className={st.visuallyHidden} htmlFor="events-search">
            {W.search.label}
          </label>
          <input id="events-search" className={st.searchInput} type="search" name="q" defaultValue={q ?? ""} placeholder={W.search.placeholder} autoComplete="off" />
          <button type="submit" className={st.searchBtn}>
            {W.search.button}
          </button>
        </form>
        </div>
      </div>
      {view === "all" && q ? (
        <div className={st.searchHits}>
          <span className={st.small}>{W.search.results(q)}</span>
          {partnerHits.size ? (
            <span className={st.tags}>
              <span className={st.small}>{W.search.partners}</span>
              {[...partnerHits.values()].map((p) => (
                <PartnerPill key={p.partnerId} p={p} />
              ))}
            </span>
          ) : null}
          <Link className={`${st.link} ${st.small}`} href={`/events?view=all${segment ? `&seg=${segment}` : ""}`}>
            {W.search.clear}
          </Link>
        </div>
      ) : null}
      {body}
    </div>
  );
}

/* ---------------- All events (V15_EventsAll) ---------------- */

const SORTS = ["prio", "att", "date"] as const;
type Sort = (typeof SORTS)[number];

function AllEventsView({
  rows: all,
  undatedRows,
  seriesHits,
  today,
  lp,
}: {
  rows: EventRow[];
  undatedRows: EventRow[];
  seriesHits: SeriesHit[];
  today: string;
  lp: ReturnType<typeof listParams>;
}) {
  const sort: Sort = (SORTS as readonly string[]).includes(lp.get("sort")) ? (lp.get("sort") as Sort) : "prio";
  const pf = lp.get("priority");
  const partnersF = lp.get("partners");
  const keep = (r: EventRow) => (!pf || r.priority === pf) && (partnersF === "with" ? r.partners.length > 0 : partnersF === "none" ? r.partners.length === 0 : true);
  const rows = all.filter(keep);
  const byDate = (a: EventRow, b: EventRow) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title);
  const byPrio = (a: EventRow, b: EventRow) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  // Owner, 19 Nov 2026: inside each priority band, dated events follow the No date yet order: scale (attendees), partners
  // attending, target accounts (Tier 1–2), all accounts; then the date.
  const byStrength = (a: EventRow, b: EventRow) =>
    (b.scale?.attendees ?? 0) - (a.scale?.attendees ?? 0) || b.partners.length - a.partners.length || b.targetAccounts - a.targetAccounts || b.accounts - a.accounts;
  // Owner, 19 Nov 2026: "no date yet show the series names not the editions": one row per series, its earliest undated edition.
  // Sorted (owner, 19 Nov 2026: "scale should be the first thing sorting them after priority then the partner + account
  // number"): priority, attendees (largest first, none last), partners attending, target accounts (Tier 1–2), all accounts.
  const noDateBySeries = new Map<string, EventRow>();
  for (const r of undatedRows.filter(keep)) {
    const prev = noDateBySeries.get(r.seriesId);
    if (!prev || (r.year ?? 0) < (prev.year ?? 0)) noDateBySeries.set(r.seriesId, r);
  }
  const noDate = [...noDateBySeries.values()].sort((a, b) => byPrio(a, b) || byStrength(a, b) || a.seriesName.localeCompare(b.seriesName));
  const sorted = [...rows].sort(
    sort === "att" ? (a, b) => ATTENDANCE_RANK[a.attendance] - ATTENDANCE_RANK[b.attendance] || byPrio(a, b) || byDate(a, b)
    : sort === "date" ? byDate
    : (a, b) => byPrio(a, b) || byStrength(a, b) || byDate(a, b),
  );
  const sortItems = SORTS.map((s) => ({ label: W.allPage.sort[s], href: lp.href({ sort: s === "prio" ? null : s }) }));
  const sortActive = sortItems[SORTS.indexOf(sort)]?.href ?? "";

  const row = (r: EventRow, asSeries = false) => (
    <tr key={r.id}>
      <td>
        {sort !== "prio" || !r.start ? (
          <span style={{ marginRight: 8 }}>
            <PriorityMark p={r.priority} />
          </span>
        ) : null}
        <Link className={st.evName} href={asSeries ? `/events/series/${r.seriesId}` : `/events/${r.id}`}>
          {asSeries ? r.seriesName : r.title}
        </Link>
        {r.closedToCompanies ? (
          <span className={st.closedTag} style={{ marginLeft: 8 }}>
            {W.closed.tag}
          </span>
        ) : null}
        <div className={st.small}>{place(r)}</div>
      </td>
      <td>
        <AttendanceSelect editionId={r.id} value={r.attendance} label={`${W.attendance}, ${r.title}`} />
      </td>
      <td>
        {r.scale ? (
          <span className={st.cellStack}>
            <a className={st.link} href={r.scale.url} target="_blank" rel="noreferrer noopener" title={W.allPage.scaleSource}>
              {r.scale.text}
            </a>
            {r.scale.year ? <span className={st.small}>{W.allPage.scaleYear(r.scale.year)}</span> : null}
            {r.scale.pending ? <span className={st.small}>{W.allPage.scalePending}</span> : null}
          </span>
        ) : (
          <span className={st.faint}>{W.allPage.notFound}</span>
        )}
      </td>
      {/* Owner, 20 Nov 2026: "the upcoming edition data and if not present, then prev edition data as evidence that they were present there". */}
      <td>
        {(() => {
          const fromLast = !r.partners.length && !!r.lastEdition?.partners.length;
          const shown = fromLast ? (r.lastEdition?.partners ?? []) : r.partners;
          return shown.length ? (
            <div className={st.pstacks}>
              {shown.map((p) => (
                <span key={p.partnerId} className={st.pstack}>
                  <PartnerPill p={p} />
                  <span className={st.small}>{p.isPriority ? W.allPage.priorityPartner : W.allPage.partner}</span>
                </span>
              ))}
              {fromLast ? <span className={st.small}>{W.allPage.fromEdition(r.lastEdition?.year ?? null)}</span> : null}
            </div>
          ) : (
            <span className={st.faint}>{W.allPage.noneFound}</span>
          );
        })()}
      </td>
      {/* Owner, 19 Nov 2026: the priority list counts Tier 1–2 accounts attending; every account in the app is the small line. */}
      {(() => {
        // No accounts found yet at this edition: the last edition's, labelled with its year.
        const fromLast = !r.accounts && !!r.lastEdition?.accounts;
        const tier = fromLast ? (r.lastEdition?.targetAccounts ?? 0) : r.targetAccounts;
        const all = fromLast ? (r.lastEdition?.accounts ?? 0) : r.accounts;
        const secura = fromLast ? (r.lastEdition?.securaCrm ?? 0) : r.securaCrm;
        return (
          <td className={`${st.bigNum}${tier ? "" : ` ${st.zero}`}`}>
            {tier}
            {all > tier ? <div className={st.small}>{W.allPage.accountsInAll(all)}</div> : null}
            {/* S-local-115 (owner, 24 Nov 2026): our FlytForce accounts tagged Secura among them. */}
            {secura ? <div className={st.small}>{W.allPage.securaCrm(secura)}</div> : null}
            {fromLast ? (
              <div className={st.small}>{W.allPage.fromEdition(r.lastEdition?.year ?? null)}</div>
            ) : r.lastEdition ? (
              <div className={st.small}>{W.allPage.lastAccounts(r.lastEdition.targetAccounts, r.lastEdition.accounts)}</div>
            ) : null}
          </td>
        );
      })()}
      {/* Owner, 20 Nov 2026: Milestone or Genetec at this edition, and at the last one. */}
      <td>
        {(() => {
          const now = r.partners.filter((p) => p.isPriority).map((p) => p.name);
          const before = r.lastEdition?.priorityPartners ?? [];
          return now.length || before.length ? (
            <span className={st.cellStack}>
              <span>{now.length ? now.join(", ") : before.join(", ")}</span>
              {now.length ? (r.lastEdition ? <span className={st.small}>{W.allPage.lastPriority(before)}</span> : null) : <span className={st.small}>{W.allPage.fromEdition(r.lastEdition?.year ?? null)}</span>}
            </span>
          ) : (
            <span className={st.faint}>{W.allPage.noneFound}</span>
          );
        })()}
      </td>
      {/* S-local-105: agenda sessions about drones (this edition; the last one in the small line). */}
      {(() => {
        const fromLast = !r.droneSessions && !!r.lastEdition?.droneSessions;
        const n = fromLast ? (r.lastEdition?.droneSessions ?? 0) : r.droneSessions;
        return (
          <td className={`${st.bigNum}${n ? "" : ` ${st.zero}`}`}>
            {n}
            {r.droneSessions ? null : <div className={st.small}>{W.allPage.programmeState[r.programme === "checked" ? "no_sessions" : r.programme]}</div>}
            {fromLast ? (
              <div className={st.small}>{W.allPage.fromEdition(r.lastEdition?.year ?? null)}</div>
            ) : r.lastEdition?.droneSessions ? (
              <div className={st.small}>{W.allPage.lastSessions(r.lastEdition.droneSessions)}</div>
            ) : null}
          </td>
        );
      })()}
      <td className={st.num} style={{ whiteSpace: "nowrap" }}>
        {r.start ? (
          dateRange(r.start, r.end)
        ) : r.year && r.year <= Number(today.slice(0, 4)) ? (
          <span className={st.muted}>{W.allPage.datesNotFound(r.year)}</span>
        ) : r.year ? (
          <span className={st.muted}>{W.byPriority.expected(r.year)}</span>
        ) : (
          <span className={st.faint}>{W.allPage.notFound}</span>
        )}
      </td>
      {/* Owner, 20 Nov 2026: "date of the last and the next edition that we need 100%". */}
      <td className={st.num} style={{ whiteSpace: "nowrap" }}>
        {r.lastEdition?.start ? (
          <Link className={st.link} href={`/events/${r.lastEdition.id}`}>
            {dateRange(r.lastEdition.start, r.lastEdition.end)}
          </Link>
        ) : r.lastEdition?.year ? (
          <span className={st.muted}>{W.allPage.datesNotFound(r.lastEdition.year)}</span>
        ) : (
          <span className={st.faint}>{W.allPage.notFound}</span>
        )}
      </td>
    </tr>
  );

  const bodyRows: ReactNode[] = [];
  if (sort === "prio") {
    for (const p of ["high", "medium", "low"] as const) {
      const g = sorted.filter((r) => r.priority === p);
      if (!g.length) continue;
      bodyRows.push(
        <tr key={`band-${p}`} className={st.band}>
          <td colSpan={9}>
            <span className={st.bandLabel}>
              <PriorityMark p={p} />
              <span className={st.small}>{W.events(g.length)}</span>
            </span>
          </td>
        </tr>,
      );
      bodyRows.push(...g.map((r) => row(r)));
    }
  } else bodyRows.push(...sorted.map((r) => row(r)));
  const head = (
    <thead>
      <tr>
        <th>{W.allPage.cols.event}</th>
        <th>{W.allPage.cols.attendance}</th>
        <th>{W.allPage.cols.scale}</th>
        <th>{W.allPage.cols.partners}</th>
        <th className={st.right}>{W.allPage.cols.accounts}</th>
        <th>{W.allPage.cols.priorityPartners}</th>
        <th className={st.right}>{W.allPage.cols.droneSessions}</th>
        <th>{W.allPage.cols.date}</th>
        <th>{W.allPage.cols.lastEdition}</th>
      </tr>
    </thead>
  );

  return (
    <>
      <FilterBar
        selects={[
          { name: "priority", label: W.allPage.filters.priority, options: (["high", "medium", "low"] as const).map((p) => ({ value: p, label: W.priority[p] })) },
          { name: "partners", label: W.allPage.filters.partners, options: [{ value: "with", label: W.allPage.filters.atLeastOne }, { value: "none", label: W.allPage.filters.none }] },
          { name: "companies", label: W.closed.filter, options: [{ value: "closed", label: W.closed.option }] },
        ]}
        keep={["view", "seg", "sort", "q"]}
      />
      <section className={`${st.card} ${st.flush}`} aria-label={W.allPage.title}>
        <div className={st.cardHead}>
          <div className={st.secText}>
            <h2 className={st.h2}>
              {W.allPage.title}
              <span className={st.count}>{sorted.length}</span>
            </h2>
            <span className={st.small}>
              {W.allPage.hint(
                sorted.filter((r) => r.partners.length).length,
                sorted.length,
                sorted.filter((r) => r.attendance !== "none").length,
              )}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--s3)", flexWrap: "wrap" }}>
            <span className={st.small}>{W.allPage.sortBy}</span>
            <Tabs label={W.allPage.sortBy} items={sortItems} active={sortActive} />
          </div>
        </div>
        {sorted.length ? (
          <div className={st.tableWrap}>
            <table className={`${st.table} ${st.allTable}`} style={{ minWidth: 1480 }}>
              {head}
              <tbody>{bodyRows}</tbody>
            </table>
          </div>
        ) : noDate.length || seriesHits.length ? null : (
          <p className={st.small} style={{ padding: "0 24px 16px", margin: 0 }}>
            {W.allPage.empty}
          </p>
        )}
        {noDate.length ? (
          /* Owner, 19 Nov 2026: editions with only a year sit in their own bar, collapsed until opened. */
          <details id="undated" className={st.undated}>
            <summary>
              <span className={st.mono}>{W.byPriority.noDate}</span>
              <span className={st.small}>{W.allPage.seriesCount(noDate.length)}</span>
            </summary>
            <div className={st.tableWrap}>
              <table className={`${st.table} ${st.allTable}`} style={{ minWidth: 1480 }}>
                {head}
                <tbody>{noDate.map((r) => row(r, true))}</tbody>
              </table>
            </div>
          </details>
        ) : null}
      </section>
      {seriesHits.length ? <SeriesHitsCard hits={seriesHits} today={today} /> : null}
    </>
  );
}

/** One edition's dates, linked to its page; a year alone when the dates are not saved. */
function EditionWhenCell({ e, today }: { e: EditionWhen | null; today: string }) {
  if (!e) return <span className={st.faint}>{W.allPage.notFound}</span>;
  return (
    <Link className={st.link} href={`/events/${e.id}`}>
      {e.start ? dateRange(e.start, e.end) : e.year && e.year <= Number(today.slice(0, 4)) ? W.allPage.datesNotFound(e.year) : e.year ? W.byPriority.expected(e.year) : W.allPage.notFound}
    </Link>
  );
}

/** Search results: series with no edition in the next 12 months (owner, 20 Nov 2026). */
function SeriesHitsCard({ hits, today }: { hits: SeriesHit[]; today: string }) {
  return (
    <section className={`${st.card} ${st.flush}`} aria-label={W.search.seriesTitle}>
      <div className={st.cardHead}>
        <div className={st.secText}>
          <h2 className={st.h2}>
            {W.search.seriesTitle}
            <span className={st.count}>{hits.length}</span>
          </h2>
          <span className={st.small}>{W.search.seriesHint}</span>
        </div>
      </div>
      <div className={st.tableWrap}>
        <table className={st.table}>
          <thead>
            <tr>
              <th>{EVENTS_V8_WORDS.seriesCol.series}</th>
              <th>{EVENTS_V8_WORDS.seriesCol.last}</th>
              <th>{EVENTS_V8_WORDS.seriesCol.next}</th>
            </tr>
          </thead>
          <tbody>
            {hits.map((h) => (
              <tr key={h.seriesId}>
                <td>
                  <Link className={st.evName} href={`/events/series/${h.seriesId}`}>
                    {h.name}
                  </Link>
                  {h.closedToCompanies ? (
                    <span className={st.closedTag} style={{ marginLeft: 8 }}>
                      {W.closed.tag}
                    </span>
                  ) : null}
                  <div className={st.small}>{place(h)}</div>
                </td>
                <td className={st.num} style={{ whiteSpace: "nowrap" }}>
                  <EditionWhenCell e={h.last} today={today} />
                </td>
                <td className={st.num} style={{ whiteSpace: "nowrap" }}>
                  <EditionWhenCell e={h.next} today={today} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ---------------- By partner (V13_EventsByPartner) ---------------- */

type PartnerAgg = { partnerId: string; name: string; isPriority: boolean; events: EventRow[] };

function EventTile({ r, today, note = null }: { r: EventRow; today: string; note?: string | null }) {
  return (
    <div className={st.et}>
      <div className={st.etTop}>
        <WhenChip row={r} today={today} />
        <PriorityMark p={r.priority} />
      </div>
      <div className={st.etName}>
        <Link className={st.link} href={`/events/${r.id}`}>
          {r.title}
        </Link>
      </div>
      <div className={st.small}>{[dateRange(r.start, r.end), place(r)].filter(Boolean).join(", ")}</div>
      {r.segments.length ? <SegmentTagsV9 segments={r.segments} /> : null}
      <span className={st.etAcc}>{r.accounts ? W.accountsN(r.accounts) : ""}</span>
      {note ? <span className={st.small}>{note}</span> : null}
    </div>
  );
}

function ByPartnerView({ board, rows, priorityList }: { board: EventsBoard; rows: EventRow[]; priorityList: PriorityPartnerSummary[] }) {
  const today = board.today;
  const map = new Map<string, PartnerAgg>();
  for (const r of rows) for (const p of r.partners) {
    const a = map.get(p.partnerId) ?? { partnerId: p.partnerId, name: p.name, isPriority: p.isPriority, events: [] };
    a.events.push(r);
    map.set(p.partnerId, a);
  }
  const partners = [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  // Owner, 23 Nov 2026: every partner on the priority list shows, also when none of its events is in the next 12 months.
  // An upcoming edition counts for a priority partner when the partner is recorded at it or at any earlier edition of the
  // same event (marked "Attended an earlier edition").
  const priorityCards = priorityList.map((p) => ({
    p,
    events: rows.filter((r) => r.partners.some((x) => x.partnerId === p.id) || p.seriesIds.includes(r.seriesId)),
  }));
  const withUpcoming = priorityCards
    .filter((c) => c.events.length)
    .map((c) => ({ partnerId: c.p.id, name: c.p.name, isPriority: true, events: c.events, securaCrm: c.p.securaCrm }));
  // Their next edition beyond the 12-month lists (e.g. a 2028 edition), from the series index.
  const laterOf = (ids: string[]) =>
    board.seriesIndex
      .filter((h) => h.next && ids.includes(h.seriesId))
      .sort((a, b) => (a.next?.start || `${a.next?.year ?? 9999}`).localeCompare(b.next?.start || `${b.next?.year ?? 9999}`));
  const noUpcoming = priorityCards.filter((c) => !c.events.length).map((c) => ({ ...c.p, later: laterOf(c.p.seriesIds) }));
  const earlierOnly = (r: EventRow, partnerId: string) => !r.partners.some((x) => x.partnerId === partnerId);
  const others = partners.filter((p) => !p.isPriority);

  return (
    <>
      <section id="priority" aria-label={W.partnersPage.priorityTitle} style={{ display: "flex", flexDirection: "column", gap: "var(--s4)" }}>
        <div className={st.sec}>
          <div className={st.secText}>
            <h2 className={st.h2}>
              {W.partnersPage.priorityTitle}
              <span className={st.count}>{withUpcoming.length + noUpcoming.length}</span>
            </h2>
            <span className={st.small}>{W.partnersPage.prioritySub}</span>
          </div>
        </div>
        {withUpcoming.length + noUpcoming.length ? (
          // Owner, 10 Dec 2026 (canvas "Events page UI"): a packed bento. A card is the partner's name and its events, one
          // row each (a partner with 5+ events takes two columns, 4 events); smaller cards rise into the gaps.
          <div className={st.pbento}>
            {withUpcoming.map((p) => {
              const evs = [...p.events].sort((a, b) => a.start.localeCompare(b.start));
              const wide = evs.length >= 5;
              const shown = evs.slice(0, wide ? 4 : 3);
              const rows = 1 + (wide ? Math.ceil(shown.length / 2) : shown.length);
              const tile = (r: EventRow) => <EventTile key={r.id} r={r} today={today} note={earlierOnly(r, p.partnerId) ? W.partnersPage.earlierEdition : null} />;
              return (
                <article key={p.partnerId} className={st.pcB} style={{ gridColumn: `span ${wide ? 2 : 1}`, gridRow: `span ${rows}` }} data-wide={wide ? "yes" : undefined}>
                  <div className={st.pcBHead}>
                    <Link className={st.pcName} href={`/partners/${p.partnerId}`}>
                      {p.name}
                    </Link>
                    {evs.length > shown.length ? (
                      <DialogButton trigger={W.partnersPage.more(evs.length - shown.length)} triggerClass={st.moreBtn} title={p.name} sub={W.partnersPage.popupSub(evs.length, evs.filter((e) => e.priority === "high").length)}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{evs.map(tile)}</div>
                      </DialogButton>
                    ) : null}
                  </div>
                  {shown.map(tile)}
                </article>
              );
            })}
            {noUpcoming.map((p) => (
              <article key={p.id} className={st.pcB} style={{ gridRow: "span 2" }}>
                <div className={st.pcBHead}>
                  <Link className={st.pcName} href={`/partners/${p.id}`}>
                    {p.name}
                  </Link>
                </div>
                <div className={st.pcBNone}>
                  {p.later.length ? (
                    p.later.map((h) => (
                      <span key={h.seriesId} className={st.small}>
                        {W.allPage.cols.date}:{" "}
                        <Link className={st.link} href={`/events/${h.next?.id ?? ""}`}>
                          {h.name} {h.next?.year ?? ""}
                        </Link>
                        {h.next?.start ? `, ${dateRange(h.next.start, h.next.end)}` : ""} ({W.partnersPage.earlierEdition.toLowerCase()})
                      </span>
                    ))
                  ) : (
                    <span className={st.small}>{W.partnersPage.noUpcoming}</span>
                  )}
                  {p.last ? (
                    <span className={st.small}>
                      {W.allPage.cols.lastEdition}:{" "}
                      <Link className={st.link} href={`/events/${p.last.editionId}`}>
                        {editionTitle(p.last.seriesName, p.last.editionLabel, p.last.seriesNameOriginal ?? null)}
                      </Link>
                    </span>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className={st.small}>{W.partnersPage.priorityEmpty}</p>
        )}
      </section>

      <section className={`${st.card} ${st.flush}`} aria-label={W.partnersPage.othersTitle}>
        <div className={st.cardHead}>
          <div className={st.secText}>
            <h2 className={st.h2}>
              {W.partnersPage.othersTitle}
              <span className={st.count}>{others.length}</span>
            </h2>
            <span className={st.small}>{W.partnersPage.othersSub}</span>
          </div>
        </div>
        <div className={st.tableWrap}>
          <table className={st.table} style={{ minWidth: 980 }}>
            <thead>
              <tr>
                <th>{W.partnersPage.cols.partner}</th>
                <th>{W.partnersPage.cols.when}</th>
                <th>{W.partnersPage.cols.event}</th>
                <th>{W.partnersPage.cols.priority}</th>
                <th>{W.partnersPage.cols.why}</th>
              </tr>
            </thead>
            <tbody>
              {others.flatMap((p) =>
                [...p.events]
                  .sort((a, b) => a.start.localeCompare(b.start))
                  .map((r) => (
                    <tr key={`${p.partnerId}-${r.id}`}>
                      <td>
                        <Link className={st.evName} href={`/partners/${p.partnerId}`}>
                          {p.name}
                        </Link>
                      </td>
                      <td>
                        <div className={st.num} style={{ whiteSpace: "nowrap" }}>
                          {dateRange(r.start, r.end)}
                        </div>
                        <WhenChip row={r} today={today} />
                      </td>
                      <td>
                        <Link className={st.evName} href={`/events/${r.id}`}>
                          {r.title}
                        </Link>
                        <div className={st.sub}>
                          <span className={st.small}>{place(r)}</span>
                          <SegmentTagsV9 segments={r.segments} />
                        </div>
                      </td>
                      <td>
                        <PriorityMark p={r.priority} />
                      </td>
                      <td>{W.reason[r.reason]}</td>
                    </tr>
                  )),
              )}
            </tbody>
          </table>
        </div>
      </section>

    </>
  );
}
