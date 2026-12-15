import "server-only";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import {
  DataTable,
  EmptyState,
  H3,
  KeyFields,
  LinkButton,
  Muted,
  Num,
  PageHeader,
  Pager,
  QuickViews,
  RecordLayout,
  Section,
  Small,
  Stack,
  StatusLine,
  Tabs,
  TextLink,
  formatDay,
  kitStyles,
  listParams,
  type Column,
} from "@/shared/kit";
import { countryName } from "@/shared/shell/scope";
import { getEditionPartners } from "@/modules/partners/server";
import { Icon } from "@/shared/shell/icons";
import { EVENT_WORDS, V7_EVENT_WORDS as W } from "@/shared/ui/words";
import { EVENTS_V8_WORDS as W8 } from "@/shared/ui/words-v8-events";
import { dateRange } from "../rules/v8";
import { AttendingSelect } from "../ui/v8-controls";
import st from "../ui/events-v8.module.css";
import { PendingReviewMark } from "../ui/event-proof";
import { PartnerChips, SegmentTags } from "./v8-panels";
import { EditionPageV9 } from "./v9-edition";
import { editionTitle } from "../rules/format";
import { goNoGoText, money, outcomeState } from "../rules/v7";
import { AddAttendeesButton, AddEditionButton, AddMeetingButton, DecideGoNoGoButton, MeetingStatusButtons } from "../ui/v7-forms";
import {
  getDockVendors,
  getEditionExhibitors,
  getEditionHeader,
  getEditionMeetings,
  getEditionOutcomes,
  getEditionPeople,
  getSeriesRecord,
  listOwnerOptions,
  type EditionHeader,
  type ExhibitorRow,
  type MeetingRow,
  type PersonAtEdition,
  type SeriesEditionRow,
  type V7Edition,
} from "./v7-queries";

type SearchParams = Record<string, string | string[] | undefined>;

const place = (city: string | null, country: string | null) => [city, countryName(country)].filter(Boolean).join(", ");
const goNoGo = (d: Parameters<typeof goNoGoText>[0], k: Parameters<typeof goNoGoText>[1]) => goNoGoText(d, k, W);
const dateOr = (e: Pick<V7Edition, "dateText">) => e.dateText ?? W.notFound;

/** A rail block as on the boards: title + count, a few names, "+N more". */
function RailList({ title, count, items, foot }: { title: string; count?: number; items: ReactNode[]; foot?: ReactNode }) {
  const shown = items.slice(0, 3);
  return (
    <section>
      <Stack gap={2}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "var(--s3)" }}>
          <H3>{title}</H3>
          {count !== undefined ? <Small>{count.toLocaleString("en-GB")}</Small> : null}
        </div>
        {shown.map((it, i) => (
          <span key={i}>{it}</span>
        ))}
        {items.length > shown.length ? <Small>{W.more(items.length - shown.length)}</Small> : null}
        {foot}
      </Stack>
    </section>
  );
}

/* =====================================================================
 * /events
 * ===================================================================== */

/* =====================================================================
 * /events/series/[id]
 * ===================================================================== */

