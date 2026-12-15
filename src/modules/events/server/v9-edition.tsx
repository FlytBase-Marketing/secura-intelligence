import "server-only";
import Link from "next/link";
import type { ReactNode } from "react";
import { CountryFlag, formatDay, kitStyles, Tag } from "@/shared/kit";
import { requireUser } from "@/shared/auth/session";
import { countryName } from "@/shared/shell/scope";
import { getEventSynopses, WriteNowButton } from "@/modules/extraction/server";
import { EVENTS_V9_WORDS as W } from "@/shared/ui/words-v8-events";
import { cfsState, dateRange } from "../rules/v8";
import { dateTile } from "../rules/date-tile";
import { isDroneSession } from "../rules/vocab";
import { EditDetailsButton } from "../ui/v8-controls";
import { AttendanceSelect, BoothRatesEdit, NotesEditor, NotesView, ReopenCompaniesButton } from "../ui/v9-controls";
import st from "../ui/events-v9.module.css";
import { EditionPendingCard } from "./review-panels";
import { segmentsSetBy, type EditionHeader } from "./v7-queries";
import { PartnerPill, PriorityMark, SegmentTagsV9 } from "./v9-panels";
import { getEditionDetails, type EditionDetail } from "./detail-queries";
import { getEditionAgendaCheck, getEditionSessions, getSeriesCadenceProof } from "./session-queries";
import { accountNameOf, getEditionPendingResearch, getEditionV9, seriesMainWebsites } from "./v9-queries";
import { createClient } from "@/shared/supabase/server";
import { EditionRowReview } from "../ui/edition-row-review";
import { EVENT_REVIEW_WORDS, EVENTS_V8_WORDS as W8 } from "@/shared/ui/words-v8-events";

/**
 * Event page (board V15_EventPage, S-local-91; owner, 10 Dec 2026, canvas "Event page"): breadcrumb Industry Events /
 * series / edition; header with priority, segment, Attendance and a pen Edit details button; the details card (date
 * tile, venue; website, organiser, cadence, speaker slots; partners on one line). Tabs Overview / Accounts /
 * Exhibitors / Notes: Overview is Synopsis on the left, sessions, Key speakers and Call for speakers on the right;
 * Accounts is the accounts attending; Notes is the team's notes.
 */
const KEY_SPEAKERS = 6;
/** The event's name as the organiser writes it, under the English title (owner, 19 Nov 2026: English names always). */
const originalTitle = (original: string, label: string) =>
  label.toLowerCase().includes(original.toLowerCase()) ? label : `${original} ${label}`.trim();
const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};
/** "View event series": a page inside the app, so a plain right arrow (owner, 10 Dec 2026). */
const ArrowRight = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14" />
    <path d="M13 6l6 6-6 6" />
  </svg>
);
/** Another site in a new tab: the box-and-arrow icon, named for screen readers. */
const NewTabIcon = ({ label }: { label: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={label}>
    <path d="M14 4h6v6" />
    <path d="M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
);
const GlobeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
  </svg>
);
const PinIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
);

/** A value found by research (S-local-93): its saved page and, until a person keeps it, Pending review. */
function Found({ d }: { d: EditionDetail | null }) {
  if (!d) return null;
  return (
    <span className={st.small} title={d.words || undefined}>
      {d.sourceUrl ? (
        <a className={st.link} href={d.sourceUrl} target="_blank" rel="noreferrer noopener">
          {W.allPage.scaleSource}
        </a>
      ) : null}
      {d.pending ? `${d.sourceUrl ? " · " : ""}${W.allPage.scalePending}` : null}
    </span>
  );
}

/** The tabs this page draws itself (owner, 10 Dec 2026): Overview, Accounts (accounts attending) and Notes. */
export type EditionPageView = "overview" | "accounts" | "notes";

