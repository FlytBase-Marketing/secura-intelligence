import "server-only";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/shared/auth/session";
import { Button, CountryFlag, EmptyState, Input, PageHeader, Small, Stack, Tabs, TextLink } from "@/shared/kit";
import { costTotal } from "../rules/costs";
import { daysLabel, daysUntil, monthOf, todayIso } from "../rules/dates";
import { formatDateTime, type FieldDef } from "../rules/fields";
import { ACCOUNT_TYPES, DECISIONS, HOW_WE_GO, industrySplit, shownDecision, buildColumns, emptyIndustryText, groupOf, matchesSearch, type ChipColumn, type EventColumns, type SummaryRow } from "../rules/groups";
import { EditableCell, SuggestionLine } from "../ui/editable-cell";
import { AddNoteForm, AddSignalForm, AddSourceForm, RemoveButton, UploadDeck } from "../ui/event-page-forms";
import s from "../ui/event-views.module.css";
import { PriorityControls } from "../ui/priority-controls";
import { eventsDbConfigured } from "./client";
import { getEventOverview, getEventPageData, type AttendanceRow } from "./overview-queries";
import { EventResearchListPanel, EventResearchRecordPanel } from "./panels";
import { describeEventsDb } from "./queries";
import type { RecordRow } from "./types";

const BASE = "/event-research";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const val = (row: RecordRow, field: string): unknown => (row as Record<string, unknown>)[field];
const text = (row: RecordRow, field: string): string | null => {
  const v = val(row, field);
  return typeof v === "string" && v.trim() !== "" ? v : null;
};

type HomeParams = { tab?: string; object?: string; view?: string; q?: string; sort?: string; dir?: string; page?: string; rel?: string };

/**
 * Event research home. Four views of the same data: Priority events, Calendar: all events, Security vs drone (the user's designs
 * "Main page", 17 Dec 2026) and Table (every list as an editable table).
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
  const tab = sp.tab === "table" || sp.object ? "table" : sp.tab === "calendar" ? "calendar" : sp.tab === "security-drone" ? "security-drone" : "priority";
  const { events, byEvent } = await getEventOverview();
  const tabs = [
    { label: "Priority events", href: BASE, count: events.filter((e) => val(e, "priority") === true).length },
    { label: "Calendar: all events", href: `${BASE}?tab=calendar`, count: events.length },
    { label: "Security vs drone", href: `${BASE}?tab=security-drone` },
    { label: "Table", href: `${BASE}?tab=table` },
  ];
  const active = tab === "priority" ? BASE : `${BASE}?tab=${tab}`;
  return (
    <Stack gap={4}>
      <PageHeader title="Secura - 2027 Event Prioritization" />
      <Tabs label="View" active={active} items={tabs} />
      {tab === "table" ? (
        <EventResearchListPanel sp={sp} embedded />
      ) : tab === "security-drone" ? (
        <SecurityDroneView events={events} byEvent={byEvent} q={sp.q?.trim() ?? ""} />
      ) : (
        <MainTable tab={tab} events={events} byEvent={byEvent} q={sp.q?.trim() ?? ""} />
      )}
    </Stack>
  );
}

function Legend() {
  return (
    <div className={s.legend}>
      <span>
        <span className={s.chip} data-mark="green">Genetec</span> known partner (security tech)
      </span>
      <span>
        <span className={s.chip}>Skydio</span> competitor
      </span>
      <span>
        <span className={s.chip} data-mark="dashed">Dedrone</span> counter-drone
      </span>
      <span>
        <span className={s.chip} data-mark="green">Chula Vista PD</span> verified dock user (account columns)
      </span>
    </div>
  );
}

function ChipCell({ col, empty, keyColumn }: { col: ChipColumn; empty: { text: string; flagged: boolean }; keyColumn?: boolean }) {
  return (
    <div className={s.chipCell} data-key={keyColumn ? "yes" : undefined}>
      {col.chips.map((c) => (
        <Link key={c.org} href={`${BASE}/org/${c.org}`} className={s.chip} data-mark={c.mark ?? undefined}>
          {c.label}
        </Link>
      ))}
      {col.more > 0 ? <span className={s.more}>+{col.more} more</span> : null}
      {col.total === 0 ? <span className={empty.flagged ? s.noneFlagged : s.none}>{empty.text}</span> : null}
    </div>
  );
}

const HEAD = (
  <div className={`${s.grid} ${s.head}`}>
    <span>Date</span>
    <span>Event</span>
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
        <PriorityControls id={e.id} name={name} priority={val(e, "priority") === true} decision={text(e, "decision")} options={HOW_WE_GO} variant="main" />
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

/** The search bar above the Priority / Calendar table: a plain GET form, so a search is a link that can be shared. */
function SearchBar({ tab, q, shown, total }: { tab: "priority" | "calendar" | "security-drone"; q: string; shown: number; total: number }) {
  const clear = tab === "priority" ? BASE : `${BASE}?tab=${tab}`;
  return (
    <form method="get" action={BASE} role="search" className={s.searchBar}>
      {tab !== "priority" ? <input type="hidden" name="tab" value={tab} /> : null}
      <Input className={s.searchInput} type="search" name="q" defaultValue={q} placeholder="Search events, places, accounts, partners" aria-label="Search events" />
      <Button type="submit">Search</Button>
      {q ? (
        <>
          <Small>
            {shown} of {total} {total === 1 ? "event" : "events"} match
          </Small>
          <TextLink href={clear}>Clear</TextLink>
        </>
      ) : null}
    </form>
  );
}

