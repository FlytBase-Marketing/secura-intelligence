"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useMemo, useRef, useState, useTransition, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { CountryFlag, useToast } from "@/shared/kit";
import { EVENTS_V9_WORDS } from "@/shared/ui/words-v8-events";
import { isAttending, type AttendanceValue } from "../rules/attendance";
import {
  addDays,
  anyListFilter,
  inWeek,
  listAttendance,
  listOrder,
  listPriority,
  matchesList,
  monthKey,
  NO_LIST_FILTERS,
  NO_PARTNER,
  onDay,
  startingIn,
  weekDays,
  weekBands,
  weekStart,
  yearMonths,
  type CalendarView,
  type ListAttendance,
  type ListFilters,
  type ListPriority,
  type OverviewEvent,
  type OverviewPartner,
} from "../rules/overview";
import { addMonths, dateRange, daysUntil, monthGridWeeks, monthTitle, MONTH_SHORT } from "../rules/v8";
import { setEventAttendanceAction, setSeriesRemovedAction } from "../server/v9-actions";
import st from "./events-v9.module.css";

const W = EVENTS_V9_WORDS.overview;
/** Month view: bands per week before the rest show as "+N more". */
const MONTH_LANES = 2;
/** How long the delete notice (with Undo) stays. */
const UNDO_MS = 6000;
const WP = EVENTS_V9_WORDS.priority;

type Country = { code: string; name: string };

/* ---------------- deleted events, shared by the calendar, Confirm attendance and All events ---------------- */

/**
 * Owner, 10 Dec 2026: an event deleted in All events leaves the calendar and the Confirm attendance cards at once, not
 * only after the page reloads (the server leaves deleted series out of the board; this covers the time until then).
 */
type Removed = { gone: string[]; setGone: Dispatch<SetStateAction<string[]>> };
const RemovedContext = createContext<Removed | null>(null);

export function OverviewRemoved({ children }: { children: ReactNode }) {
  const [gone, setGone] = useState<string[]>([]);
  const value = useMemo(() => ({ gone, setGone }), [gone]);
  return <RemovedContext.Provider value={value}>{children}</RemovedContext.Provider>;
}

function useRemoved(): Removed {
  const shared = useContext(RemovedContext);
  const [gone, setGone] = useState<string[]>([]);
  return shared ?? { gone, setGone };
}

/** Shows its children unless the event's series was just deleted (a Confirm attendance card). */
export function UnlessRemoved({ seriesId, children }: { seriesId: string; children: ReactNode }) {
  const { gone } = useRemoved();
  return gone.includes(seriesId) ? null : <>{children}</>;
}

/* ---------------- a multi-select dropdown with search (calendar country, list partner and country) ---------------- */

type Option = { value: string; label: string; count: number; flag?: string | null };

