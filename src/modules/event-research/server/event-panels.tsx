import "server-only";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/shared/auth/session";
import { Button, CountryFlag, EmptyState, Input, PageHeader, Small, Stack, Tabs, TextLink } from "@/shared/kit";
import { costTotal } from "../rules/costs";
import { daysLabel, daysUntil, monthOf, todayIso } from "../rules/dates";
import { formatDateTime, type FieldDef } from "../rules/fields";
import { ACCOUNT_TYPES, buildColumns, emptyIndustryText, groupOf, industrySplit, matchesSearch, techOrder, droneOrder, placeEvent, shownLevel, splitWords, type ChipColumn, type EventColumns, type SummaryRow } from "../rules/groups";
import { EditableCell, SuggestionLine } from "../ui/editable-cell";
import { AddNoteForm, AddSignalForm, AddSourceForm, RemoveButton, UploadDeck } from "../ui/event-page-forms";
import s from "../ui/event-views.module.css";
import { IndustryBoard, type BoardEvent } from "../ui/industry-board";
import { IndustrySelect } from "../ui/industry-select";
import { PriorityControls } from "../ui/priority-controls";
import { ScrollMemory, TrailCrumbs } from "../ui/trail";
import { YearByGeography } from "../ui/year-by-geography";
import { cityOfPlace, geoPeople, monthDay, type GeoEvent } from "../rules/geography";
import { eventsDbConfigured } from "./client";
import { getEventOverview, getEventPageData, type AttendanceRow } from "./overview-queries";
import { EventResearchListPanel, EventResearchRecordPanel } from "./panels";
import { describeEventsDb, listRecords } from "./queries";
import type { RecordRow } from "./types";

const BASE = "/event-research";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const val = (row: RecordRow, field: string): unknown => (row as Record<string, unknown>)[field];
const text = (row: RecordRow, field: string): string | null => {
  const v = val(row, field);
  return typeof v === "string" && v.trim() !== "" ? v : null;
};

type HomeParams = { tab?: string; object?: string; view?: string; q?: string; sort?: string; dir?: string; page?: string; rel?: string; show?: string; pri?: string; dk?: string };
type Show = "priority" | "all";

