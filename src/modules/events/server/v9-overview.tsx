import "server-only";
import Link from "next/link";
import type { ReactNode } from "react";
import { countryName } from "@/shared/shell/scope";
import { EVENTS_V9_WORDS } from "@/shared/ui/words-v8-events";
import { CONFIRM_CARDS, confirmQueue, type OverviewEvent, type OverviewPartner } from "../rules/overview";
import { dateRange, daysUntil } from "../rules/v8";
import { AllEventsList, ConfirmYesNo, EventsCalendar, OverviewRemoved, UnlessRemoved } from "../ui/v9-overview";
import st from "../ui/events-v9.module.css";
import type { EventRow, EventsBoard } from "./v9-queries";

/**
 * Events › Overview (owner, 10 Dec 2026, canvas "Events page UI"; replaces board V12's key figures, Events per month,
 * By priority, Plan together and Target events):
 * 1. the calendar: Year (events per month) / Month / Week in one 16:9 box, All events or My events (marked Going, L1,
 *    L2 or L3), a country filter;
 * 2. Confirm attendance: the target events still waiting for Yes or No, best first (most partners, then most accounts,
 *    then the nearest date); answering one brings the next one up, so the row stays full while any is waiting;
 * 3. All events: Priority and Attendance filters, Partner and Country dropdowns, the list by month, Going / Not going
 *    and Delete (S-local-116).
 */

const W = EVENTS_V9_WORDS.overview;

const toOverview = (r: EventRow): OverviewEvent => ({
  id: r.id,
  seriesId: r.seriesId,
  title: r.title,
  start: r.start,
  end: r.end,
  year: r.year,
  city: r.city,
  countryCode: r.countryCode,
  countryName: r.countryCode ? countryName(r.countryCode) : "",
  priority: r.priority,
  attendance: r.attendance,
  partners: r.partners.map((p) => ({ id: p.partnerId, name: p.name, isPriority: p.isPriority })),
  accounts: r.accounts,
  targetAccounts: r.targetAccounts,
  segments: r.segments,
});

function partnersOf(events: OverviewEvent[]): OverviewPartner[] {
  const map = new Map<string, OverviewPartner>();
  for (const e of events) for (const p of e.partners) map.set(p.id, p);
  return [...map.values()].sort((a, b) => Number(b.isPriority) - Number(a.isPriority) || a.name.localeCompare(b.name));
}

function countriesOf(events: OverviewEvent[]): Array<{ code: string; name: string }> {
  const map = new Map<string, string>();
  for (const e of events) if (e.countryCode) map.set(e.countryCode, e.countryName || e.countryCode);
  return [...map].map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name));
}

function ConfirmCards({ events, today }: { events: OverviewEvent[]; today: string }) {
  const queue = confirmQueue(events, today);
  const cards = queue.slice(0, CONFIRM_CARDS);
  return (
    <section aria-label={W.confirm.title} className={st.ovSection}>
      <div className={st.secText}>
        <h2 className={st.ovH2}>
          {W.confirm.title}
          <span className={st.count}>{queue.length}</span>
        </h2>
        <span className={st.small}>{W.confirm.sub}</span>
      </div>
      {cards.length === 0 ? (
        <p className={st.small} style={{ margin: 0 }}>
          {W.confirm.done}
        </p>
      ) : (
        <div className={st.dcs}>
          {cards.map((e) => {
            const n = daysUntil(e.start, today);
            const priority = e.partners.filter((p) => p.isPriority).map((p) => p.name);
            return (
              <UnlessRemoved key={e.id} seriesId={e.seriesId}>
                <article className={`${st.dc} ${st.dcFloat}`}>
                  <div className={st.dcHead}>
                    <span className={st.chip} data-when={n <= 0 ? "now" : n <= 7 ? "soon" : "later"}>
                      {EVENTS_V9_WORDS.inDays(n)}
                    </span>
                    <span className={`${st.small} ${st.num}`}>{dateRange(e.start, e.end).replace(/ \d{4}$/, "")}</span>
                  </div>
                  <div className={st.dcTitle}>
                    <h3 className={st.h3}>
                      <Link className={st.link} href={`/events/${e.id}`}>
                        {e.title}
                      </Link>
                    </h3>
                    <span className={st.small}>{[e.city, e.countryName].filter(Boolean).join(", ")}</span>
                  </div>
                  <div className={st.stat} data-cols="2">
                    <div>
                      <b data-zero={e.partners.length ? undefined : "yes"}>{e.partners.length}</b>
                      <span className={st.small}>{W.confirm.partners}</span>
                    </div>
                    <div>
                      <b data-zero={e.accounts ? undefined : "yes"}>{e.accounts}</b>
                      <span className={st.small}>{W.confirm.accounts}</span>
                    </div>
                  </div>
                  <span className={`${st.small} ${st.why}`}>{W.confirm.why(priority.length ? priority : e.partners.map((p) => p.name), e.accounts)}</span>
                  <ConfirmYesNo editionId={e.id} name={e.title} />
                </article>
              </UnlessRemoved>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function OverviewView({ board, rows, undatedRows }: { board: EventsBoard; rows: EventRow[]; undatedRows: EventRow[] }): ReactNode {
  const dated = rows.map(toOverview);
  const all = [...dated, ...undatedRows.map(toOverview)];
  return (
    <OverviewRemoved>
      <EventsCalendar events={dated} countries={countriesOf(dated)} today={board.today} />
      <ConfirmCards events={dated} today={board.today} />
      <AllEventsList events={all} partners={partnersOf(all)} countries={countriesOf(all)} today={board.today} />
    </OverviewRemoved>
  );
}