export async function SeriesRecordPanel({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rec = await getSeriesRecord(id);
  if (!rec) notFound();
  const { series, next, last } = rec;
  const outcomes = await getEditionOutcomes(rec.editions.filter((e) => e.past).map((e) => e.id));
  const suggestedYear = Math.max(new Date().getUTCFullYear(), ...rec.editions.map((e) => (e.year ?? 0) + 1));
  const context = [W.seriesContext, place(series.usualCity, series.usualCountry), series.cadence === "one_off" ? W.cadence.one_off : W.cadence[series.cadence].toLowerCase()].filter(Boolean).join(", ");

  const goCell = (e: SeriesEditionRow) => {
    if (e.past && (!e.participation || e.participation.decision !== "go")) return <Muted>{W.didNotAttend}</Muted>;
    if (e.past && outcomes.get(e.id)) return <TextLink href={`/events/${e.id}/outcome`}>{goNoGo(e.participation?.decision, e.participation?.kind)}</TextLink>;
    return goNoGo(e.participation?.decision, e.participation?.kind);
  };
  const cols: Column<SeriesEditionRow>[] = [
    { key: "edition", header: W.col.edition, cell: (e) => <TextLink href={`/events/${e.id}`}>{editionTitle(series.name, e.label, series.nameOriginal)}</TextLink> },
    { key: "date", header: W.col.date, cell: (e) => (e.dateText ? <Num>{e.dateText}</Num> : W.notFound) },
    { key: "status", header: W.col.status, cell: (e) => W.editionStatus[e.status] },
    { key: "there", header: W.col.agenciesThere, cell: (e) => (e.agenciesThere > 0 ? <><Num>{e.agenciesThere}</Num> {W.presented}</> : <Muted>{e.past ? "0" : W.notPublished}</Muted>) },
    { key: "go", header: W.col.goNoGo, cell: goCell },
  ];

  return (
    <>
      <PageHeader title={series.name} description={context} actions={<AddEditionButton seriesId={series.id} suggestedYear={suggestedYear} />} />
      <StatusLine items={[next ? W.nextEditionLine(W.editionStatus[next.status], dateOr(next)) : W.noNextEdition]} />
      <KeyFields
        fields={[
          { label: W.kfEditions, value: <Num>{rec.editions.length}</Num>, note: W.kfEditionsNote },
          { label: W.kfNextEdition, value: next ? dateOr(next) : W.notFound, note: next ? W.editionStatus[next.status] : undefined },
          { label: W.kfAgenciesLastTime, value: <Num>{last?.agenciesThere ?? 0}</Num>, note: last ? W.presentedIn(last.label) : undefined },
          { label: W.kfReturning, value: <Num>{rec.returning.length}</Num>, note: W.kfReturningNote, help: W.returningHelp },
        ]}
      />
      <RecordLayout
        main={
          <>
            <Section title={W.editionsTitle} icon={<Icon name="events" size={16} />} id="editions">
              <DataTable
                caption={W.editionsTitle}
                columns={cols}
                rows={rec.editions}
                rowKey={(e) => e.id}
                empty={<EmptyState title={W.noneYet} />}
                foot={rec.editions.length ? <span>Newest first</span> : undefined}
                howToRead={[
                  { term: W.col.edition, text: "One edition of this series; opens its page. Newest first." },
                  { term: W.col.date, text: "The day the edition starts, or only its month or year when that is all that is known; Not found yet when nothing is." },
                  { term: W.col.status, text: "Expected until the organiser publishes dates, then Confirmed, Past or Cancelled." },
                  { term: W.col.agenciesThere, text: "Accounts in the app seen at the edition, through their people or listed as a company, each counted once. Not published yet means no list is saved for an edition still to come." },
                  { term: W.col.goNoGo, text: "Our decision for the edition and how we take part. A past edition without a Go says Secura did not attend; a past Go links to its outcome when there is one." },
                ]}
              />
            </Section>
            <Section title={W.returningTitle} icon={<Icon name="contacts" size={16} />} id="returning" description={W.returningHelp}>
              {rec.returning.length === 0 ? (
                <EmptyState title={W.noneYet}>{W.returningEmpty}</EmptyState>
              ) : (
                <DataTable
                  caption={W.returningTitle}
                  columns={[
                    { key: "name", header: W.col.contact, cell: (r) => <TextLink href={`/people/${r.personId}`}>{r.name}</TextLink> },
                    { key: "n", header: W.col.editions, align: "right", cell: (r) => <Num>{r.editions}</Num> },
                  ]}
                  rows={rec.returning}
                  rowKey={(r) => r.personId}
                  howToRead={[
                    { term: W.col.contact, text: "A person seen at two or more editions of this event; opens their contact page." },
                    { term: W.col.editions, text: "How many editions of this event the person was seen at, most first. Appearances still pending review count; undone ones do not." },
                  ]}
                />
              )}
            </Section>
          </>
        }
        rail={
          <>
            <RailList title={W.organiser} items={[rec.organiserName && series.organiserAccountId ? <TextLink href={`/accounts/${series.organiserAccountId}`}>{rec.organiserName}</TextLink> : <Muted>{W.notFound}</Muted>]} />
            {series.website ? <RailList title={EVENT_WORDS.eventWebsite} items={[<TextLink key="w" href={series.website} external>{series.website.replace(/^https?:\/\//, "")}</TextLink>]} /> : null}
          </>
        }
      />
    </>
  );
}

/* =====================================================================
 * /events/[editionId] and its tabs
 * ===================================================================== */

export type EditionTab = "overview" | "accounts" | "exhibitors" | "notes" | "programme" | "attendees" | "meetings" | "outcome";
const TAB_PATH: Record<EditionTab, string> = {
  overview: "",
  accounts: "/accounts",
  exhibitors: "/exhibitors",
  notes: "/notes",
  programme: "/programme",
  attendees: "/attendees",
  meetings: "/meetings",
  outcome: "/outcome",
};
/** Owner, 19 Nov 2026: Programme, Meetings and Outcome are switched off on the event page for now; their links open Overview. */
const HIDDEN_TABS = new Set<EditionTab>(["programme", "meetings", "outcome"]);
/**
 * Owner, 10 Dec 2026: the tab bar is Overview, Accounts (accounts attending), Exhibitors, Notes. Attendees left the bar;
 * its page still answers for the links that open it with a quick view (Champions, Leads, Customers).
 */
const SHOWN_TABS: EditionTab[] = ["overview", "accounts", "exhibitors", "notes"];


export async function EditionRecordPanel({ params, tab, searchParams }: { params: Promise<{ id: string }>; tab: EditionTab; searchParams?: Promise<SearchParams> }) {
  const { id } = await params;
  const header = await getEditionHeader(id);
  if (!header) notFound();
  if ("seriesId" in header) redirect(`/events/series/${header.seriesId}`);
  if (HIDDEN_TABS.has(tab)) redirect(`/events/${header.edition.id}`);
  const sp = searchParams ? await searchParams : {};
  const owners = header.canEdit ? await listOwnerOptions() : [];
  const { edition, series, participation: p } = header;
  const base = `/events/${edition.id}`;

  const datesText = edition.startDate ? dateRange(edition.startDate, edition.endDate) : edition.dateText;
  const contextParts = [series.eventType ? W.eventType[series.eventType] : null, place(edition.city, edition.countryCode), datesText, W.cadence[series.cadence]].filter(Boolean).join(" · ");
  const contextLink =
    tab === "overview" && header.previous ? (
      <TextLink href={`/events/${header.previous.id}`}>{W.previousEdition(header.previous.label)}</TextLink>
    ) : (
      <TextLink href={`/events/series/${series.id}`}>{W.seriesLink(series.name)}</TextLink>
    );
  const website = edition.url ?? series.website;
  const editionTabs = (
    <Tabs
      label="Edition"
      active={`${base}${TAB_PATH[tab]}`}
      items={SHOWN_TABS.map((t) => ({ label: W.tabs[t], href: `${base}${TAB_PATH[t]}` }))}
    />
  );
  // S-local-91: the Overview tab is the event page from board V15_EventPage.
  if (tab === "overview" || tab === "accounts" || tab === "notes") return <EditionPageV9 header={header} tabs={editionTabs} view={tab} />;
  const partners = await getEditionPartners(edition.id);

  const body =
    tab === "programme" ? await programmeTab(header)
    : tab === "exhibitors" ? await exhibitorsTab(header)
    : tab === "attendees" ? await attendeesTab(header, sp)
    : tab === "meetings" ? await meetingsTab(header, owners)
    : await outcomeTab(header);

  return (
    <>
      <PageHeader
        title={header.title}
        description={
          <>
            {contextParts ? `${contextParts} · ` : ""}
            {contextLink}
          </>
        }
        actions={
          <>
            {header.canEdit ? <AttendingSelect editionId={edition.id} decision={p?.decision ?? "undecided"} /> : null}
            {website ? (
              <a className={kitStyles.btn} href={website} target="_blank" rel="noreferrer noopener">
                {W8.openWebsite} ↗
              </a>
            ) : null}
            {header.canEdit ? (
              <DecideGoNoGoButton
                editionId={edition.id}
                owners={owners}
                variant="secondary"
                current={p ? { decision: p.decision, kind: p.kind, ownerUserId: p.ownerUserId, budget: p.budget, currency: p.currency, note: p.note } : null}
              />
            ) : null}
          </>
        }
      />
      <div className={st.headerTags}>
        <SegmentTags segments={series.segments} />
        <StatusLine items={[W.editionStatus[edition.status], p && p.decision !== "undecided" ? goNoGo(p.decision, p.kind) : W.goNoGoLine.undecided]} />
        {partners.length ? (
          <>
            <Small>{W8.partnersAttending}:</Small>
            <PartnerChips partners={partners} />
          </>
        ) : null}
      </div>
      <Tabs
        label="Edition"
        active={`${base}${TAB_PATH[tab]}`}
        items={SHOWN_TABS.map((t) => ({ label: W.tabs[t], href: `${base}${TAB_PATH[t]}` }))}
      />
      {body}
    </>
  );
}

/** Exhibitors of this edition, else of the previous one (lists are often published late). */
async function exhibitorsOrPrevious(h: EditionHeader): Promise<{ rows: ExhibitorRow[]; label: string; fromPrevious: boolean }> {
  const own = await getEditionExhibitors(h.edition.id);
  if (own.length > 0 || !h.previous) return { rows: own, label: h.edition.label, fromPrevious: false };
  return { rows: await getEditionExhibitors(h.previous.id), label: h.previous.label, fromPrevious: true };
}
const PROGRAMME_ROLES = new Set(["speaker", "panellist", "organiser"]);

async function programmeTab(h: EditionHeader) {
  const people = (await getEditionPeople(h.edition.id)).filter((x) => PROGRAMME_ROLES.has(x.role));
  const prev = h.previous ? await getEditionExhibitors(h.previous.id) : [];
  const cols: Column<PersonAtEdition>[] = [
    {
      key: "contact",
      header: W.col.contact,
      cell: (r) => (
        <Stack gap={1}>
          <TextLink href={`/people/${r.personId}`}>{r.personName}</TextLink>
          {r.pending ? <PendingReviewMark /> : null}
        </Stack>
      ),
    },
    { key: "account", header: W.col.account, cell: (r) => (r.accountId ? <TextLink href={`/accounts/${r.accountId}`}>{r.accountName}</TextLink> : <Muted>{W.notFound}</Muted>) },
    { key: "role", header: W.col.roleAtEvent, cell: (r) => EVENT_WORDS.appearanceRoles[r.role] },
    { key: "topic", header: W.col.topic, cell: (r) => r.topic ?? <Muted>{W.notFound}</Muted> },
  ];
  return (
    <RecordLayout
      main={
        <Section title={W.programme} icon={<Icon name="events" size={16} />} id="programme" action={people.length ? <LinkButton href="/add-page">{W.addProgramme}</LinkButton> : undefined}>
          {people.length === 0 ? (
            <EmptyState title={W.notPublished} action={<LinkButton href="/add-page">{W.addProgramme}</LinkButton>}>
              {W.programmeEmptyText(h.edition.label)}
            </EmptyState>
          ) : (
            <DataTable
              caption={W.programme}
              columns={cols}
              rows={people}
              rowKey={(r) => r.appearanceId}
              howToRead={[
                { term: W.col.contact, text: "A speaker, panellist or organiser on the edition's programme. Pending review means nobody has kept the row yet." },
                { term: W.col.account, text: "The account where the person works now; Not found yet when no current job is recorded." },
                { term: W.col.roleAtEvent, text: "Speaker, Panelist or Organizer, as the programme lists them." },
                { term: W.col.topic, text: "The talk or panel topic from the programme; Not found yet when none is saved." },
              ]}
            />
          )}
        </Section>
      }
      rail={
        <RailList
          title={W.lastEdition}
          items={[h.previous ? W.lastEditionLine(h.previous.label, prev.length) : <Muted>{W.noPrevious}</Muted>]}
          foot={h.previous && prev.length ? <TextLink href={`/events/${h.previous.id}/exhibitors`}>{W.seeExhibitors}</TextLink> : undefined}
        />
      }
    />
  );
}

async function exhibitorsTab(h: EditionHeader) {
  const ex = await exhibitorsOrPrevious(h);
  const withDock = ex.rows.filter((r) => r.docks.length > 0);
  const vendors = [...new Set(withDock.flatMap((r) => r.docks))].sort();
  const country = h.edition.countryCode ?? h.series.usualCountry;
  const cols: Column<ExhibitorRow>[] = [
    {
      key: "account",
      header: W.col.account,
      cell: (r) => (
        <Stack gap={1}>
          <TextLink href={`/accounts/${r.accountId}`}>{r.accountName}</TextLink>
          {r.pending ? <PendingReviewMark /> : null}
        </Stack>
      ),
    },
    {
      key: "showed",
      header: W.col.whatShowed,
      cell: (r) => (
        <Stack gap={1}>
          <span>{r.words}</span>
          <Small>
            {EVENT_WORDS.presenceRoles[r.role]}, <TextLink href={`/pages/${r.sourceItemId}`}>Source</TextLink>
          </Small>
        </Stack>
      ),
    },
    { key: "dock", header: W.col.dock, cell: (r) => (r.docks.length ? r.docks.join(", ") : <Muted>{W.noneFound}</Muted>) },
  ];
  return (
    <RecordLayout
      main={
        <Section title={W.exhibitors} icon={<Icon name="events" size={16} />} id="exhibitors" description={ex.fromPrevious ? W.showingEdition(h.edition.label, ex.label) : undefined}>
          <DataTable
            caption={W.exhibitors}
            columns={cols}
            rows={ex.rows}
            rowKey={(r) => r.id}
            empty={<EmptyState title={W.noExhibitors}>{W.noExhibitorsText}</EmptyState>}
            foot={ex.rows.length ? <span>{W.agenciesAt(new Set(ex.rows.map((r) => r.accountId)).size, ex.label)}</span> : undefined}
            howToRead={[
              { term: W.col.account, text: "An account listed at the edition as a company. When this edition's list is not saved yet, the last edition's list is shown. Accounts with a dock come first." },
              { term: W.col.whatShowed, text: "The words on the saved page about the account, with its role (Exhibitor, Presenter, Delegation, Sponsor or Organiser) and a link to the page." },
              { term: W.col.dock, text: "Dock makers named in the account's dock facts, Verified or not; Unknown when a fact names no maker, None found when there is no dock fact." },
            ]}
          />
        </Section>
      }
      rail={
        <RailList
          title={W.kfWithDock}
          count={withDock.length}
          items={withDock.length ? withDock.map((r) => <TextLink key={r.id} href={`/accounts/${r.accountId}`}>{r.accountName}</TextLink>) : [<Muted key="none">{W.noneFound}</Muted>]}
          foot={
            <>
              {vendors.length ? <Small>{vendors.join(", ")}</Small> : null}
              {country ? <TextLink href={`/countries/${country}`}>{W.marketLink(countryName(country))}</TextLink> : null}
            </>
          }
        />
      }
    />
  );
}

const ATTENDEE_VIEWS = ["all", "champions", "leads", "customers"] as const;
type AttendeeView = (typeof ATTENDEE_VIEWS)[number];

async function attendeesTab(h: EditionHeader, sp: SearchParams) {
  const lp = listParams(`/events/${h.edition.id}/attendees`, sp);
  const raw = lp.get("view");
  const view: AttendeeView = (ATTENDEE_VIEWS as readonly string[]).includes(raw) ? (raw as AttendeeView) : "all";
  const people = await getEditionPeople(h.edition.id);
  const match: Record<AttendeeView, (p: PersonAtEdition) => boolean> = { all: () => true, champions: (p) => p.isChampion, leads: (p) => p.hasOpenLead, customers: (p) => p.isCustomer };
  const rows = people.filter(match[view]);
  const shown = rows.slice(lp.offset, lp.offset + lp.pageSize);
  const targets = [...new Map(people.filter((p) => p.accountId && (p.tier === 1 || p.tier === 2)).map((p) => [p.accountId, p])).values()];
  const flags = (p: PersonAtEdition) =>
    [p.isChampion && W.flags.champion, p.hasOpenLead && W.flags.lead, p.isCustomer && W.flags.customer, (p.tier === 1 || p.tier === 2) && W.flags.target].filter(Boolean).join(", ");
  const cols: Column<PersonAtEdition>[] = [
    {
      key: "contact",
      header: W.col.contact,
      cell: (r) => (
        <Stack gap={1}>
          <TextLink href={`/people/${r.personId}`}>{r.personName}</TextLink>
          {r.pending ? <PendingReviewMark /> : null}
        </Stack>
      ),
    },
    { key: "account", header: W.col.account, cell: (r) => (r.accountId ? <TextLink href={`/accounts/${r.accountId}`}>{r.accountName}</TextLink> : <Muted>{W.notFound}</Muted>) },
    { key: "role", header: W.col.roleAtEvent, cell: (r) => EVENT_WORDS.appearanceRoles[r.role] },
    { key: "status", header: W.col.status, cell: (r) => flags(r) || <Muted>{W.none}</Muted> },
  ];
  return (
    <RecordLayout
      main={
        <Section title={W.attendees} icon={<Icon name="events" size={16} />} id="attendees" action={h.canEdit ? <AddAttendeesButton editionId={h.edition.id} /> : undefined}>
          {people.length > 0 ? (
            <QuickViews
              items={ATTENDEE_VIEWS.map((v) => ({ label: W.views[v], href: lp.href({ view: v === "all" ? null : v }), count: people.filter(match[v]).length, active: v === view }))}
            />
          ) : null}
          <DataTable
            caption={W.attendees}
            columns={cols}
            rows={shown}
            rowKey={(r) => r.appearanceId}
            empty={people.length === 0 ? <EmptyState title={W.noAttendees}>{W.noAttendeesText}</EmptyState> : <EmptyState title="No attendees match this view." action={<TextLink href={lp.href({ view: null })}>{W.views.all}</TextLink>} />}
            foot={rows.length > 0 ? <Pager page={lp.page} pageSize={lp.pageSize} total={rows.length} hrefFor={(p) => lp.href({ page: p })} sortNote="champions and leads first" /> : undefined}
            howToRead={[
              { term: W.col.contact, text: "A person listed at the edition in any role; opens their contact page. Pending review means nobody has kept the row yet." },
              { term: W.col.account, text: "The account where the person works now; Not found yet when no current job is recorded." },
              { term: W.col.roleAtEvent, text: "Speaker, Panelist, Attendee, Exhibitor or Organizer." },
              { term: W.col.status, text: "Champion: the person is a Champion at that account. Lead: the account is an MQL. Customer: the account is a live customer in the CRM. Target account: the account is Tier 1 or 2. Champions come first, then leads." },
            ]}
          />
        </Section>
      }
      rail={
        <RailList
          title={W.targetExpected}
          count={targets.length}
          items={targets.length ? targets.map((t) => <TextLink key={t.accountId} href={`/accounts/${t.accountId}`}>{t.accountName}</TextLink>) : [<Muted key="none">{W.noneKnownYet}</Muted>]}
        />
      }
    />
  );
}

async function meetingsTab(h: EditionHeader, owners: Array<{ id: string; name: string }>) {
  const [meetings, ex] = await Promise.all([getEditionMeetings(h.edition.id), exhibitorsOrPrevious(h)]);
  const docks = await getDockVendors([...new Set(ex.rows.map((r) => r.accountId))]);
  const toMeet = [...new Map(ex.rows.filter((r) => (docks.get(r.accountId) ?? []).length > 0).map((r) => [r.accountId, r])).values()];
  const when = (iso: string | null) => (iso ? `${formatDay(iso)}, ${iso.slice(11, 16)}` : W.notFound);
  const cols: Column<MeetingRow>[] = [
    { key: "contact", header: W.col.contact, cell: (r) => <TextLink href={`/people/${r.personId}`}>{r.personName}</TextLink> },
    { key: "account", header: W.col.account, cell: (r) => <TextLink href={`/accounts/${r.accountId}`}>{r.accountName}</TextLink> },
    { key: "when", header: W.col.when, cell: (r) => <Num>{when(r.meetAt)}</Num> },
    { key: "owner", header: W.col.owner, cell: (r) => r.ownerName ?? <Muted>{W.notSet}</Muted> },
    { key: "goal", header: W.col.goal, cell: (r) => r.goal ?? <Muted>{W.notSet}</Muted> },
    {
      key: "status",
      header: W.col.status,
      cell: (r) => (
        <Stack gap={1}>
          <span>{W.meetingStatus[r.status]}</span>
          {h.canEdit ? <MeetingStatusButtons meetingId={r.id} status={r.status} /> : null}
        </Stack>
      ),
    },
  ];
  return (
    <RecordLayout
      main={
        <Section title={W.meetings} icon={<Icon name="events" size={16} />} id="meetings" action={h.canEdit ? <AddMeetingButton editionId={h.edition.id} owners={owners} /> : undefined}>
          <DataTable
            caption={W.meetings}
            columns={cols}
            rows={meetings}
            rowKey={(r) => r.id}
            empty={<EmptyState title={W.noMeetings}>{W.noMeetingsText}</EmptyState>}
            foot={meetings.length ? <span>Soonest first, no time last</span> : undefined}
            howToRead={[
              { term: W.col.contact, text: "The person we plan to meet at the edition." },
              { term: W.col.account, text: "The account the meeting is with." },
              { term: W.col.when, text: "The day and time of the meeting, soonest first; Not found yet when no time is set." },
              { term: W.col.owner, text: "Who on our side holds the meeting; Not set when nobody is chosen." },
              { term: W.col.goal, text: "What the meeting is for, as written when it was added." },
              { term: W.col.status, text: "Planned, Held or Cancelled, set by a person." },
            ]}
          />
        </Section>
      }
      rail={
        <RailList
          title={W.whoToMeet}
          count={toMeet.length}
          items={toMeet.length ? toMeet.map((r) => <TextLink key={r.accountId} href={`/accounts/${r.accountId}`}>{r.accountName}</TextLink>) : [<Muted key="none">{W.noneKnownYet}</Muted>]}
          foot={toMeet.length ? <Small>{W.exhibitedLastTime}</Small> : undefined}
        />
      }
    />
  );
}

async function outcomeTab(h: EditionHeader) {
  const ids = [h.edition.id, ...(h.previous ? [h.previous.id] : [])];
  const outcomes = await getEditionOutcomes(ids);
  const o = outcomes.get(h.edition.id);
  const state = outcomeState({ decision: o?.decision ?? null, kind: o?.kind ?? null, eventOver: o?.eventOver ?? false });
  const measured = state === "measured" && o;
  const value = (v: ReactNode, about: string) => (
    <Stack gap={1}>
      {measured ? <b>{v}</b> : null}
      <span>{about}</span>
    </Stack>
  );
  const items: Array<[string, ReactNode]> = [
    [W.cost, value(money(o?.cost ?? null, o?.currency ?? null) ?? W.notSet, W.costAbout)],
    [W.accountsMet, value(<Num>{o?.accountsMet ?? 0}</Num>, W.accountsMetAbout)],
    [W.activitySince, value(<Num>{o?.activitySince ?? 0}</Num>, W.activitySinceAbout)],
    [W.inbound, value(<Num>{o?.inboundRequests ?? 0}</Num>, W.inboundAbout)],
  ];
  const status =
    state === "undecided" ? { title: W.notStarted, text: W.notStartedUndecided }
    : state === "no_go" ? { title: W.decision.no_go, text: W.noGoText }
    : state === "before" ? { title: W.notStarted, text: W.notStartedBefore }
    : { title: W.completed, text: W.completedText };
  const prev = h.previous ? outcomes.get(h.previous.id) : undefined;
  const prevState = prev ? outcomeState({ decision: prev.decision, kind: prev.kind, eventOver: prev.eventOver }) : null;
  return (
    <RecordLayout
      main={
        <>
          <Section title={W.roi} id="roi" description={W.roiAbout}>
            <dl style={{ display: "grid", gridTemplateColumns: "minmax(0, 180px) minmax(0, 1fr)", gap: "var(--s3) var(--s4)", margin: 0 }}>
              {items.map(([k, v]) => (
                <div key={k} style={{ display: "contents" }}>
                  <dt>
                    <Muted>{k}</Muted>
                  </dt>
                  <dd style={{ margin: 0 }}>{v}</dd>
                </div>
              ))}
            </dl>
          </Section>
          <Section title={W.status} id="roi-status">
            <EmptyState title={status.title}>{status.text}</EmptyState>
          </Section>
        </>
      }
      rail={
        <RailList
          title={W.previousEditionTitle}
          items={[
            !h.previous ? <Muted key="n">{W.noPrevious}</Muted>
            : prevState === "measured" && prev ? <TextLink key="p" href={`/events/${h.previous.id}/outcome`}>{W.previousRoi(h.previous.label, prev.accountsMet)}</TextLink>
            : <Muted key="p">{W.previousNoRoi(h.previous.label)}</Muted>,
          ]}
        />
      }
    />
  );
}