/** The address of a view with its search and toggle, as the trail and the scroll memory key it. */
function homeHref(sp: HomeParams, tab: "list" | "geo" | "venn" | "table"): string {
  const u = new URLSearchParams();
  if (tab === "venn") u.set("tab", "venn");
  if (tab === "geo") {
    u.set("tab", "geo");
    if (sp.pri === "1") u.set("pri", "1");
    if (sp.dk) u.set("dk", sp.dk);
  }
  if (tab === "table") {
    u.set("tab", "table");
    for (const k of ["object", "view", "sort", "dir", "page", "rel"] as const) if (sp[k]) u.set(k, sp[k] as string);
  }
  if (tab === "list" && sp.show === "all") u.set("show", "all");
  if (sp.q?.trim()) u.set("q", sp.q.trim());
  const qs = u.toString();
  return qs ? `${BASE}?${qs}` : BASE;
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
/** A country as a name: ISO-2 codes become their English name, anything else is kept as written. */
function countryName(v: string | null): string | null {
  if (!v) return null;
  if (/^[A-Za-z]{2}$/.test(v.trim())) {
    try {
      return regionNames.of(v.trim().toUpperCase()) ?? v;
    } catch {
      return v;
    }
  }
  return v.trim();
}

/** Year by geography's events (LOGIC.md §1), from Event and the attendance summary. */
function geoEvents(events: RecordRow[], byEvent: Map<string, SummaryRow[]>): GeoEvent[] {
  return events.map((e) => {
    return {
      id: e.id,
      name: e.name?.trim() || "No name",
      dates: text(e, "dates_2027"),
      ...monthDay(text(e, "start_date")),
      city: cityOfPlace(text(e, "place")),
      country: countryName(text(e, "country")) ?? "Country not set",
      region: text(e, "region") ?? "Region not set",
      priority: val(e, "priority") === true,
      level: shownLevel(val(e, "priority") === true, text(e, "decision")),
      ...geoPeople(byEvent.get(e.id) ?? []),
    };
  });
}

/** "Refer to": the regional partners in the events database, by country. */
async function localPartnersByCountry(): Promise<Record<string, string[]>> {
  const list = await listRecords({ object: "org", filters: [{ field: "type", operator: "eq", value: "Regional partner" }], limit: 1000, offset: 0 });
  const out: Record<string, string[]> = {};
  for (const o of list.rows) {
    const co = countryName(text(o, "country"));
    const name = o.name?.trim();
    if (co && name) out[co] = [...(out[co] ?? []), name].sort((a, b) => a.localeCompare(b));
  }
  return out;
}

/**
 * Event research home (owner, 17 Dec 2026): four views of the same data. List view (Priority / All events, a toggle
 * beside the search), Year by geography (region, country and month), Venn diagram (security vs drone) and Master sheet (every list as an editable table). Old
 * addresses (?tab=calendar, ?tab=security-drone) still open the matching view.
 */
export async function EventResearchHome({ sp }: { sp: HomeParams }) {
  await requireUser();
  if (!eventsDbConfigured()) {
    return (
      <EmptyState title="The events database is not set up on this server.">
        <Small>Add EVENTS_DB_URL and EVENTS_DB_KEY to the server&apos;s environment.</Small>
      </EmptyState>
    );
  }
  const tab = sp.tab === "table" || sp.object ? "table" : sp.tab === "venn" || sp.tab === "security-drone" ? "venn" : sp.tab === "geo" ? "geo" : "list";
  const show: Show = sp.show === "all" || sp.tab === "calendar" ? "all" : "priority";
  const view = { ...sp, show };
  const { events, byEvent } = await getEventOverview();
  const tabs = [
    { label: "List view", href: BASE },
    { label: "Year by geography", href: `${BASE}?tab=geo` },
    { label: "Venn diagram", href: `${BASE}?tab=venn` },
    { label: "Master sheet", href: `${BASE}?tab=table` },
  ];
  const active = tab === "list" ? BASE : `${BASE}?tab=${tab}`;
  const here = homeHref(view, tab);
  const label = tab === "geo" ? "Year by geography" : tab === "venn" ? "Venn diagram" : tab === "table" ? "Master sheet" : show === "all" ? "List view · All events" : "List view · Priority";
  return (
    <Stack gap={4}>
      <TrailCrumbs here={{ label, href: here }} kind="view" />
      <PageHeader title="Secura - 2027 Event Prioritization" />
      <Tabs label="View" active={active} items={tabs} />
      {tab === "table" ? (
        <ScrollMemory id={here}>
          <EventResearchListPanel sp={sp} embedded />
        </ScrollMemory>
      ) : tab === "geo" ? (
        <YearByGeography
          events={geoEvents(events, byEvent)}
          localPartners={await localPartnersByCountry()}
          scrollId={here}
          initialPriorityOnly={sp.pri === "1"}
          initialPicked={(sp.dk ?? "").split("|").filter(Boolean)}
        />
      ) : tab === "venn" ? (
        <ScrollMemory id={here}>
          <SecurityDroneView events={events} byEvent={byEvent} q={sp.q?.trim() ?? ""} />
        </ScrollMemory>
      ) : (
        <MainTable show={show} events={events} byEvent={byEvent} q={sp.q?.trim() ?? ""} here={here} />
      )}
    </Stack>
  );
}

function ChipCell({ col, empty, keyColumn }: { col: ChipColumn; empty: { text: string; flagged: boolean }; keyColumn?: boolean }) {
  return (
    <div className={s.chipCell} data-key={keyColumn ? "yes" : undefined}>
      {col.chips.map((c) => (
        <Link key={c.org} href={`${BASE}/org/${c.org}`} className={s.chip} data-mark={c.mark ?? undefined} data-hint={c.hint ?? undefined}>
          {c.label}
          {c.hint ? <span className={s.visuallyHidden}>{`, ${c.hint}`}</span> : null}
        </Link>
      ))}
      {col.more > 0 ? <span className={s.more}>+{col.more} more</span> : null}
      {col.total === 0 ? <span className={empty.flagged ? s.noneFlagged : s.none}>{empty.text}</span> : null}
    </div>
  );
}

/** The table's header row; Event carries how many events the List view shows (Priority or All, after a search). */
const head = (events: number) => (
  <div className={`${s.grid} ${s.head}`}>
    <span>Date</span>
    <span>
      Event <span className={s.headCount}>{events}</span>
    </span>
    <span className={s.headKey}>Accounts in 2027</span>
    <span>Security tech</span>
    <span>Partners going</span>
    <span>Drone industry</span>
    <span>Past editions</span>
  </div>
);

function EventRow({ e, cols, today, decisionField }: { e: RecordRow; cols: EventColumns; today: string; decisionField: FieldDef | undefined }) {
  const name = e.name?.trim() || "No name";
  const start = text(e, "start_date");
  const days = daysLabel(daysUntil(start, today));
  const industry = emptyIndustryText(text(e, "exhibitor_list"));
  const none = { text: "None found", flagged: false };
  const suggestion = e._suggestions.decision;
  return (
    <div className={`${s.grid} ${s.row}`}>
      <div className={s.dateCell}>
        <span className={s.date}>{text(e, "dates_2027") ?? "Date not set"}</span>
        {days ? <span className={s.days}>{days}</span> : null}
      </div>
      <div className={s.eventCell}>
        <Link href={`${BASE}/event/${e.id}`} className={s.eventName}>
          {name}
        </Link>
        <span className={s.place}>
          <CountryFlag code={text(e, "country")} name={null} />
          {text(e, "place") ?? "Place not set"}
        </span>
        <PriorityControls id={e.id} name={name} priority={val(e, "priority") === true} decision={text(e, "decision")} variant="main" />
        {suggestion && decisionField ? <SuggestionLine field={decisionField} suggestion={suggestion} /> : null}
      </div>
      <ChipCell col={cols.accounts27} empty={none} keyColumn />
      <ChipCell col={cols.tech} empty={industry} />
      <ChipCell col={cols.partners} empty={industry} />
      <ChipCell col={cols.drone} empty={industry} />
      <ChipCell col={cols.past} empty={none} />
    </div>
  );
}

/**
 * The search bar above a view: a plain GET form, so a search is a link that can be shared. On the List view the
 * Priority / All events toggle sits on its right.
 */
function SearchBar({ tab, show, q, shown, total }: { tab: "list" | "venn"; show?: Show; q: string; shown: number; total: number }) {
  const at = (next: { show?: Show; q?: string }) => {
    const u = new URLSearchParams();
    if (tab === "venn") u.set("tab", "venn");
    if (tab === "list" && (next.show ?? show) === "all") u.set("show", "all");
    const query = next.q ?? q;
    if (query) u.set("q", query);
    const qs = u.toString();
    return qs ? `${BASE}?${qs}` : BASE;
  };
  return (
    <div className={s.searchRow}>
      <form method="get" action={BASE} role="search" className={s.searchBar}>
        {tab === "venn" ? <input type="hidden" name="tab" value="venn" /> : null}
        {tab === "list" && show === "all" ? <input type="hidden" name="show" value="all" /> : null}
        <Input className={s.searchInput} type="search" name="q" defaultValue={q} placeholder="Search events, places, accounts, partners" aria-label="Search events" />
        <Button type="submit">Search</Button>
        {q ? (
          <>
            <Small>
              {shown} of {total} {total === 1 ? "event" : "events"} match
            </Small>
            <TextLink href={at({ q: "" })}>Clear</TextLink>
          </>
        ) : null}
      </form>
      {tab === "list" ? (
        <nav aria-label="Which events" className={s.switch}>
          <Link href={at({ show: "priority" })} data-kind="yes" aria-current={show === "priority" ? "page" : undefined}>
            Priority
          </Link>
          <Link href={at({ show: "all" })} data-kind="yes" aria-current={show === "all" ? "page" : undefined}>
            All events
          </Link>
        </nav>
      ) : null}
    </div>
  );
}

/**
 * Security vs drone (the user's design "6. Views", Kanchi's Venn rule): each event counts its security and drone
 * organisations from Attendance and their Type, and falls in Security only, Both or Drone only. Worked out live.
 */
function SecurityDroneView({ events, byEvent, q }: { events: RecordRow[]; byEvent: Map<string, SummaryRow[]>; q: string }) {
  const all = events.map((e) => {
    const split = industrySplit(byEvent.get(e.id) ?? []);
    return { e, split, place: placeEvent(split, text(e, "industry")) };
  });
  const rows = all.filter((r) => matchesSearch([r.e.name, text(r.e, "place"), text(r.e, "country"), text(r.e, "dates_2027")], byEvent.get(r.e.id) ?? [], q));
  const board: BoardEvent[] = rows.flatMap(({ e, split, place }) =>
    place.circle
      ? [
          {
            id: e.id,
            name: e.name?.trim() || "No name",
            priority: val(e, "priority") === true,
            level: shownLevel(val(e, "priority") === true, text(e, "decision")),
            security: split.security,
            accounts: split.accounts,
            tech: split.tech,
            drone: split.drone,
            parts: splitWords(split),
            circle: place.circle,
            setByHand: place.setByHand,
            attendeesSay: place.disagrees ? place.attendeesSay : null,
          },
        ]
      : [],
  );

  return (
    <Stack gap={4}>
      <SearchBar tab="venn" q={q} shown={rows.length} total={all.length} />
      <div className={s.tabRow}>
        <p className={s.vennIntro}>
          Security industry means buyers (police, public safety, security companies, enterprise security, government) plus security and public-safety tech. Drone industry means DJI,
          drone competitors, drone tech and counter-drone. Events in the middle put both worlds in one room. Under each event: its accounts, security tech and drone
          organisations, counted once each across every edition we have.
        </p>
        <div className={s.geoLegend}>
          <span>
            <span className={s.geoSample} data-look="priority">Event</span> Priority
          </span>
          <span>
            <span className={s.geoSample} data-look="partner">Event</span> Not priority, but we go (L1–L3)
          </span>
          <span>
            <span className={s.geoSample} data-look="skip">Event</span> Not priority: skip
          </span>
        </div>
      </div>
      <IndustryBoard events={board} emptyCount={rows.length - board.length} />
    </Stack>
  );
}

async function MainTable({ show, events, byEvent, q, here }: { show: Show; events: RecordRow[]; byEvent: Map<string, SummaryRow[]>; q: string; here: string }) {
  const today = todayIso(new Date());
  const decisionField = (await describeEventsDb()).find((o) => o.name === "event")?.fields.find((f) => f.name === "decision");
  const sorted = [...events].sort((a, b) => {
    const x = text(a, "start_date");
    const y = text(b, "start_date");
    if (x !== y) return x === null ? 1 : y === null ? -1 : x.localeCompare(y);
    return (a.name ?? "").localeCompare(b.name ?? "");
  });
  const all = sorted.map((e) => ({ e, cols: buildColumns(byEvent.get(e.id) ?? []) }));
  const inTab = show === "priority" ? all.filter((r) => val(r.e, "priority") === true) : all;
  const rows = inTab.filter((r) => matchesSearch([r.e.name, text(r.e, "place"), text(r.e, "country"), text(r.e, "dates_2027")], byEvent.get(r.e.id) ?? [], q));
  const search = <SearchBar tab="list" show={show} q={q} shown={rows.length} total={inTab.length} />;
  const noMatch = q && rows.length === 0 && inTab.length > 0 ? (
    <div className={s.empty}>
      <EmptyState title={`No events match “${q}”.`}>
        <TextLink href={show === "all" ? `${BASE}?show=all` : BASE}>Clear the search</TextLink>
      </EmptyState>
    </div>
  ) : null;
  const row = (r: (typeof rows)[number]) => <EventRow key={r.e.id} e={r.e} cols={r.cols} today={today} decisionField={decisionField} />;

  if (show === "priority") {
    const pri = rows;
    return (
      <Stack gap={3}>
        {search}
        <ScrollMemory id={here} className={s.scroll}>
          {head(rows.length)}
          {pri.map(row)}
          {noMatch}
          {inTab.length === 0 ? (
            <div className={s.empty}>
              <EmptyState title="No priority events yet.">
                <TextLink href={`${BASE}?show=all`}>Show all events and set one to Priority</TextLink>
              </EmptyState>
            </div>
          ) : null}
        </ScrollMemory>
      </Stack>
    );
  }

  const months: Array<{ key: string; label: string; rows: typeof rows }> = [];
  for (const r of rows) {
    const m = monthOf(text(r.e, "start_date")) ?? { key: "none", label: "Date not set" };
    const group = months.find((x) => x.key === m.key);
    if (group) group.rows.push(r);
    else months.push({ ...m, rows: [r] });
  }
  return (
    <Stack gap={3}>
      {search}
      <ScrollMemory id={here} className={s.scroll}>
        {head(rows.length)}
        {noMatch}
        {months.map((m) => {
          const accounts = m.rows.reduce((n, r) => n + r.cols.accounts27.total, 0);
          return (
            <div key={m.key}>
              <div className={s.month}>
                <h2>{m.label}</h2>
                <Small>
                  {m.rows.length} {m.rows.length === 1 ? "event" : "events"} · {accounts} {accounts === 1 ? "account" : "accounts"} in 2027
                </Small>
              </div>
              {m.rows.map(row)}
            </div>
          );
        })}
      </ScrollMemory>
    </Stack>
  );
}

// ───────────────────────── the event page ─────────────────────────

type EventParams = { ed?: string; type?: string; dock?: string; sig?: string; fields?: string };
const SIG_SYMBOL: Record<string, string> = { For: "+", Against: "–", "Open question": "?" };

function Panel({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className={s.panel}>
      <div className={s.panelHead}>
        <h2>{title}</h2>
        {note ? <span className={s.mono}>{note}</span> : null}
      </div>
      <div className={s.panelBody}>{children}</div>
    </section>
  );
}

/** One row per organisation: its most recent row in this edition group. */
function latestPerOrg(rows: AttendanceRow[]): AttendanceRow[] {
  const by = new Map<string, AttendanceRow>();
  for (const r of rows) {
    const cur = by.get(r.org);
    if (!cur || (r.year ?? "") > (cur.year ?? "")) by.set(r.org, r);
  }
  return [...by.values()].sort((a, b) => Number(b.dji) - Number(a.dji) || a.name.localeCompare(b.name));
}

/**
 * The event page (the user's designs "Event page v2 IACP" and "Event page Emergency Tech Show"). `?fields=1`, or any
 * other object, shows the generic record page with every field and the activity.
 */
export async function EventResearchEventPanel({ id, sp }: { id: string; sp: EventParams }) {
  if (sp.fields) return <EventResearchRecordPanel object="event" id={id} />;
  await requireUser();
  if (!eventsDbConfigured() || !UUID.test(id)) notFound();
  const [objects, data] = await Promise.all([describeEventsDb(), getEventPageData(id)]);
  if (!data) notFound();
  const e = data.page.record;
  const fields = new Map((objects.find((o) => o.name === "event")?.fields ?? []).map((f) => [f.name, f]));
  const name = e.name?.trim() || "No name";
  const here = (p: EventParams) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ed: sp.ed, type: sp.type, dock: sp.dock, sig: sp.sig, ...p })) if (v) qs.set(k, v);
    const t = qs.toString();
    return `${BASE}/event/${id}${t ? `?${t}` : ""}`;
  };
  // The official site, linked from the title (owner, 17 Dec 2026). The field may hold markdown "[text](url)" or a bare URL.
  const officialUrl = /https?:\/\/[^\s)\]]+/.exec(text(e, "official_link") ?? "")?.[0] ?? null;
  const edit = (field: string, full = true, emptyText?: string) => {
    const def = fields.get(field);
    return def ? <EditableCell object="event" id={e.id} field={def} value={val(e, field)} suggestion={e._suggestions[field]} full={full} emptyText={emptyText} /> : null;
  };

  // editions
  const is27 = sp.ed !== "past";
  const in27 = (r: AttendanceRow) => r.status === "Confirmed 2027" || (r.status === "Noted, not counted" && r.year === "2027");
  const edRows = data.attendance.filter((r) => in27(r) === is27);
  const isAccount = (r: AttendanceRow) => groupOf(r.type) === "account";
  const counts = (rows: AttendanceRow[]) => ({ acc: new Set(rows.filter(isAccount).map((r) => r.org)).size, ind: new Set(rows.filter((r) => !isAccount(r) && groupOf(r.type)).map((r) => r.org)).size });
  const n27 = counts(data.attendance.filter(in27));
  const nPast = counts(data.attendance.filter((r) => !in27(r)));

  // accounts of this edition
  const accAll = latestPerOrg(edRows.filter(isAccount));
  const type = sp.type && ACCOUNT_TYPES.includes(sp.type) ? sp.type : null;
  const acc = accAll.filter((r) => (!type || r.type === type) && (sp.dock !== "1" || r.dji));

  // industry of this edition
  const industry = (group: "tech" | "drone" | "partner") => latestPerOrg(edRows.filter((r) => groupOf(r.type) === group));
  const groups = [
    { label: "Security tech", rows: industry("tech").sort(techOrder) },
    { label: "Drone industry", rows: industry("drone").sort(droneOrder) },
    { label: "Partners", rows: industry("partner") },
  ];

  // figures
  const counted = data.attendance.filter((r) => r.status !== "Noted, not counted");
  const buyers = new Set(counted.filter(isAccount).map((r) => r.org)).size;
  const confirmed = new Set(data.attendance.filter((r) => r.status === "Confirmed 2027" && isAccount(r)).map((r) => r.org)).size;
  const dockUsers = new Set(data.attendance.filter((r) => r.dji).map((r) => r.org)).size;
  const figure = (v: unknown) => (typeof v === "number" ? v.toLocaleString("en-GB") : "Not found yet");

  // Industry: what the attendees say (Kanchi's Venn rule), for the hint under the Industry dropdown
  const split = industrySplit(
    data.attendance.map((r) => ({ event: id, org: r.org, name: r.name, type: r.type, dji: r.dji, kp: r.kp, in27: r.status === "Confirmed 2027", past: r.status === "Last edition" || r.status === "Older edition" || r.status === "Inferred" })),
  );
  const place = placeEvent(split, text(e, "industry"));
  const orgCounts = splitWords(split);
  const industryHint = !place.attendeesSay
    ? place.setByHand
      ? "Set by hand. No security or drone organisations recorded yet."
      : "No security or drone organisations recorded yet."
    : place.setByHand
      ? place.disagrees
        ? `Set by hand. The attendees say ${place.attendeesSay} (${orgCounts}).`
        : `Set by hand. The attendees agree (${orgCounts}).`
      : `The attendees say ${place.attendeesSay} (${orgCounts}).`;
  const sigKind = sp.sig === "For" || sp.sig === "Against" ? sp.sig : null;
  const signals = data.signals.filter((x) => !sigKind || val(x, "kind") === sigKind);
  const days = daysLabel(daysUntil(text(e, "start_date"), todayIso(new Date())));
  const total = costTotal(text(e, "booth_price"), text(e, "speaking_slot_price"));
  const emptyAcc = accAll.length === 0 ? (is27 ? "No accounts confirmed for the 2027 edition yet." : "No accounts recorded from past editions.") : "No accounts match these filters.";

  return (
    <Stack gap={4}>
      <TrailCrumbs here={{ label: name, href: `${BASE}/event/${e.id}` }} kind="page" />
      <header className={s.hero}>
        <div className={s.heroText}>
          <h1 className={s.heroTitle}>
            {name}
            {officialUrl ? (
              <a href={officialUrl} target="_blank" rel="noopener noreferrer" className={s.officialLink} aria-label={`Official website of ${name} (opens in a new tab)`} title={officialUrl}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7 17 17 7" />
                  <path d="M8 7h9v9" />
                </svg>
              </a>
            ) : null}
          </h1>
          <div className={s.heroMeta}>
            <span>{text(e, "dates_2027") ?? "Date not set"}</span>
            <span className={s.place}>
              <CountryFlag code={text(e, "country")} name={null} />
              {text(e, "place") ?? "Place not set"}
            </span>
            {days ? <span className={s.daysDark}>{days}</span> : null}
          </div>
        </div>
        <aside className={s.heroPanel} aria-label="Level and industry">
          <PriorityControls id={e.id} name={name} priority={val(e, "priority") === true} decision={text(e, "decision")} variant="event" />
          {e._suggestions.decision && fields.get("decision") ? <SuggestionLine field={fields.get("decision") as FieldDef} suggestion={e._suggestions.decision} why /> : null}
          <IndustrySelect id={e.id} value={text(e, "industry")} hint={industryHint} />
        </aside>
      </header>

      <div className={s.body}>
        <main className={s.main}>
          <section className={s.signals}>
            <div className={s.panelHead}>
              <h2>Key signals</h2>
              <nav className={s.sigTabs} aria-label="Filter signals">
                {([["All", null], ["For", "For"], ["Against", "Against"]] as const).map(([label, k]) => (
                  <Link key={label} href={here({ sig: k ?? undefined })} className={s.sigTab} aria-current={sigKind === k ? "true" : undefined} scroll={false}>
                    {label} {k ? data.signals.filter((x) => val(x, "kind") === k).length : data.signals.length}
                  </Link>
                ))}
              </nav>
            </div>
            <ul className={s.sigList}>
              {signals.map((x) => {
                const kind = text(x, "kind") ?? "For";
                return (
                  <li key={x.id}>
                    <span className={s.sigMark} data-kind={kind} aria-label={kind}>
                      {SIG_SYMBOL[kind] ?? "+"}
                    </span>
                    <span className={s.sigText}>{x.name}</span>
                    <RemoveButton object="key_signal" id={x.id} label="Remove this signal" />
                  </li>
                );
              })}
              {signals.length === 0 ? (
                <li>
                  <span className={s.onDark}>No signals written yet. Add one, or ask the agent to write them from the data.</span>
                </li>
              ) : null}
            </ul>
            <AddSignalForm event={e.id} />
          </section>

          <section>
            <nav className={s.editions} aria-label="Edition">
              {(
                [
                  ["27", "2027", "2027 edition", `${n27.acc} accounts · ${n27.ind} industry, confirmed`],
                  ["past", "Past", "Past editions", `${nPast.acc} accounts · ${nPast.ind} industry, seen before`],
                ] as const
              ).map(([k, yr, label, sub]) => (
                <Link key={k} href={here({ ed: k === "27" ? undefined : "past", type: undefined, dock: undefined })} className={s.edition} data-ed={k} aria-current={(k === "27") === is27 ? "true" : undefined} scroll={false}>
                  <span className={s.year}>{yr}</span>
                  <span className={s.editionText}>
                    <b>{label}</b>
                    <span>{sub}</span>
                  </span>
                </Link>
              ))}
            </nav>
            <div className={s.editionBody}>
              {/* Industry above Accounts (owner, 17 Dec 2026). */}
              <div className={s.industry}>
                <h3>Industry {groups.reduce((n, g) => n + g.rows.length, 0)}</h3>
                {groups.map((g) => (
                  <div key={g.label} className={s.costRow}>
                    <div className={s.groupHead}>
                      <h4>{g.label}</h4>
                      <Small>{g.rows.length}</Small>
                    </div>
                    <div className={s.chips}>
                      {g.rows.map((r) => (
                        <Link
                          key={r.org}
                          href={`${BASE}/org/${r.org}`}
                          className={s.chip}
                          data-mark={r.kp ? "green" : r.name.toLowerCase().startsWith("dji") ? "strong" : r.type === "Counter-drone" ? "dashed" : "plain"}
                          title={[r.role, r.year, r.person].filter(Boolean).join(", ") || undefined}
                        >
                          {r.name}
                        </Link>
                      ))}
                      {g.rows.length === 0 ? <span className={s.none}>None</span> : null}
                    </div>
                  </div>
                ))}
              </div>
              <div className={s.panelHead}>
                <h3>Accounts {accAll.length}</h3>
                <div className={s.filters}>
                  <Link href={here({ type: undefined })} className={s.filter} aria-current={!type ? "true" : undefined} scroll={false}>
                    All {accAll.length}
                  </Link>
                  {ACCOUNT_TYPES.map((t) => {
                    const n = accAll.filter((r) => r.type === t).length;
                    return (
                      <Link key={t} href={here({ type: t })} className={s.filter} aria-current={type === t ? "true" : undefined} data-zero={n === 0 ? "yes" : undefined} scroll={false}>
                        {t} {n}
                      </Link>
                    );
                  })}
                  <Link href={here({ dock: sp.dock === "1" ? undefined : "1" })} className={s.filter} aria-current={sp.dock === "1" ? "true" : undefined} scroll={false}>
                    Dock users only
                  </Link>
                </div>
              </div>
              {acc.length === 0 ? (
                <div className={s.panelBody}>
                  <Small>{emptyAcc}</Small>
                </div>
              ) : (
                <div className={s.accScroll}>
                  <div className={`${s.accGrid} ${s.accHead} ${s.mono}`}>
                    <span>Organisation</span>
                    <span>Type</span>
                    <span>Role</span>
                    <span>Person</span>
                    <span>Drone or dock</span>
                  </div>
                  {acc.map((r) => (
                    <div key={r.id} className={s.accGrid}>
                      <span className={s.accName}>
                        <span className={s.dot} data-dock={r.dji ? "dji" : r.dock_note ? "note" : undefined} />
                        <Link href={`${BASE}/org/${r.org}`}>{r.name}</Link>
                      </span>
                      <span>{r.type}</span>
                      <span>
                        {[r.role, r.year].filter(Boolean).join(", ")}
                        {r.status === "Noted, not counted" || r.status === "Inferred" ? ` (${r.status.toLowerCase()})` : ""}
                      </span>
                      <span>{r.person}</span>
                      <span>
                        {r.dji ? <span className={s.dockDji}>DJI dock user. </span> : null}
                        {r.dock_note ?? (r.dji ? "" : (r.dock_brand ?? ""))}{" "}
                        {r.link && /^https?:\/\//.test(r.link) ? (
                          <a href={r.link} target="_blank" rel="noreferrer">
                            source
                          </a>
                        ) : null}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className={s.figures}>
            {(
              [
                ["Attendees", figure(val(e, "attendees"))],
                ["Exhibitors", figure(val(e, "exhibitors"))],
                ["Buyer accounts", buyers.toLocaleString("en-GB")],
                ["Confirmed for 2027", confirmed.toLocaleString("en-GB")],
                ["Dock users seen", dockUsers.toLocaleString("en-GB")],
              ] as const
            ).map(([label, v]) => (
              <div key={label} className={s.figure}>
                <span className={s.mono}>{label}</span>
                {v === "Not found yet" ? <span className={s.none}>{v}</span> : <b>{v}</b>}
              </div>
            ))}
          </section>
          <Small>
            <TextLink href={`${BASE}/event/${id}?fields=1`}>All fields and activity</TextLink>
          </Small>
        </main>

        <aside className={s.side}>
          <Panel title="Costs" note="Click a value to edit">
            <div className={s.costRow}>
              <span className={s.mono}>Booth price</span>
              <span className={s.big}>{edit("booth_price")}</span>
            </div>
            <div className={s.costRow}>
              <span className={s.mono}>Speaking slot: type</span>
              {edit("speaking_slot_type")}
            </div>
            <div className={s.costRow}>
              <span className={s.mono}>Speaking slot: price</span>
              {edit("speaking_slot_price")}
            </div>
            <div className={s.total}>
              <span className={s.mono}>Booth + slot</span>
              <b>{total ?? "—"}</b>
            </div>
          </Panel>

          <Panel title="Floor plan and decks">
            <div className={s.costRow}>
              <span className={s.mono}>Floor plan link</span>
              {edit("floor_plan_link")}
            </div>
            <span className={s.mono}>Decks</span>
            {data.decks.map((d) => (
              <div key={d.id} className={s.fileRow}>
                <span className={s.ext}>{(d.name.split(".").pop() ?? "").toUpperCase().slice(0, 4)}</span>
                {d.url ? (
                  <a href={d.url} target="_blank" rel="noreferrer">
                    {d.name}
                  </a>
                ) : (
                  <span>{d.name}</span>
                )}
                {d.size ? <Small>{d.size > 1_048_576 ? `${(d.size / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(d.size / 1024))} KB`}</Small> : null}
                <RemoveButton object="deck" id={d.id} label={`Remove ${d.name}`} />
              </div>
            ))}
            <UploadDeck event={e.id} />
          </Panel>

          <Panel title="Team notes">
            <AddNoteForm event={e.id} />
            {data.notes.length === 0 ? <Small>No notes yet.</Small> : null}
            {data.notes.map((n) => (
              <div key={n.id} className={s.note}>
                <div className={s.noteText}>
                  {n.name}
                  <div>
                    <Small>{typeof val(n, "created_at") === "string" ? formatDateTime(val(n, "created_at") as string) : ""}</Small>
                  </div>
                </div>
                <RemoveButton object="team_note" id={n.id} label="Remove this note" />
              </div>
            ))}
          </Panel>

          <Panel title="About the event">
            <div className={s.costRow}>
              <span className={s.mono}>Size and audience</span>
              {edit("size_and_audience")}
            </div>
            <div className={s.costRow}>
              <span className={s.mono}>Drone content</span>
              {edit("drone_sessions")}
            </div>
            <div className={s.costRow}>
              <span className={s.mono}>Read so far</span>
              {edit("coverage")}
            </div>
            {/* Whether the 2027 lists are out (migration 009), not what our research has covered. Empty = nobody checked. */}
            {fields.has("exhibitors_2027") ? (
              <div className={s.costRow}>
                <span className={s.mono}>2027 exhibitor list</span>
                {edit("exhibitors_2027", true, "Not checked yet")}
              </div>
            ) : null}
            {fields.has("speakers_2027") ? (
              <div className={s.costRow}>
                <span className={s.mono}>2027 speaker list</span>
                {edit("speakers_2027", true, "Not checked yet")}
              </div>
            ) : null}
            <div className={s.costRow}>
              <span className={s.mono}>Official link</span>
              {edit("official_link")}
            </div>
            <span className={s.mono}>Sources</span>
            {data.sources.map((x) => (
              <div key={x.id} className={s.fileRow}>
                {text(x, "link") ? (
                  <a href={text(x, "link") ?? "#"} target="_blank" rel="noreferrer">
                    {x.name}
                  </a>
                ) : (
                  <span>{x.name}</span>
                )}
                <RemoveButton object="event_source" id={x.id} label={`Remove ${x.name ?? "this source"}`} />
              </div>
            ))}
            {data.sources.length === 0 ? <Small>No sources added yet.</Small> : null}
            <AddSourceForm event={e.id} />
          </Panel>
        </aside>
      </div>
    </Stack>
  );
}