function MultiSelect({
  label,
  buttonLabel,
  buttonFlags,
  searchLabel,
  options,
  selected,
  onChange,
  allLabel,
  align = "left",
}: {
  label: string;
  buttonLabel: ReactNode;
  buttonFlags?: string[];
  searchLabel: string;
  options: Option[];
  selected: string[];
  onChange: (next: string[]) => void;
  /** When given, the list starts with an "all" row that clears the choice. */
  allLabel?: string;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const nq = q.trim().toLowerCase();
  const shown = options.filter((o) => !nq || o.label.toLowerCase().includes(nq));
  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
  return (
    <div className={st.ms} ref={box}>
      <button type="button" className={st.msBtn} data-on={selected.length ? "yes" : undefined} aria-haspopup="listbox" aria-expanded={open} onClick={() => { setOpen(!open); setQ(""); }}>
        {buttonFlags?.length ? (
          <span className={st.msFlags}>
            {buttonFlags.map((c) => (
              <CountryFlag key={c} code={c} name={null} />
            ))}
          </span>
        ) : null}
        <span>{buttonLabel}</span>
        <span aria-hidden="true" className={st.msCaret}>
          ⌄
        </span>
      </button>
      {open ? (
        <div className={st.msPanel} data-align={align}>
          <div className={st.msSearch}>
            <input type="search" aria-label={searchLabel} placeholder={searchLabel} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          </div>
          <div role="listbox" aria-multiselectable="true" aria-label={label} className={st.msList}>
            {allLabel ? (
              <button type="button" role="option" aria-selected={selected.length === 0} className={st.msOpt} data-all="yes" onClick={() => onChange([])}>
                <span className={st.msTick} data-on={selected.length === 0 ? "yes" : undefined} aria-hidden="true" />
                <span className={st.msName}>{allLabel}</span>
                <span className={st.msCount}>{options.reduce((a, o) => a + o.count, 0)}</span>
              </button>
            ) : null}
            {shown.map((o) => {
              const on = selected.includes(o.value);
              return (
                <button key={o.value} type="button" role="option" aria-selected={on} className={st.msOpt} data-on={on ? "yes" : undefined} onClick={() => toggle(o.value)}>
                  <span className={st.msTick} data-on={on ? "yes" : undefined} aria-hidden="true" />
                  {o.flag !== undefined ? <CountryFlag code={o.flag} name={null} /> : null}
                  <span className={st.msName}>{o.label}</span>
                  <span className={st.msCount}>{o.count}</span>
                </button>
              );
            })}
            {shown.length === 0 ? <div className={`${st.small} ${st.msEmpty}`}>{W.countries.none}</div> : null}
          </div>
          <div className={st.msFoot}>
            <button type="button" className={st.chg} onClick={() => onChange([])}>
              {W.countries.clear}
            </button>
            <button type="button" className={st.msDone} onClick={() => setOpen(false)}>
              {W.countries.done}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const countryOptions = (events: OverviewEvent[], countries: Country[]): Option[] =>
  countries.map((c) => ({ value: c.code, label: c.name, flag: c.code, count: events.filter((e) => e.countryCode === c.code).length }));

/* ---------------- the calendar: Year / Month / Week, All events or My events, countries ---------------- */

type Look = "going" | "target" | "other";
const lookOf = (e: OverviewEvent): Look => (isAttending(e.attendance) ? "going" : e.priority === "high" ? "target" : "other");

export function EventsCalendar({ events, countries, today }: { events: OverviewEvent[]; countries: Country[]; today: string }) {
  const [view, setView] = useState<CalendarView>("year");
  const [mine, setMine] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [[y, m], setMonth] = useState<[number, number]>([Number(today.slice(0, 4)), Number(today.slice(5, 7))]);
  const [monday, setMonday] = useState(weekStart(today));

  const { gone } = useRemoved();
  // Not going and deleted events never show on the calendar.
  const dated = useMemo(() => events.filter((e) => e.start !== "" && e.attendance !== "not_going" && !gone.includes(e.seriesId)), [events, gone]);
  const byScope = mine ? dated.filter((e) => isAttending(e.attendance)) : dated;
  const shown = picked.length ? byScope.filter((e) => picked.includes(e.countryCode ?? "")) : byScope;

  const months = yearMonths(today);
  const weeks = monthGridWeeks(y, m);
  const days = weekDays(monday);
  const mKey = monthKey(y, m);
  const count = view === "year" ? shown.filter((e) => months.some(([yy, mm]) => e.start.slice(0, 7) === monthKey(yy, mm))).length : view === "month" ? startingIn(shown, mKey).length : inWeek(shown, monday).length;
  const sunday = addDays(monday, 6);
  const title =
    view === "year"
      ? `${MONTH_SHORT[(months[0]?.[1] ?? 1) - 1]} ${months[0]?.[0]} – ${MONTH_SHORT[(months[11]?.[1] ?? 1) - 1]} ${months[11]?.[0]}`
      : view === "month"
        ? monthTitle(`${mKey}-01`)
        : dateRange(monday, sunday);

  const step = (n: number) => {
    if (view === "month") setMonth(addMonths(y, m, n));
    else setMonday(addDays(monday, 7 * n));
  };
  const goToday = () => {
    setMonth([Number(today.slice(0, 4)), Number(today.slice(5, 7))]);
    setMonday(weekStart(today));
  };
  const pickView = (v: CalendarView) => {
    if (v === "week" && view === "month") {
      // Open the month's first week with an event, else its first week.
      const first = startingIn(shown, mKey).sort((a, b) => a.start.localeCompare(b.start))[0];
      setMonday(weekStart(first ? first.start : `${mKey}-01`));
    }
    setView(v);
  };
  const empty = mine && count === 0;
  const pickedLabel = picked.length === 0 ? W.countries.all : picked.length === 1 ? (countries.find((c) => c.code === picked[0])?.name ?? picked[0]) : W.countries.n(picked.length);

  return (
    <section aria-label={W.calendar} className={st.calCard}>
      <div className={st.calBar}>
        <div className={st.calNav}>
          {view !== "year" ? (
            <>
              <button type="button" className={st.calToday} onClick={goToday}>
                {W.today}
              </button>
              <button type="button" className={st.calArrow} aria-label={W.previous} onClick={() => step(-1)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <button type="button" className={st.calArrow} aria-label={W.next} onClick={() => step(1)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          ) : null}
          <h2 className={st.calTitle} aria-live="polite">
            {title}
            <span className={st.count}>{count}</span>
          </h2>
        </div>
        <div className={st.calTools}>
          <div role="group" aria-label={W.viewLabel} className={st.calViews}>
            {(["year", "month", "week"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => pickView(v)}>
                {W.views[v]}
              </button>
            ))}
          </div>
          <MultiSelect
            label={W.countries.label}
            buttonLabel={pickedLabel}
            buttonFlags={picked.slice(0, 3)}
            searchLabel={W.countries.search}
            options={countryOptions(byScope, countries).filter((o) => o.count > 0 || picked.includes(o.value))}
            selected={picked}
            onChange={setPicked}
            allLabel={W.countries.all}
            align="right"
          />
          <div role="group" aria-label={W.scopeLabel} className={st.scope}>
            <button type="button" aria-pressed={!mine} onClick={() => setMine(false)}>
              {W.scope.all}
            </button>
            <button type="button" aria-pressed={mine} onClick={() => setMine(true)}>
              {W.scope.mine}
            </button>
          </div>
        </div>
      </div>

      <div className={st.calBody}>
        {view === "year" ? (
          <div className={st.calYear}>
            {months.map(([yy, mm]) => {
              const key = monthKey(yy, mm);
              const list = startingIn(shown, key).sort(listOrder);
              const chips = list.slice(0, 3);
              const label = mm === 1 || key === monthKey(months[0]?.[0] ?? yy, months[0]?.[1] ?? mm) ? `${MONTH_SHORT[mm - 1]} ${yy}` : MONTH_SHORT[mm - 1];
              return (
                <button
                  key={key}
                  type="button"
                  className={st.calMonth}
                  data-hot={list.some((e) => e.priority === "high" || isAttending(e.attendance)) ? "yes" : undefined}
                  aria-label={W.openMonth(monthTitle(`${key}-01`), list.length)}
                  onClick={() => {
                    setMonth([yy, mm]);
                    setView("month");
                  }}
                >
                  <span className={st.calMonthHead}>
                    <span>{label}</span>
                    <b>{list.length}</b>
                  </span>
                  {chips.map((e) => (
                    <span key={e.id} className={st.calChip} data-look={lookOf(e)} data-size="m">
                      {e.title}
                    </span>
                  ))}
                  {list.length > chips.length ? <span className={st.small}>{W.more(list.length - chips.length)}</span> : null}
                </button>
              );
            })}
          </div>
        ) : view === "month" ? (
          <div className={st.calMonthGrid}>
            <div className={st.calDow}>
              {W.weekdays.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className={st.calDays}>
              {weeks.map((week) => {
                // One band per event across its days in the week (owner, 10 Dec 2026), 2 lanes, the rest as "+N more".
                const { bands, hidden } = weekBands(shown, week, MONTH_LANES);
                return (
                  <div key={week[0]} className={st.calWeekRow}>
                    {week.map((day, i) => (
                      <div key={day} className={st.calDay} style={{ gridColumn: i + 1 }} data-out={day.slice(0, 7) !== mKey ? "yes" : undefined}>
                        <span className={st.calNum} data-today={day === today ? "yes" : undefined}>
                          {Number(day.slice(8, 10))}
                        </span>
                      </div>
                    ))}
                    {bands.map((b) => (
                      <Link
                        key={b.e.id}
                        href={`/events/${b.e.id}`}
                        className={st.calBand}
                        data-look={lookOf(b.e)}
                        data-cont-left={b.startsBefore ? "yes" : undefined}
                        data-cont-right={b.endsAfter ? "yes" : undefined}
                        style={{ gridColumn: `${b.from + 1} / ${b.to + 2}`, gridRow: b.lane + 2 }}
                        title={`${b.e.title} · ${dateRange(b.e.start, b.e.end)}`}
                      >
                        {b.e.title}
                      </Link>
                    ))}
                    {hidden.map((n, i) =>
                      n ? (
                        <span key={`more-${week[i]}`} className={st.calMore} style={{ gridColumn: i + 1, gridRow: MONTH_LANES + 2 }}>
                          {W.more(n)}
                        </span>
                      ) : null,
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className={st.calWeek}>
            {days.map((day, i) => (
              <div key={day} className={st.calWeekDay} data-weekend={i >= 5 ? "yes" : undefined}>
                <div className={st.calWeekHead}>
                  <span className={st.mono}>{W.weekdays[i]}</span>
                  <span className={st.calNum} data-today={day === today ? "yes" : undefined} data-size="l">
                    {Number(day.slice(8, 10))}
                  </span>
                </div>
                <div className={st.calWeekList}>
                  {onDay(shown, day).map((e) => (
                    <Link key={e.id} href={`/events/${e.id}`} className={st.calBlock} data-look={lookOf(e)}>
                      <b>{e.title}</b>
                      <span>{[e.city, e.countryName].filter(Boolean).join(", ")}</span>
                      <span>{`${dateRange(e.start, e.end)} · ${e.partners.length} ${W.confirm.partners.toLowerCase()} · ${e.accounts} ${W.confirm.accounts.toLowerCase()}`}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        {empty ? (
          <div className={st.calEmpty}>
            <div>
              <b>{W.mineEmpty}</b>
              <span className={st.small}>{W.mineEmptySub}</span>
            </div>
          </div>
        ) : null}
      </div>

      <div className={`${st.calLegend} ${st.small}`}>
        <span className={st.legend}>
          <i data-look="target" />
          {W.legend.target}
        </span>
        <span className={st.legend}>
          <i data-look="other" />
          {W.legend.other}
        </span>
        <span className={st.legend}>
          <i data-look="going" />
          {W.legend.going}
        </span>
      </div>
    </section>
  );
}

/* ---------------- Confirm attendance: Yes / No ---------------- */

/** Yes = Going, No = Not going. The page reloads its queue after saving, so the next best event takes the card's place. */
export function ConfirmYesNo({ editionId, name }: { editionId: string; name: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const answer = (going: boolean) =>
    start(async () => {
      const r = await setEventAttendanceAction({ editionId, value: going ? "going" : "not_going" });
      if (r.ok) toast(W.confirm.answered(name, going));
      else toast(r.error, "error");
    });
  return (
    <div className={st.seg} role="group" aria-label={`${EVENTS_V9_WORDS.attendance}, ${name}`}>
      <button type="button" disabled={pending} onClick={() => answer(true)}>
        {W.confirm.yes}
      </button>
      <button type="button" disabled={pending} onClick={() => answer(false)}>
        {W.confirm.no}
      </button>
    </div>
  );
}

/* ---------------- All events: filters, list, Going / Not going, delete ---------------- */

function Pill({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: ReactNode; count: number }) {
  return (
    <button type="button" className={st.fpill} aria-pressed={on} onClick={onClick}>
      {children}
      <span className={st.fcount}>{count}</span>
    </button>
  );
}

export function AllEventsList({ events, partners, countries, today }: { events: OverviewEvent[]; partners: OverviewPartner[]; countries: Country[]; today: string }) {
  const [f, setF] = useState<ListFilters>(NO_LIST_FILTERS);
  const [att, setAtt] = useState<Record<string, AttendanceValue>>({});
  const { gone, setGone } = useRemoved();
  const [last, setLast] = useState<{ seriesId: string; name: string } | null>(null);
  // The delete notice clears itself (UNDO_MS); a new delete restarts the time.
  useEffect(() => {
    if (!last) return;
    const t = setTimeout(() => setLast(null), UNDO_MS);
    return () => clearTimeout(t);
  }, [last]);
  const [pending, start] = useTransition();
  const toast = useToast();

  // The server's values win once it has re-rendered with them (React's "adjust state when a prop changes").
  const [seen, setSeen] = useState(events);
  if (seen !== events) {
    setSeen(events);
    setAtt({});
  }

  const rows = useMemo(
    () => events.filter((e) => !gone.includes(e.seriesId)).map((e) => (att[e.id] ? { ...e, attendance: att[e.id] as AttendanceValue } : e)),
    [events, gone, att],
  );
  const set = (patch: Partial<ListFilters>) => setF({ ...f, ...patch });
  const byPrio = rows.filter((e) => matchesList(e, f, "priority"));
  const byAtt = rows.filter((e) => matchesList(e, f, "attendance"));
  const byPartner = rows.filter((e) => matchesList(e, f, "partners"));
  const byCountry = rows.filter((e) => matchesList(e, f, "countries"));
  const listed = rows.filter((e) => matchesList(e, f)).sort(listOrder);

  const groups: Array<{ key: string; title: string; rows: OverviewEvent[] }> = [];
  for (const e of listed) {
    const key = e.start ? e.start.slice(0, 7) : "undated";
    let g = groups.find((x) => x.key === key);
    if (!g) groups.push((g = { key, title: e.start ? monthTitle(`${key}-01`) : W.all.noDate, rows: [] }));
    g.rows.push(e);
  }

  const saveAttendance = (e: OverviewEvent, next: AttendanceValue) => {
    const before = e.attendance;
    setAtt({ ...att, [e.id]: next });
    start(async () => {
      const r = await setEventAttendanceAction({ editionId: e.id, value: next });
      if (r.ok) toast(r.message ?? EVENTS_V9_WORDS.attendanceSaved);
      else {
        setAtt((a) => ({ ...a, [e.id]: before }));
        toast(r.error, "error");
      }
    });
  };
  const remove = (e: OverviewEvent) => {
    setGone((g) => [...g, e.seriesId]);
    setLast({ seriesId: e.seriesId, name: e.title });
    start(async () => {
      const r = await setSeriesRemovedAction({ seriesId: e.seriesId, removed: true });
      if (!r.ok) {
        setGone((g) => g.filter((x) => x !== e.seriesId));
        setLast(null);
        toast(r.error, "error");
      }
    });
  };
  const undo = () => {
    if (!last) return;
    const { seriesId } = last;
    setLast(null);
    start(async () => {
      const r = await setSeriesRemovedAction({ seriesId, removed: false });
      if (r.ok) setGone((g) => g.filter((x) => x !== seriesId));
      else toast(r.error, "error");
    });
  };

  const partnerOptions: Option[] = [
    ...partners.map((p) => ({ value: p.id, label: p.name, count: byPartner.filter((e) => e.partners.some((x) => x.id === p.id)).length })),
    { value: NO_PARTNER, label: W.all.noPartner, count: byPartner.filter((e) => e.partners.length === 0).length },
  ];
  const chips = [
    ...f.partners.map((id) => ({ key: `p${id}`, label: id === NO_PARTNER ? W.all.noPartner : (partners.find((p) => p.id === id)?.name ?? id), flag: null as string | null, drop: () => set({ partners: f.partners.filter((x) => x !== id) }) })),
    ...f.countries.map((code) => ({ key: `c${code}`, label: countries.find((c) => c.code === code)?.name ?? code, flag: code, drop: () => set({ countries: f.countries.filter((x) => x !== code) }) })),
  ];

  return (
    <section id="all-events" aria-label={W.all.title} className={st.ovSection}>
      <h2 className={st.ovH2}>
        {W.all.title}
        <span className={st.count}>{listed.length}</span>
      </h2>
      <div className={`${st.card} ${st.flush}`}>
        <div className={st.filterRows}>
          <div className={st.filterRow}>
            <span className={st.mono}>{W.all.priority}</span>
            <Pill on={f.priority === "all"} onClick={() => set({ priority: "all" })} count={byPrio.length}>
              {W.all.any}
            </Pill>
            {(["high", "medium", "low", "undated"] as const).map((p) => (
              <Pill key={p} on={f.priority === p} onClick={() => set({ priority: f.priority === p ? "all" : (p as ListPriority) })} count={byPrio.filter((e) => listPriority(e) === p).length}>
                {W.all.priorities[p]}
              </Pill>
            ))}
          </div>
          <div className={st.filterRow}>
            <span className={st.mono}>{W.all.attendance}</span>
            <Pill on={f.attendance === "all"} onClick={() => set({ attendance: "all" })} count={byAtt.length}>
              {W.all.any}
            </Pill>
            {(["going", "not_going", "none"] as const).map((a) => (
              <Pill key={a} on={f.attendance === a} onClick={() => set({ attendance: f.attendance === a ? "all" : (a as ListAttendance) })} count={byAtt.filter((e) => listAttendance(e.attendance) === a).length}>
                {W.all.attendances[a]}
              </Pill>
            ))}
          </div>
          <div className={st.filterRow}>
            <span className={st.mono}>{W.all.filter}</span>
            <MultiSelect
              label={W.all.partner}
              buttonLabel={<>{W.all.partner}{f.partners.length ? <b className={st.msBadge}>{f.partners.length}</b> : null}</>}
              searchLabel={W.all.searchPartners}
              options={partnerOptions}
              selected={f.partners}
              onChange={(partnersPicked) => set({ partners: partnersPicked })}
            />
            <MultiSelect
              label={W.all.country}
              buttonLabel={<>{W.all.country}{f.countries.length ? <b className={st.msBadge}>{f.countries.length}</b> : null}</>}
              searchLabel={W.countries.search}
              options={countryOptions(byCountry, countries)}
              selected={f.countries}
              onChange={(countriesPicked) => set({ countries: countriesPicked })}
            />
            {chips.map((c) => (
              <button key={c.key} type="button" className={st.fchip} onClick={c.drop} aria-label={W.all.remove(c.label)}>
                {c.flag ? <CountryFlag code={c.flag} name={null} /> : null}
                {c.label}
                <span aria-hidden="true">×</span>
              </button>
            ))}
            {anyListFilter(f) ? (
              <button type="button" className={st.chg} onClick={() => setF(NO_LIST_FILTERS)}>
                {W.all.clearFilters}
              </button>
            ) : null}
          </div>
        </div>
        <div className={st.tableWrap}>
          <table className={`${st.table} ${st.ovTable}`} style={{ minWidth: 1000 }}>
            <thead>
              <tr>
                <th>{W.all.cols.when}</th>
                <th>{W.all.cols.event}</th>
                <th>{W.all.cols.partners}</th>
                <th className={st.right}>{W.all.cols.accounts}</th>
                <th>{W.all.cols.priority}</th>
                <th>{W.all.cols.attending}</th>
                <th>
                  <span className={st.visuallyHidden}>{W.all.delete}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <GroupRows key={g.key} title={g.title} rows={g.rows} today={today} onAttendance={saveAttendance} onDelete={remove} busy={pending} />
              ))}
            </tbody>
          </table>
          {listed.length === 0 ? <p className={`${st.small} ${st.listEmpty}`}>{W.all.empty}</p> : null}
        </div>
      </div>
      {/* Owner, 10 Dec 2026: the delete notice shows bottom right and goes after a few seconds (Undo while it shows). */}
      <div className={st.undoRegion} role="status" aria-live="polite">
        {last ? (
          <div className={st.undoBar}>
            {W.all.deletedBar(last.name)}
            <button type="button" onClick={undo} disabled={pending}>
              {W.all.undo}
            </button>
            <button type="button" className={st.undoClose} aria-label={W.all.dismiss} onClick={() => setLast(null)}>
              ×
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function GroupRows({
  title,
  rows,
  today,
  onAttendance,
  onDelete,
  busy,
}: {
  title: string;
  rows: OverviewEvent[];
  today: string;
  onAttendance: (e: OverviewEvent, v: AttendanceValue) => void;
  onDelete: (e: OverviewEvent) => void;
  busy: boolean;
}) {
  const accounts = rows.reduce((a, e) => a + e.accounts, 0);
  return (
    <>
      <tr className={st.grp}>
        <td colSpan={7}>
          {title}
          <span className={st.small}>{W.all.group(rows.length, accounts)}</span>
        </td>
      </tr>
      {rows.map((e) => {
        const going = isAttending(e.attendance);
        const n = e.start ? daysUntil(e.start, today) : null;
        return (
          <tr key={e.id} data-not-going={e.attendance === "not_going" ? "yes" : undefined}>
            <td style={{ whiteSpace: "nowrap" }}>
              <div>{e.start ? dateRange(e.start, e.end).replace(/ \d{4}$/, "") : (e.year ?? "")}</div>
              {n !== null ? (
                <div style={{ marginTop: 4 }}>
                  <span className={st.chip} data-when={n <= 0 ? "now" : n <= 7 ? "soon" : "later"}>
                    {EVENTS_V9_WORDS.inDays(n)}
                  </span>
                </div>
              ) : null}
            </td>
            <td>
              <Link className={st.evName} href={`/events/${e.id}`}>
                {e.title}
              </Link>
              <div className={st.sub}>
                <span className={st.small}>
                  <CountryFlag code={e.countryCode} name={null} /> {[e.city, e.countryName].filter(Boolean).join(", ")}
                </span>
                {e.segments.map((s) => (
                  <span key={s} className={st.tag} data-seg={s}>
                    {s.toUpperCase()}
                  </span>
                ))}
              </div>
            </td>
            <td>
              {e.partners.length ? (
                <span className={st.tags}>
                  {e.partners.map((p) => (
                    <Link key={p.id} href={`/partners/${p.id}`} className={st.pchip} data-priority={p.isPriority ? "yes" : undefined}>
                      {p.name}
                    </Link>
                  ))}
                </span>
              ) : (
                <span className={st.zero}>{W.all.noneFound}</span>
              )}
            </td>
            <td className={st.right}>{e.accounts ? <span className={st.bigNum}>{e.accounts}</span> : <span className={st.zero}>0</span>}</td>
            <td>
              {e.start ? (
                <span className={st.pr} data-p={e.priority}>
                  {WP[e.priority]}
                </span>
              ) : (
                <span className={st.small}>{W.all.noDate}</span>
              )}
            </td>
            <td>
              <div className={st.attPair} role="group" aria-label={`${EVENTS_V9_WORDS.attendance}, ${e.title}`}>
                <button type="button" aria-pressed={going} data-v="going" disabled={busy} onClick={() => onAttendance(e, going ? "none" : "going")}>
                  {W.all.attendances.going}
                </button>
                <button type="button" aria-pressed={e.attendance === "not_going"} data-v="not_going" disabled={busy} onClick={() => onAttendance(e, e.attendance === "not_going" ? "none" : "not_going")}>
                  {W.all.attendances.not_going}
                </button>
              </div>
            </td>
            <td>
              <button type="button" className={st.binBtn} aria-label={W.all.deleteOf(e.title)} title={W.all.delete} disabled={busy} onClick={() => onDelete(e)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                </svg>
              </button>
            </td>
          </tr>
        );
      })}
    </>
  );
}