/** S-local-123: the edition's booth rates and who last set them (shown as "Added by X · day"). */
async function getBoothRates(editionId: string): Promise<{ text: string; meta: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("event_edition").select("booth_rates, booth_rates_by, booth_rates_at").eq("id", editionId).maybeSingle();
  // Before migration S-local-123 is applied the column is missing (42703): show the field empty, not a broken page.
  if (error?.code === "42703") return { text: "", meta: null };
  if (error) throw new Error(`booth rates: ${error.message}`);
  if (!data?.booth_rates) return { text: "", meta: null };
  let who: string | null = null;
  if (data.booth_rates_by) {
    const u = await supabase.from("app_user").select("display_name, email").eq("id", data.booth_rates_by).maybeSingle();
    if (u.error) throw new Error(`booth rates author: ${u.error.message}`);
    who = u.data?.display_name || u.data?.email || null;
  }
  return { text: data.booth_rates, meta: data.booth_rates_at ? W.page.booth.by(who, formatDay(data.booth_rates_at.slice(0, 10))) : null };
}

export async function EditionPageV9({ header, tabs, view = "overview" }: { header: EditionHeader; tabs: ReactNode; view?: EditionPageView }) {
  const { edition: e, series } = header;
  const [v, synopses, user, d, research, sessions, segSetBy, programme, cadenceProof, booth] = await Promise.all([
    getEditionV9(e.id, series.id, series.segments),
    getEventSynopses([e.id]),
    requireUser(),
    getEditionDetails(e.id),
    getEditionPendingResearch(e.id),
    getEditionSessions(e.id),
    // S-local-106: "Set by hand by X on date" only when a person set the tags.
    series.segmentsHand !== null && header.canEdit ? segmentsSetBy(series.id) : Promise.resolve(null),
    // S-local-108: the programme check and the cadence's proof.
    getEditionAgendaCheck(e.id),
    getSeriesCadenceProof(series.id),
    getBoothRates(e.id),
  ]);
  // S-local-110: drone sessions in their own card; the other agenda topics (remote monitoring, AI video analytics,
  // perimeter / critical infrastructure) in a second card.
  const droneList = sessions.filter((x) => isDroneSession(x.topics));
  const otherList = sessions.filter((x) => !isDroneSession(x.topics));
  // S-local-94: closed to companies, with its page.
  let closedUrl: string | null = null;
  if (series.closedProof) {
    const { data, error } = await (await createClient()).from("source_item").select("url").eq("id", series.closedProof.sourceItemId).maybeSingle();
    if (error) throw new Error(`closed proof page: ${error.message}`);
    closedUrl = data?.url && /^https?:\/\//.test(data.url) ? data.url : null;
  }
  // The event's main website (owner, 19 Nov 2026): one site for every edition, from what research found across the series.
  const main = e.url || series.website ? null : ((await seriesMainWebsites(await createClient(), [series.id])).get(series.id) ?? null);
  // S-local-93: a person's own Edit details win; a research value fills only an empty field, with its page.
  const fromResearch = (own: string | null | undefined, found: EditionDetail | undefined) => (own ? null : (found ?? null));
  const websiteFound: EditionDetail | null = main
    ? { id: "", field: "website", value: main.url, organiserAccountId: null, pending: main.pending, sourceItemId: "", sourceUrl: main.sourceUrl, words: "" }
    : null;
  const venueFound = fromResearch(e.venue, d.venue);
  const cfsUrlFound = fromResearch(e.cfsUrl, d.cfs_url);
  const cfsDeadlineFound = fromResearch(e.cfsDeadline, d.cfs_deadline);
  const organiserFound = header.organiserName || e.organiserEmail ? null : (d.organiser ?? null);
  const organiserFoundName = organiserFound ? ((await accountNameOf(organiserFound.organiserAccountId)) ?? organiserFound.value) : null;
  const cfsUrl = e.cfsUrl ?? cfsUrlFound?.value ?? null;
  const cfsDeadline = e.cfsDeadline ?? (cfsDeadlineFound && /^\d{4}-\d{2}-\d{2}$/.test(cfsDeadlineFound.value) ? cfsDeadlineFound.value : null);
  const synopsis = synopses.get(e.id) ?? null;
  const canWrite = user.tokenRole === "approver" || user.tokenRole === "admin";
  const today = new Date().toISOString().slice(0, 10);
  const website = e.url ?? series.website ?? websiteFound?.value ?? null;
  const dates = e.startDate ? dateRange(e.startDate, e.endDate) : e.dateText;
  const venueName = e.venue ?? venueFound?.value ?? null;
  const venuePlace = [e.city, countryName(e.countryCode ?? series.usualCountry)].filter(Boolean).join(", ");
  const tile = e.startDate ? dateTile(e.startDate, e.endDate) : null;
  const startsIn = e.startDate && (e.endDate ?? e.startDate) >= today ? Math.round((Date.parse(e.startDate) - Date.parse(today)) / 86_400_000) : null;
  const cfs = cfsState(cfsDeadline, cfsUrl, today);
  const slots =
    cfs === "open" && cfsDeadline ? W.page.slotsOpen(formatDay(cfsDeadline))
    : cfs === "open_no_date" ? W.page.slotsOpenNoDate
    : cfs === "closed" && cfsDeadline ? W.page.slotsClosed(formatDay(cfsDeadline))
    : W.page.notFound;
  const key = v.speakers.slice(0, KEY_SPEAKERS);
  const notFound = <span className={st.faint}>{W.page.notFound}</span>;

  const notesCard = (
      <section className={st.card} aria-label={W.page.notes}>
        <h2 className={st.h2}>{W.page.notes}</h2>
        {header.canEdit ? <NotesEditor editionId={e.id} initial={v.notes} /> : v.notes ? <NotesView text={v.notes} /> : <span className={st.muted}>{W.page.notesPlaceholder}</span>}
      </section>
  );
  const accountsCard = (
      <section className={st.card} aria-label={W.page.accounts}>
        <h2 className={st.h2}>
          {W.page.accounts}
          <span className={st.count}>{v.accounts.length}</span>
        </h2>
        {v.accounts.some((a) => a.securaCrm) ? <span className={st.small}>{W.page.securaCrmCount(v.accounts.filter((a) => a.securaCrm).length)}</span> : null}
        {v.accounts.length ? (
          <>
            {/* Owner, 19 Nov 2026: the accounts attending split by tier (Tier 1, 2, 3; accounts not scored yet last). */}
            {([1, 2, 3, null] as const).map((t) => {
              const group = v.accounts.filter((a) => (t === null ? a.tier !== 1 && a.tier !== 2 && a.tier !== 3 : a.tier === t));
              if (!group.length) return null;
              return (
                <div key={String(t)} className={st.tierGroup}>
                  <h3 className={st.tierHead}>
                    {t === null ? W.page.tierNone : W.page.tier(t)}
                    <span className={st.count}>{group.length}</span>
                  </h3>
                  <div className={st.accGrid}>
                    {group.map((a) => (
                      <span key={a.id} className={st.accRow}>
                        <CountryFlag code={a.countryCode} name={countryName(a.countryCode)} />
                        <Link className={st.link} href={`/accounts/${a.id}`}>
                          {a.name}
                        </Link>
                        {a.securaCrm ? <Tag>{W.page.securaCrmTag}</Tag> : null}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
            <span className={st.small}>{v.accounts.every((a) => a.pending) ? W.page.accountsPending : W.page.accountsHelp}</span>
          </>
        ) : (
          <span className={st.muted}>{W.page.accountsEmpty}</span>
        )}
      </section>
  );

  return (
    <div className={st.page}>
      <nav aria-label={W.page.crumbLabel}>
        <ol className={st.crumbs}>
          <li>
            <Link href="/events">{W.page.back}</Link>
          </li>
          <li>
            <Link href={`/events/series/${series.id}`}>{W.page.crumbSeries(series.name)}</Link>
          </li>
          <li aria-current="page">{header.title}</li>
        </ol>
      </nav>
      <header className={st.evHead}>
        <div className={st.evTitle}>
          <h1>{header.title}</h1>
          {series.nameOriginal ? (
            <span className={st.muted} title={W.page.originalName}>
              {originalTitle(series.nameOriginal, e.label)}
            </span>
          ) : null}
          <Link className={st.seriesLink} href={`/events/series/${series.id}`}>
            {W.page.seriesLink}
            <ArrowRight />
          </Link>
          <div className={st.evFlags}>
            {v.priority === "high" ? <span className={st.hpflag}>{W.highPriority}</span> : <PriorityMark p={v.priority} />}
            <SegmentTagsV9 segments={series.segments} />
            {series.closedToCompanies ? <span className={st.closedTag}>{W.closed.tag}</span> : null}
            {startsIn !== null ? <span className={st.muted}>{W.startsIn(startsIn)}</span> : null}
          </div>
          {series.closedToCompanies ? (
            <div className={st.closedNote} role="note">
              <b>{W.closed.tag}</b>
              <span className={st.small}>{W.closed.help}</span>
              {series.closedProof ? <span className={st.small}>{`“${series.closedProof.words}”`}</span> : null}
              {closedUrl ? (
                <a className={`${st.link} ${st.small}`} href={closedUrl} target="_blank" rel="noreferrer noopener">
                  {W.allPage.scaleSource}
                </a>
              ) : null}
              {header.canEdit ? <ReopenCompaniesButton seriesId={series.id} /> : null}
            </div>
          ) : null}
        </div>
        {/* Owner, 10 Dec 2026: no Open website here (the details card links the site); Edit details is a pen button. */}
        <div className={st.evActions}>
          {header.canEdit ? (
            <label className={st.field}>
              <span className={st.small}>{W.attendance}</span>
              <AttendanceSelect editionId={e.id} value={v.attendance} label={`${W.attendance}, ${header.title}`} large />
            </label>
          ) : null}
          {header.canEdit ? (
            <EditDetailsButton
              icon
              editionId={e.id}
              seriesId={series.id}
              current={{
                name: series.name,
                website,
                websiteOwn: e.url,
                start: e.datePrecision === "day" ? e.startDate : null,
                end: e.datePrecision === "day" ? e.endDate : null,
                city: e.city,
                country: e.countryCode ?? series.usualCountry,
                countryOwn: e.countryCode,
                venue: e.venue,
                organiserEmail: e.organiserEmail,
                cfsDeadline: e.cfsDeadline,
                cfsUrl: e.cfsUrl,
                segments: series.segments,
                segmentsFromAccounts: series.segmentsFromAccounts,
                segmentsSetBy: segSetBy ? W8.segmentSetBy(segSetBy.by, segSetBy.at ? formatDay(segSetBy.at) : null) : series.segmentsHand !== null ? W8.segmentSetBy(null, null) : null,
              }}
            />
          ) : null}
        </div>
      </header>

      {/* Details card (owner, 10 Dec 2026, canvas option B): when and where on the left, the facts on the right. */}
      <section className={st.edCard} aria-label="Details">
        <div className={st.edWhen}>
          <div className={st.edDateRow}>
            {tile ? (
              <div className={st.edTile}>
                <span className={st.edTileMonth}>{tile.month}</span>
                <span className={st.edTileDays}>{tile.days}</span>
                <span className={st.edTileWeek}>{tile.weekdays}</span>
              </div>
            ) : (
              <span className={st.edBig}>{dates ?? W.page.notFound}</span>
            )}
            <div className={st.edDateText}>
              {tile ? <span className={st.edDim}>{W.page.days(tile.length)}</span> : null}
              {startsIn !== null ? <span>{W.startsIn(startsIn)}</span> : null}
            </div>
          </div>
          <div className={st.edVenue}>
            <PinIcon />
            <div className={st.edStack}>
              <span className={st.edDim}>{W.page.venue}</span>
              <span className={st.edBig}>{venueName ?? W.page.notFound}</span>
              {venuePlace ? <span className={st.edDim}>{venuePlace}</span> : null}
            </div>
          </div>
          {venueFound?.sourceUrl ? (
            <a className={st.edSourceDark} href={venueFound.sourceUrl} target="_blank" rel="noreferrer noopener" title={venueFound.words || undefined}>
              {W.allPage.scaleSource}
            </a>
          ) : null}
        </div>

        <div className={st.edFacts}>
          <div className={st.edGrid}>
            <div className={st.kf}>
              <span className={st.small}>{W.page.details.website}</span>
              {website ? (
                <a className={st.edSite} href={website} target="_blank" rel="noreferrer noopener" title={W.page.opensNewTab}>
                  <GlobeIcon />
                  <span className={st.edSiteName}>{domainOf(website)}</span>
                  <NewTabIcon label={W.page.opensNewTab} />
                </a>
              ) : (
                notFound
              )}
            </div>
            <div className={st.kf}>
              <span className={st.small}>{W.page.details.organiser}</span>
              {header.organiserName ? (
                <span>{header.organiserName}</span>
              ) : organiserFound?.organiserAccountId && organiserFoundName ? (
                <Link className={st.link} href={`/accounts/${organiserFound.organiserAccountId}`}>
                  {organiserFoundName}
                </Link>
              ) : organiserFoundName && organiserFoundName.includes("@") ? (
                <a className={st.link} href={`mailto:${organiserFoundName}`}>
                  {organiserFoundName}
                </a>
              ) : organiserFoundName ? (
                <span>{organiserFoundName}</span>
              ) : e.organiserEmail ? null : (
                notFound
              )}
              {e.organiserEmail ? (
                <a className={`${st.link} ${st.small}`} href={`mailto:${e.organiserEmail}`}>
                  {e.organiserEmail}
                </a>
              ) : null}
            </div>
            {/* S-local-108: cadence with its proof, behind Source. */}
            <div className={st.kf}>
              <span className={st.small}>{W.page.details.cadence}</span>
              {cadenceProof ? (
                <>
                  <span>{W.page.cadence[series.cadence] ?? series.cadence}</span>
                  {cadenceProof.basis === "editions" ? (
                    <span className={st.small}>{W.page.cadenceFromEditions}</span>
                  ) : (
                    <details className={st.edSource}>
                      <summary>{W.allPage.scaleSource}</summary>
                      <span className={st.edQuote}>
                        {`“${cadenceProof.words}”`}
                        {cadenceProof.pageUrl ? (
                          <>
                            {" · "}
                            <a href={cadenceProof.pageUrl} target="_blank" rel="noreferrer noopener">
                              {W.page.openThePage}
                            </a>
                          </>
                        ) : null}
                      </span>
                    </details>
                  )}
                </>
              ) : (
                <span className={st.faint}>{W.page.cadenceNotProven}</span>
              )}
            </div>
            <div className={st.kf}>
              <span className={st.small}>{W.page.details.slots}</span>
              <span className={cfs === "not_found" ? st.faint : undefined}>{slots}</span>
              <Found d={cfsDeadlineFound ?? cfsUrlFound} />
            </div>
            {/* S-local-123 (owner, 15 Dec 2026): booth rates, typed by the team, edited in place. */}
            <div className={st.kf}>
              <span className={st.small}>{W.page.booth.label}</span>
              <BoothRatesEdit editionId={e.id} initial={booth.text} meta={booth.meta} canEdit={header.canEdit} />
            </div>
          </div>
          <div className={st.edPartners}>
            <span className={st.small}>{W.page.details.partners}</span>
            {v.partners.length ? (
              <>
                {v.partners.map((p) => (
                  <PartnerPill key={p.partnerId} p={p} />
                ))}
                {v.partners.some((p) => p.isPriority) ? <span className={st.edKey}>{W.page.priorityKey}</span> : null}
              </>
            ) : (
              notFound
            )}
          </div>
        </div>
      </section>
      {tabs}

      {view === "accounts" ? (
        accountsCard
      ) : view === "notes" ? (
        notesCard
      ) : (
        <div className={st.cols}>
          <div className={st.col}>
            <section className={st.card} aria-label={W.page.synopsis}>
              <div className={st.sec}>
                <h2 className={st.h2}>
                  <span className={st.aiMark}>AI</span>
                  {W.page.synopsis}
                </h2>
                {synopsis ? <span className={st.small}>{W.page.synopsisWritten(formatDay(synopsis.builtAt))}</span> : null}
              </div>
              {synopsis ? <p className={st.synopsis}>{synopsis.text}</p> : <span className={st.muted}>{W.page.synopsisEmpty}</span>}
              <div className={st.noteActions}>
                <span className={st.small}>{W.page.synopsisSource}</span>
                {canWrite ? <WriteNowButton step="event_synopsis" itemKey={e.id} /> : null}
              </div>
            </section>

            <EditionPendingCard editionId={e.id} editionTitle={header.title} />

            {research.length ? (
              <section className={st.card} aria-label={W.page.research.title}>
                <h2 className={st.h2}>
                  {W.page.research.title}
                  <span className={st.count}>{`${EVENT_REVIEW_WORDS.pendingReview} ${research.length}`}</span>
                </h2>
                <span className={st.small}>{EVENT_REVIEW_WORDS.howTo}</span>
                <div>
                  {research.map((r) => (
                    <div key={`${r.kind}:${r.id}`} className={st.spk}>
                      <span>
                        <b>{r.what}</b>: {r.value}
                        {r.basis ? <span className={st.small}>{` · ${r.basis}`}</span> : null}
                      </span>
                      <blockquote className={st.quote}>{`“${r.words}”`}</blockquote>
                      {r.sourceUrl ? (
                        <a className={`${st.link} ${st.small}`} href={r.sourceUrl} target="_blank" rel="noreferrer noopener">
                          {W.allPage.scaleSource}
                        </a>
                      ) : null}
                      {header.canEdit ? <EditionRowReview row={{ kind: r.kind, id: r.id }} label={`${r.what}: ${r.value}`} /> : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          <div className={st.col}>
            {/* S-local-105 (owner, 20 Nov 2026): agenda sessions about drones, with every speaker as the agenda names them. */}
            <section className={st.card} aria-label={W.page.droneSessions}>
              <h2 className={st.h2}>
                {W.page.droneSessions}
                {droneList.length ? <span className={st.count}>{droneList.length}</span> : null}
              </h2>
              {droneList.length ? (
                <div>
                  {droneList.map((x) => (
                    <div key={x.id} className={st.spk}>
                      <span style={{ fontWeight: 600 }}>{x.title}</span>
                      <span className={st.small}>
                        {[x.track, x.date ? formatDay(x.date) : null, x.topics.map((t) => W.page.sessionTopics[t as keyof typeof W.page.sessionTopics] ?? t).join(", ")].filter(Boolean).join(" · ")}
                      </span>
                      {x.speakers.map((p) => (
                        <span key={p.id} className={st.small}>
                          {W.page.sessionRoles[p.role as keyof typeof W.page.sessionRoles] ?? p.role}:{" "}
                          {p.personId ? (
                            <Link className={st.link} href={`/contacts/${p.personId}`}>
                              {p.name}
                            </Link>
                          ) : (
                            p.name
                          )}
                          {[p.title, p.organisation].filter(Boolean).length ? `, ${[p.title, p.organisation].filter(Boolean).join(", ")}` : ""}
                        </span>
                      ))}
                      {x.pageUrl ? (
                        <a className={`${st.link} ${st.small}`} href={x.pageUrl} target="_blank" rel="noreferrer noopener">
                          {W.allPage.scaleSource}
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <span className={st.muted}>
                  {!programme ? W.page.programme.notChecked : programme.published ? W.page.programme.noSessions : W.page.programme.notPublished}
                </span>
              )}
              {programme ? (
                <span className={st.small}>
                  {W.page.programme.checkedOn(formatDay(programme.checkedAt.slice(0, 10)))}
                  {programme.pageUrl ? (
                    <>
                      {" · "}
                      <a className={st.link} href={programme.pageUrl} target="_blank" rel="noreferrer noopener">
                        {W.page.programme.openPage}
                      </a>
                    </>
                  ) : null}
                </span>
              ) : null}
            </section>

            {otherList.length ? (
              <section className={st.card} aria-label={W.page.otherSessions}>
                <h2 className={st.h2}>
                  {W.page.otherSessions}
                  <span className={st.count}>{otherList.length}</span>
                </h2>
                <div>
                  {otherList.map((x) => (
                    <div key={x.id} className={st.spk}>
                      <span style={{ fontWeight: 600 }}>{x.title}</span>
                      <span className={st.small}>
                        {[x.track, x.date ? formatDay(x.date) : null, x.topics.map((t) => W.page.sessionTopics[t as keyof typeof W.page.sessionTopics] ?? t).join(", ")].filter(Boolean).join(" · ")}
                      </span>
                      {x.speakers.map((p) => (
                        <span key={p.id} className={st.small}>
                          {W.page.sessionRoles[p.role as keyof typeof W.page.sessionRoles] ?? p.role}:{" "}
                          {p.personId ? (
                            <Link className={st.link} href={`/contacts/${p.personId}`}>
                              {p.name}
                            </Link>
                          ) : (
                            p.name
                          )}
                          {[p.title, p.organisation].filter(Boolean).length ? `, ${[p.title, p.organisation].filter(Boolean).join(", ")}` : ""}
                        </span>
                      ))}
                      {x.pageUrl ? (
                        <a className={`${st.link} ${st.small}`} href={x.pageUrl} target="_blank" rel="noreferrer noopener">
                          {W.allPage.scaleSource}
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section className={st.card} aria-label={W.page.speakers}>
              <h2 className={st.h2}>
                {W.page.speakers}
                {v.speakersTotal ? <span className={st.count}>{W.page.speakersOf(key.length, v.speakersTotal)}</span> : null}
              </h2>
              {key.length ? (
                <div>
                  {key.map((s) => (
                    <div key={s.personId} className={st.spk}>
                      <Link className={st.link} href={`/contacts/${s.personId}`} style={{ fontWeight: 600 }}>
                        {s.name}
                      </Link>
                      {s.title || s.countryCode ? (
                        <span className={`${st.small} ${st.spkTitle}`} title={s.title ?? undefined}>
                          <CountryFlag code={s.countryCode} name={countryName(s.countryCode)} />
                          {s.title ? <span className={st.ellipsis}>{s.title}</span> : null}
                        </span>
                      ) : null}
                      {s.session ? <span className={st.spkSession}>{s.session}</span> : null}
                    </div>
                  ))}
                </div>
              ) : (
                <span className={st.muted}>{v.speakersAll ? W.page.speakersNoneKey(v.speakersAll) : W.page.speakersEmpty}</span>
              )}
              {v.programmeUrl ? (
                <a className={kitStyles.btn} href={v.programmeUrl} target="_blank" rel="noreferrer noopener" style={{ justifyContent: "center" }}>
                  {W.page.fullProgram} <NewTabIcon label={W.page.opensNewTab} />
                </a>
              ) : null}
            </section>

            <section className={st.card} aria-label={W.page.cfs}>
              <h2 className={st.h2}>{W.page.cfs}</h2>
              <span className={st.muted}>
                {cfs === "open" || cfs === "open_no_date" ? W.page.cfsOpen(cfsDeadline ? formatDay(cfsDeadline) : null) : cfs === "closed" && cfsDeadline ? W.page.cfsClosed(formatDay(cfsDeadline)) : W.page.cfsNone}
              </span>
              {cfsUrl && (cfs === "open" || cfs === "open_no_date") ? (
                <a className={kitStyles.btn} href={cfsUrl} target="_blank" rel="noreferrer noopener" style={{ justifyContent: "center" }}>
                  {W.page.applyToSpeak} <NewTabIcon label={W.page.opensNewTab} />
                </a>
              ) : (
                <button type="button" className={kitStyles.btn} disabled aria-disabled="true" style={{ justifyContent: "center" }}>
                  {W.page.applyToSpeak}
                </button>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