/**
 * Security vs drone (the user's design "6. Views", Kanchi's Venn rule): each event counts its security and drone
 * organisations from Attendance and their Type, and falls in Security only, Both or Drone only. Worked out live.
 */
function SecurityDroneView({ events, byEvent, q }: { events: RecordRow[]; byEvent: Map<string, SummaryRow[]>; q: string }) {
  const all = events.map((e) => ({ e, split: industrySplit(byEvent.get(e.id) ?? []) }));
  const rows = all.filter((r) => matchesSearch([r.e.name, text(r.e, "place"), text(r.e, "country"), text(r.e, "dates_2027")], byEvent.get(r.e.id) ?? [], q));
  const bySize = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
    b.split.security + b.split.drone - (a.split.security + a.split.drone) || (a.e.name ?? "").localeCompare(b.e.name ?? "");
  const col = (c: "security" | "both" | "drone") => rows.filter((r) => r.split.circle === c).sort(bySize);
  const security = col("security");
  const both = col("both");
  const drone = col("drone");
  const empty = rows.filter((r) => r.split.circle === null).length;
  const legend = ["Secura", "Tech partner", "Local partner", "Skip", "No-go"];
  const list = (items: typeof rows) => (
    <ol className={s.vennList}>
      {items.map(({ e, split }) => {
        const d = shownDecision(val(e, "priority") === true, text(e, "decision"), false);
        return (
          <li key={e.id} className={s.vennRow} data-d={d}>
            <Link href={`${BASE}/event/${e.id}`} className={s.vennName} title={`${e.name ?? ""}: ${d}`}>
              {e.name?.trim() || "No name"}
            </Link>
            <span className={s.vennNum} aria-label={`${split.security} security, ${split.drone} drone`}>
              {split.security} + {split.drone}
            </span>
          </li>
        );
      })}
      {items.length === 0 ? <li className={s.none}>None</li> : null}
    </ol>
  );
  return (
    <Stack gap={4}>
      <SearchBar tab="security-drone" q={q} shown={rows.length} total={all.length} />
      <div className={s.tabRow}>
        <p className={s.vennIntro}>
          Security industry means buyers (police, public safety, security companies, enterprise security, government) plus security and public-safety tech. Drone industry means DJI,
          drone competitors, drone tech and counter-drone. Events in the middle put both worlds in one room. The numbers on each event are security + drone organisations, from every
          edition we have.
        </p>
        <div className={s.legend}>
          {legend.map((d) => (
            <span key={d}>
              <span className={s.sw} data-d={d} /> {d}
            </span>
          ))}
        </div>
      </div>
      <figure className={s.venn}>
        <svg viewBox="0 0 420 210" role="img" aria-label={`${security.length} events security only, ${both.length} both, ${drone.length} drone only`}>
          <circle cx="150" cy="105" r="98" className={s.vennSec} />
          <circle cx="270" cy="105" r="98" className={s.vennDrone} />
          <text x="100" y="108" className={s.vennBig}>{security.length}</text>
          <text x="100" y="132" className={s.vennSmall}>security only</text>
          <text x="210" y="108" className={s.vennBig}>{both.length}</text>
          <text x="210" y="132" className={s.vennSmall}>both</text>
          <text x="320" y="108" className={s.vennBig}>{drone.length}</text>
          <text x="320" y="132" className={s.vennSmall}>drone only</text>
        </svg>
        {empty ? <figcaption className={s.none}>{empty} {empty === 1 ? "event has" : "events have"} no security or drone organisations recorded yet.</figcaption> : null}
      </figure>
      <div className={s.vennCols}>
        {(
          [
            ["Security industry only", security, "security"],
            ["Both", both, "both"],
            ["Drone industry only", drone, "drone"],
          ] as const
        ).map(([title, items, k]) => (
          <section key={k} className={s.vennCol}>
            <h2 className={s.vennHead} data-k={k}>
              {title} <span>{items.length}</span>
            </h2>
            {list(items)}
          </section>
        ))}
      </div>
    </Stack>
  );
}

async function MainTable({ tab, events, byEvent, q }: { tab: "priority" | "calendar"; events: RecordRow[]; byEvent: Map<string, SummaryRow[]>; q: string }) {
  const today = todayIso(new Date());
  const decisionField = (await describeEventsDb()).find((o) => o.name === "event")?.fields.find((f) => f.name === "decision");
  const sorted = [...events].sort((a, b) => {
    const x = text(a, "start_date");
    const y = text(b, "start_date");
    if (x !== y) return x === null ? 1 : y === null ? -1 : x.localeCompare(y);
    return (a.name ?? "").localeCompare(b.name ?? "");
  });
  const all = sorted.map((e) => ({ e, cols: buildColumns(byEvent.get(e.id) ?? []) }));
  const inTab = tab === "priority" ? all.filter((r) => val(r.e, "priority") === true) : all;
  const rows = inTab.filter((r) => matchesSearch([r.e.name, text(r.e, "place"), text(r.e, "country"), text(r.e, "dates_2027")], byEvent.get(r.e.id) ?? [], q));
  const search = <SearchBar tab={tab} q={q} shown={rows.length} total={inTab.length} />;
  const noMatch = q && rows.length === 0 && inTab.length > 0 ? (
    <div className={s.empty}>
      <EmptyState title={`No events match “${q}”.`}>
        <TextLink href={tab === "calendar" ? `${BASE}?tab=calendar` : BASE}>Clear the search</TextLink>
      </EmptyState>
    </div>
  ) : null;
  const row = (r: (typeof rows)[number]) => <EventRow key={r.e.id} e={r.e} cols={r.cols} today={today} decisionField={decisionField} />;

  if (tab === "priority") {
    const pri = rows;
    return (
      <Stack gap={3}>
        {search}
        <div className={s.tabRow}>
          <Small>
            {inTab.length} priority {inTab.length === 1 ? "event" : "events"}, soonest first. Switch any event to Not priority here, or to Priority in the calendar.
          </Small>
          <Legend />
        </div>
        <div className={s.scroll}>
          {HEAD}
          {pri.map(row)}
          {noMatch}
          {inTab.length === 0 ? (
            <div className={s.empty}>
              <EmptyState title="No priority events yet.">
                <TextLink href={`${BASE}?tab=calendar`}>Open the calendar and set an event to Priority</TextLink>
              </EmptyState>
            </div>
          ) : null}
        </div>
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
      <div className={s.tabRow}>
        <Small>All {inTab.length} events by month. An event that is not a priority is a Skip.</Small>
        <Legend />
      </div>
      <div className={s.scroll}>
        {HEAD}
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
      </div>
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
  const edit = (field: string, full = true) => {
    const def = fields.get(field);
    return def ? <EditableCell object="event" id={e.id} field={def} value={val(e, field)} suggestion={e._suggestions[field]} full={full} /> : null;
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
  const droneRank = (n: string) => {
    const i = ["dji", "skydio", "flock", "brinc", "hextronics"].findIndex((p) => n.toLowerCase().startsWith(p));
    return i < 0 ? 9 : i;
  };
  const groups = [
    { label: "Security tech", rows: industry("tech").sort((a, b) => Number(b.kp) - Number(a.kp)) },
    { label: "Drone industry", rows: industry("drone").sort((a, b) => droneRank(a.name) - droneRank(b.name)) },
    { label: "Partners", rows: industry("partner") },
  ];

  // figures
  const counted = data.attendance.filter((r) => r.status !== "Noted, not counted");
  const buyers = new Set(counted.filter(isAccount).map((r) => r.org)).size;
  const confirmed = new Set(data.attendance.filter((r) => r.status === "Confirmed 2027" && isAccount(r)).map((r) => r.org)).size;
  const dockUsers = new Set(data.attendance.filter((r) => r.dji).map((r) => r.org)).size;
  const figure = (v: unknown) => (typeof v === "number" ? v.toLocaleString("en-GB") : "Not found yet");

  const sigKind = sp.sig === "For" || sp.sig === "Against" ? sp.sig : null;
  const signals = data.signals.filter((x) => !sigKind || val(x, "kind") === sigKind);
  const days = daysLabel(daysUntil(text(e, "start_date"), todayIso(new Date())));
  const total = costTotal(text(e, "booth_price"), text(e, "speaking_slot_price"));
  const emptyAcc = accAll.length === 0 ? (is27 ? "No accounts confirmed for the 2027 edition yet." : "No accounts recorded from past editions.") : "No accounts match these filters.";

  return (
    <Stack gap={4}>
      <Link href={BASE} className={s.back}>
        ← All events
      </Link>
      <header className={s.hero}>
        <div className={s.heroText}>
          <h1>{name}</h1>
          <div className={s.heroMeta}>
            <span>{text(e, "dates_2027") ?? "Date not set"}</span>
            <span className={s.place}>
              <CountryFlag code={text(e, "country")} name={null} />
              {text(e, "place") ?? "Place not set"}
            </span>
            {days ? <span className={s.daysDark}>{days}</span> : null}
          </div>
        </div>
        <div>
          <PriorityControls id={e.id} name={name} priority={val(e, "priority") === true} decision={text(e, "decision")} options={DECISIONS} variant="event" />
          {e._suggestions.decision && fields.get("decision") ? <SuggestionLine field={fields.get("decision") as FieldDef} suggestion={e._suggestions.decision} /> : null}
        </div>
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
            <div className={s.costRow}>
              <span className={s.mono}>Still to check</span>
              {edit("still_to_research")}
            </div>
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
