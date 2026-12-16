"use client";

import {
  createContext,
  useContext,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  ControlledModal,
  Field,
  Input,
  PageHeader,
  Select,
  Tabs,
  TextArea,
  kitStyles as k,
} from "@/shared/kit";
import { SOCIAL_WORDS as W } from "@/shared/ui/words";
import { boardColumns } from "../rules/board";
import { monthGrid, monthKey, shiftMonth } from "../rules/calendar";
import { detectMedia } from "../rules/media";
import { asksForSchedule, stageAfterTick } from "../rules/stage";
import {
  LINKEDIN_FIRST_COMMENT_MAX,
  LINKEDIN_TEXT_MAX,
  bufferLength,
  isActiveChannel,
} from "../rules/buffer";
import {
  PILLAR_COLORS,
  SOCIAL_CHANNELS,
  SOCIAL_MEDIA_MAX_BYTES,
  SOCIAL_STAGES,
  nextFreeColor,
  type PillarColor,
  type SocialChannel,
  type SocialStage,
} from "../rules/vocab";
import {
  archiveSocialPostAction,
  attachSocialMediaAction,
  createSocialPillarAction,
  createSocialPostAction,
  deleteSocialMediaAction,
  deleteSocialPostAction,
  markPostedSelfAction,
  pickUpSocialPostAction,
  sendToBufferAction,
  setSocialMediaAltAction,
  setSocialPostCopyAction,
  syncBufferPostAction,
  scheduleSocialPostAction,
  setSocialPostStageAction,
  socialUploadLinkAction,
  updateSocialPillarAction,
  updateSocialPostAction,
} from "../server/actions";
import type {
  SocialActionResult,
  SocialArchivedView,
  SocialBoardData,
  SocialMediaView,
  SocialPageView,
  SocialPillarView,
  SocialPostView,
} from "../server/types";
import { ChannelLogo } from "./channel-logo";
import s from "./social.module.css";

/** Buffer is set up (BUFFER_ACCESS_TOKEN); read by the cards. */
const BufferReady = createContext(false);

const colorClass = (c: PillarColor) => s[`c-${c}`];
const cx = (...v: Array<string | false | null | undefined>) =>
  v.filter(Boolean).join(" ");

const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
const monthLabel = (year: number, month: number) =>
  new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
const channelNames = (cs: readonly SocialChannel[]) =>
  cs.map((c) => W.channels[c]).join(", ");

function useAction() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<SocialActionResult | null>(null);
  const router = useRouter();
  const run = (
    call: () => Promise<SocialActionResult>,
    after?: (r: SocialActionResult) => void,
  ) => {
    setMessage(null);
    start(async () => {
      const r = await call();
      if (!r.ok) setMessage(r);
      if (r.ok) router.refresh();
      after?.(r);
    });
  };
  return { run, pending, message, setMessage };
}

const Message = ({ m }: { m: SocialActionResult | null }) =>
  m && !m.ok ? (
    <p className={k.errorText} role="alert">
      {m.message}
    </p>
  ) : null;

const Svg = ({
  d,
  size = 16,
  fill = false,
}: {
  d: string;
  size?: number;
  fill?: boolean;
}) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill ? "currentColor" : "none"}
    stroke={fill ? "none" : "currentColor"}
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);
const PENCIL =
  "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4";
const PLUS = "M12 5v14M5 12h14";
const PLAY = "M8 5v14l11-7z";
const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const CHEV_RIGHT = "M9 6l6 6-6 6";
const CHEV_LEFT = "M15 6l-6 6 6 6";
const CHEV_DOWN = "M6 9l6 6 6-6";
const UPLOAD = "M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4";
const CLOSE = "M6 6l12 12M18 6L6 18";
const PERSON_PLUS =
  "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.9 3.1-6 7-6s7 2.1 7 6M19 8v6M16 11h6";
const CAL = "M3.5 5h17v15h-17zM3.5 10h17M8 3v4M16 3v4";

const VIEW_HREF: Record<SocialPageView, string> = {
  pillars: "/social",
  calendar: "/social?view=calendar",
};
const VIEW_TABS = [
  { label: W.views.pillars, href: VIEW_HREF.pillars },
  { label: W.views.calendar, href: VIEW_HREF.calendar },
];

export function SocialView({
  data,
  view,
}: {
  data: SocialBoardData;
  view: SocialPageView;
}) {
  const [editId, setEditId] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<{
    id: string;
    afterCreative: boolean;
  } | null>(null);
  const [pillarDialog, setPillarDialog] = useState<{
    id: string | null;
  } | null>(null);
  const pillars = data.pillars
    .filter((p) => p.archivedAt === null)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const pillarById = new Map(data.pillars.map((p) => [p.id, p]));
  const editing = editId ? data.posts.find((p) => p.id === editId) : undefined;
  const scheduling = schedule
    ? data.posts.find((p) => p.id === schedule.id)
    : undefined;
  const pillarEditing = pillarDialog?.id
    ? data.pillars.find((p) => p.id === pillarDialog.id)
    : undefined;

  return (
    <BufferReady.Provider value={data.bufferReady}>
      <div className={s.page}>
        <PageHeader title={W.title} />
        <Tabs
          label={W.views.label}
          items={VIEW_TABS}
          active={VIEW_HREF[view]}
        />
        {view === "calendar" ? (
          <Calendar
            data={data}
            pillars={pillars}
            pillarById={pillarById}
            onOpen={setEditId}
          />
        ) : (
          <>
            <section
              aria-labelledby="social-board"
              className={k.stack}
              style={{ gap: "var(--s4)" }}
            >
              <div className={s.sectionHead}>
                <h2 id="social-board" className={s.sectionTitle}>
                  {W.board}
                </h2>
                <Button
                  onClick={() => setPillarDialog({ id: null })}
                  aria-haspopup="dialog"
                >
                  <Svg d={PLUS} size={14} />
                  {W.addPillar}
                </Button>
              </div>
              <Board
                data={data}
                pillars={pillars}
                onEdit={setEditId}
                onEditPillar={(id) => setPillarDialog({ id })}
                onSchedule={(id, afterCreative) =>
                  setSchedule({ id, afterCreative })
                }
              />
            </section>
            <ArchivedIdeas archived={data.archived} pillarById={pillarById} />
          </>
        )}

        {editing ? (
          <EditPostDialog
            key={editing.id}
            post={editing}
            pillars={data.pillars.filter(
              (p) => p.archivedAt === null || p.id === editing.pillarId,
            )}
            users={data.users}
            onClose={() => setEditId(null)}
          />
        ) : null}
        {scheduling && schedule ? (
          <ScheduleDialog
            key={scheduling.id}
            post={scheduling}
            afterCreative={schedule.afterCreative}
            onClose={() => setSchedule(null)}
          />
        ) : null}
        {pillarDialog ? (
          <PillarDialog
            key={pillarDialog.id ?? "new"}
            pillar={pillarEditing}
            usedColors={pillars.map((p) => p.color)}
            onClose={() => setPillarDialog(null)}
          />
        ) : null}
      </div>
    </BufferReady.Provider>
  );
}

// ---------------------------------------------------------------------------
// Calendar
// ---------------------------------------------------------------------------

function Calendar({
  data,
  pillars,
  pillarById,
  onOpen,
}: {
  data: SocialBoardData;
  pillars: SocialPillarView[];
  pillarById: Map<string, SocialPillarView>;
  onOpen: (id: string) => void;
}) {
  const [openDay, setOpenDay] = useState<string | null>(null);
  const days = monthGrid(data.year, data.month, data.today, data.posts);
  const prev = shiftMonth(data.year, data.month, -1);
  const next = shiftMonth(data.year, data.month, 1);
  return (
    <section
      aria-labelledby="social-calendar"
      className={k.stack}
      style={{ gap: "var(--s4)" }}
    >
      <div className={s.sectionHead}>
        <div className={s.monthNav}>
          <Link href={VIEW_HREF.calendar} scroll={false} className={k.btn}>
            {W.today}
          </Link>
          <div className={s.joined}>
            <Link
              href={`${VIEW_HREF.calendar}&month=${monthKey(prev.year, prev.month)}`}
              scroll={false}
              className={cx(k.btn, s.iconBtn)}
              aria-label={W.previousMonth}
            >
              <Svg d={CHEV_LEFT} />
            </Link>
            <Link
              href={`${VIEW_HREF.calendar}&month=${monthKey(next.year, next.month)}`}
              scroll={false}
              className={cx(k.btn, s.iconBtn)}
              aria-label={W.nextMonth}
            >
              <Svg d={CHEV_RIGHT} />
            </Link>
          </div>
          <h2 id="social-calendar" className={s.sectionTitle}>
            {monthLabel(data.year, data.month)}
          </h2>
        </div>
        <div className={s.legend}>
          {pillars.map((p) => (
            <span key={p.id} className={cx(s.legendItem, colorClass(p.color))}>
              <span className={s.dot} aria-hidden="true" />
              {p.name}
            </span>
          ))}
        </div>
      </div>
      <div className={s.calendar}>
        <div className={s.weekdays} aria-hidden="true">
          {W.weekdays.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className={s.days}>
          {days.map((d) => {
            const expanded = openDay === d.iso;
            const shown = expanded ? d.posts : d.posts.slice(0, 3);
            return (
              <div
                key={d.iso}
                className={cx(
                  s.day,
                  !d.inMonth && s.outside,
                  d.inMonth && d.isWeekend && s.weekend,
                )}
                aria-label={dayLabel(d.iso)}
              >
                <span
                  className={cx(s.dayNum, d.isToday && s.today)}
                  aria-current={d.isToday ? "date" : undefined}
                >
                  {d.day}
                </span>
                {shown.map((p) => {
                  const pillar = pillarById.get(p.pillarId);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={cx(
                        s.chip,
                        pillar && colorClass(pillar.color),
                        p.stage === "posted" && s.chipPosted,
                      )}
                      onClick={() => onOpen(p.id)}
                      aria-haspopup="dialog"
                    >
                      <span className={s.dot} aria-hidden="true" />
                      <span className={s.chipText}>
                        <span className={s.chipTitle}>
                          {p.postTime ? (
                            <span className={s.chipTime}>{p.postTime}</span>
                          ) : null}
                          {p.title}
                        </span>
                        <span className={s.chipMeta}>
                          {[channelNames(p.channels), W.stages[p.stage]]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </span>
                    </button>
                  );
                })}
                {d.posts.length > 3 ? (
                  <button
                    type="button"
                    className={s.moreBtn}
                    onClick={() => setOpenDay(expanded ? null : d.iso)}
                    aria-expanded={expanded}
                  >
                    {expanded ? W.less : W.more(d.posts.length - 3)}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      <p className={s.note}>{W.calendarNote}</p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Ideas by content pillar
// ---------------------------------------------------------------------------

function Board({
  data,
  pillars,
  onEdit,
  onEditPillar,
  onSchedule,
}: {
  data: SocialBoardData;
  pillars: SocialPillarView[];
  onEdit: (id: string) => void;
  onEditPillar: (id: string) => void;
  onSchedule: (id: string, afterCreative: boolean) => void;
}) {
  const columns = boardColumns(pillars, data.posts);
  return (
    <div className={s.boardScroll}>
      <div className={s.board}>
        {columns.map((c) => (
          <Column
            key={c.pillar.id}
            pillar={c.pillar}
            open={c.open}
            posted={c.posted}
            onEdit={onEdit}
            onEditPillar={onEditPillar}
            onSchedule={onSchedule}
          />
        ))}
      </div>
    </div>
  );
}

function Column({
  pillar,
  open,
  posted,
  onEdit,
  onEditPillar,
  onSchedule,
}: {
  pillar: SocialPillarView;
  open: SocialPostView[];
  posted: SocialPostView[];
  onEdit: (id: string) => void;
  onEditPillar: (id: string) => void;
  onSchedule: (id: string, afterCreative: boolean) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [showPosted, setShowPosted] = useState(false);
  const { run, pending, message } = useAction();
  const add = () => {
    const title = draft.trim();
    if (!title || pending) return;
    run(
      () => createSocialPostAction({ pillarId: pillar.id, title }),
      (r) => {
        if (r.ok) {
          setDraft("");
          setAdding(false);
        }
      },
    );
  };
  return (
    <section
      className={cx(s.column, colorClass(pillar.color))}
      aria-label={pillar.name}
    >
      <div className={s.columnHead}>
        <span
          className={s.dot}
          style={{ width: 10, height: 10 }}
          aria-hidden="true"
        />
        <h3 className={s.columnName}>{pillar.name}</h3>
        <span className={s.count} aria-label={`${open.length} open ideas`}>
          {open.length}
        </span>
        <button
          type="button"
          className={s.ghostIcon}
          onClick={() => onEditPillar(pillar.id)}
          aria-label={`${W.editPillar}: ${pillar.name}`}
          aria-haspopup="dialog"
        >
          <Svg d={PENCIL} />
        </button>
      </div>

      {adding ? (
        <div className={s.composer}>
          <textarea
            className={s.composerInput}
            rows={2}
            autoFocus
            maxLength={300}
            placeholder={W.newIdeaPlaceholder}
            aria-label={`${W.addIdea}: ${pillar.name}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                add();
              }
              if (e.key === "Escape") setAdding(false);
            }}
          />
          <div className={s.composerActions}>
            <Button
              onClick={add}
              disabled={pending || !draft.trim()}
              aria-busy={pending}
              className={cx(s.composerBtn, s.composerAdd)}
            >
              {W.add}
            </Button>
            <Button onClick={() => setAdding(false)} className={s.composerBtn}>
              {W.cancel}
            </Button>
          </div>
          <Message m={message} />
        </div>
      ) : (
        <button
          type="button"
          className={s.addIdea}
          onClick={() => setAdding(true)}
        >
          <Svg d={PLUS} size={14} />
          {W.addIdea}
        </button>
      )}

      {open.map((p) => (
        <PostCard key={p.id} post={p} onEdit={onEdit} onSchedule={onSchedule} />
      ))}
      {open.length === 0 ? (
        <p className={s.note} style={{ padding: "var(--s2) var(--s1)" }}>
          {W.noOpen}
        </p>
      ) : null}

      {posted.length ? (
        <div className={s.postedArea}>
          <button
            type="button"
            className={s.postedToggle}
            aria-expanded={showPosted}
            onClick={() => setShowPosted((v) => !v)}
          >
            <span className={cx(s.chev, showPosted && s.chevOpen)}>
              <Svg d={CHEV_RIGHT} size={14} />
            </span>
            {W.posted(posted.length)}
          </button>
          {showPosted
            ? posted.map((p) => <PostedCard key={p.id} post={p} />)
            : null}
        </div>
      ) : null}
    </section>
  );
}

function Thumbs({ media }: { media: SocialMediaView[] }) {
  if (!media.length) return null;
  return (
    <div className={s.thumbs}>
      {media.slice(0, 3).map((m) => (
        <span key={m.id} className={s.thumb} title={m.fileName}>
          {m.isVideo || !m.url ? (
            <span className={s.play}>
              <Svg d={PLAY} size={18} fill />
            </span>
          ) : (
            // Signed, short-lived links to private files: next/image cannot optimise them.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={m.url} alt={m.fileName} loading="lazy" />
          )}
        </span>
      ))}
      {media.length > 3 ? (
        <span className={s.moreThumbs}>+{media.length - 3}</span>
      ) : null}
    </div>
  );
}

function PostCard({
  post,
  onEdit,
  onSchedule,
}: {
  post: SocialPostView;
  onEdit: (id: string) => void;
  onSchedule: (id: string, afterCreative: boolean) => void;
}) {
  const { run, pending, message } = useAction();
  const tick = (box: "creative_made" | "posted") => {
    const ticked =
      box === "posted" ? post.stage !== "posted" : post.stage === "idea";
    const next = stageAfterTick(post.stage, box, ticked);
    run(
      () => setSocialPostStageAction({ id: post.id, stage: next }),
      (r) => {
        if (r.ok && asksForSchedule(post.stage, next, post.postDate !== null))
          onSchedule(post.id, true);
      },
    );
  };
  const creativeOn = post.stage !== "idea";
  const postedOn = post.stage === "posted";
  return (
    <article className={s.card} aria-busy={pending}>
      <div className={s.cardTop}>
        <button
          type="button"
          className={s.cardTitle}
          onClick={() => onEdit(post.id)}
          aria-haspopup="dialog"
        >
          {post.title}
        </button>
        <button
          type="button"
          className={s.ghostIcon}
          onClick={() => onEdit(post.id)}
          aria-label={`${W.editIdea}: ${post.title}`}
          aria-haspopup="dialog"
        >
          <Svg d={PENCIL} />
        </button>
      </div>
      {post.notes ? <p className={s.notes}>{post.notes}</p> : null}
      <Thumbs media={post.media} />
      <dl className={s.facts}>
        <dt>{W.fields.date}</dt>
        <dd>
          {post.postDate ? (
            dayLabel(post.postDate)
          ) : (
            <button
              type="button"
              className={s.pick}
              onClick={() => onSchedule(post.id, false)}
              aria-haspopup="dialog"
            >
              <Svg d={CAL} size={14} />
              {W.setPostDate}
            </button>
          )}
        </dd>
        <dt>{W.fields.time}</dt>
        <dd className={post.postTime ? undefined : s.faint}>
          {post.postTime ?? W.notSet}
        </dd>
        <dt>{W.fields.channels}</dt>
        <dd>
          {post.channels.length ? (
            <span className={s.logos}>
              {post.channels.map((c) => (
                <ChannelLogo key={c} channel={c} />
              ))}
            </span>
          ) : (
            <span className={s.faint}>{W.noChannels}</span>
          )}
        </dd>
        <dt>{W.fields.owner}</dt>
        <dd>
          {post.ownerName ?? (
            <button
              type="button"
              className={s.pick}
              onClick={() => run(() => pickUpSocialPostAction({ id: post.id }))}
              disabled={pending}
            >
              <Svg d={PERSON_PLUS} size={14} />
              {W.pickUp}
            </button>
          )}
        </dd>
      </dl>
      <div className={s.ticks}>
        <Tick
          on={creativeOn}
          label={W.stages.creative_made}
          onClick={() => tick("creative_made")}
          disabled={pending}
        />
        <Tick
          on={postedOn}
          label={W.stages.posted}
          onClick={() => tick("posted")}
          disabled={pending}
        />
      </div>
      <BufferRow post={post} />
      <Message m={message} />
    </article>
  );
}

/** Send to Buffer (draft only), its status, and "I posted it myself" (S-local-126). */
function BufferRow({ post }: { post: SocialPostView }) {
  const ready = useContext(BufferReady);
  const { run, pending, message } = useAction();
  const [posting, setPosting] = useState(false);
  const b = post.buffer;
  const linkedIn = post.channels.includes("linkedin");
  if (!linkedIn && !b) return null;
  return (
    <div className={s.bufferRow}>
      {b ? (
        <span
          className={cx(s.bufferStatus, b.status === "error" && s.bufferError)}
          title={
            b.syncedAt
              ? W.buffer.checked(
                  new Date(b.syncedAt).toLocaleString("en-GB", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }),
                )
              : undefined
          }
        >
          {W.buffer.status[b.status] ?? b.status}
          {b.status === "error" && b.error ? `: ${b.error}` : ""}
        </span>
      ) : null}
      <div className={s.bufferActions}>
        {!b ? (
          <Button
            className={s.small}
            disabled={pending || !ready}
            title={ready ? W.buffer.draftNote : W.buffer.notSetUp}
            onClick={() => run(() => sendToBufferAction({ id: post.id }))}
          >
            {W.buffer.send}
          </Button>
        ) : b.status === "draft" || b.status === "error" ? (
          <Button
            className={s.small}
            disabled={pending || !ready}
            title={W.buffer.draftNote}
            onClick={() => run(() => sendToBufferAction({ id: post.id }))}
          >
            {W.buffer.update}
          </Button>
        ) : null}
        {b && b.status !== "sent" && b.status !== "removed" ? (
          <Button
            variant="text"
            className={s.small}
            disabled={pending || !ready}
            onClick={() => run(() => syncBufferPostAction({ id: post.id }))}
          >
            {W.buffer.sync}
          </Button>
        ) : null}
        <Button
          variant="text"
          className={s.small}
          disabled={pending}
          onClick={() => setPosting(true)}
          aria-haspopup="dialog"
        >
          {W.buffer.postedSelf}
        </Button>
      </div>
      <Message m={message} />
      {posting ? (
        <PostedSelfDialog post={post} onClose={() => setPosting(false)} />
      ) : null}
    </div>
  );
}

function PostedSelfDialog({
  post,
  onClose,
}: {
  post: SocialPostView;
  onClose: () => void;
}) {
  const [link, setLink] = useState(post.linkedinUrl ?? "");
  const [day, setDay] = useState(new Date().toISOString().slice(0, 10));
  const { run, pending, message } = useAction();
  return (
    <ControlledModal
      isOpen
      onDismiss={onClose}
      title={W.postedSelfTitle}
      description={W.postedSelfLead}
      footer={
        <div className={s.footRight}>
          <Button onClick={onClose} disabled={pending}>
            {W.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={pending}
            onClick={() =>
              run(
                () =>
                  markPostedSelfAction({
                    id: post.id,
                    linkedinUrl: link || undefined,
                    postedOn: day || undefined,
                  }),
                (r) => r.ok && onClose(),
              )
            }
          >
            {W.markPosted}
          </Button>
        </div>
      }
    >
      <Field label={W.linkedinLink}>
        <Input
          type="url"
          value={link}
          placeholder="https://www.linkedin.com/feed/update/…"
          maxLength={500}
          onChange={(e) => setLink(e.target.value)}
        />
      </Field>
      <Field label={W.postedDate}>
        <Input
          type="date"
          value={day}
          max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => setDay(e.target.value)}
        />
      </Field>
      <Message m={message} />
    </ControlledModal>
  );
}

function Tick({
  on,
  label,
  onClick,
  disabled,
}: {
  on: boolean;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      className={s.tick}
      onClick={onClick}
      disabled={disabled}
    >
      <span className={cx(s.circle, on && s.circleOn)} aria-hidden="true">
        {on ? <Svg d={CHECK} size={12} /> : null}
      </span>
      {label}
    </button>
  );
}

function PostedCard({ post }: { post: SocialPostView }) {
  const { run, pending, message } = useAction();
  return (
    <article className={s.postedCard}>
      <div className={s.postedTitle}>{post.title}</div>
      {post.notes ? (
        <div
          className={s.note}
          style={{ fontSize: 12, whiteSpace: "pre-line" }}
        >
          {post.notes}
        </div>
      ) : null}
      <div className={s.postedLine}>
        <span>
          {W.postedOn(
            post.postDate ? dayLabel(post.postDate) : "",
            channelNames(post.channels),
          )}
          {post.postedVia ? ` ${W.postedVia[post.postedVia]}` : ""}
          {post.linkedinUrl ? (
            <>
              {" "}
              <a href={post.linkedinUrl} target="_blank" rel="noreferrer">
                {W.viewOnLinkedIn}
              </a>
            </>
          ) : null}
        </span>
        <Button
          className={s.small}
          onClick={() =>
            run(() =>
              setSocialPostStageAction({ id: post.id, stage: "creative_made" }),
            )
          }
          disabled={pending}
        >
          {W.undo}
        </Button>
      </div>
      <Message m={message} />
    </article>
  );
}

// ---------------------------------------------------------------------------
// Dialogs
// ---------------------------------------------------------------------------

function ChannelToggles({
  value,
  onChange,
}: {
  value: SocialChannel[];
  onChange: (v: SocialChannel[]) => void;
}) {
  return (
    <fieldset className={s.group}>
      <legend className={s.groupLabel}>{W.fields.channels}</legend>
      <div className={s.toggles}>
        {SOCIAL_CHANNELS.map((c) => {
          const on = value.includes(c);
          const usable = isActiveChannel(c) || on;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              disabled={!usable}
              title={isActiveChannel(c) ? undefined : W.notInUse}
              className={cx(s.toggle, on && s.toggleOn)}
              onClick={() =>
                onChange(on ? value.filter((x) => x !== c) : [...value, c])
              }
            >
              <ChannelLogo channel={c} size={14} onDark={on} decorative />
              {W.channels[c]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Uploads straight to the private bucket with a signed link, then asks the server to check and attach the file. */
function CreativeUpload({ post }: { post: SocialPostView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();
  const upload = async (files: File[]) => {
    setBusy(true);
    setError(null);
    for (const file of files) {
      if (file.size > SOCIAL_MEDIA_MAX_BYTES) {
        setError("That file is larger than 100 MB.");
        continue;
      }
      const kind = detectMedia(
        new Uint8Array(await file.slice(0, 64).arrayBuffer()),
      );
      if (!kind) {
        setError(
          "We take images (JPEG, PNG, GIF, WebP, HEIC) and video (MP4, MOV, WebM).",
        );
        continue;
      }
      const link = await socialUploadLinkAction({
        postId: post.id,
        fileName: file.name.slice(0, 200) || `creative.${kind.ext}`,
        size: file.size,
        ext: kind.ext,
      });
      if (!link.ok || !link.url || !link.path) {
        setError(link.message);
        continue;
      }
      const put = await fetch(link.url, {
        method: "PUT",
        body: file,
        headers: {
          "content-type": kind.mime,
          "x-upsert": "false",
          "cache-control": "max-age=3600",
        },
      }).catch(() => null);
      if (!put?.ok) {
        setError("The upload did not finish. Try again.");
        continue;
      }
      const attached = await attachSocialMediaAction({
        postId: post.id,
        path: link.path,
        fileName: file.name.slice(0, 200) || `creative.${kind.ext}`,
      });
      if (!attached.ok) setError(attached.message);
    }
    setBusy(false);
    router.refresh();
  };
  return (
    <div className={s.group}>
      <span className={s.groupLabel}>{W.fields.creative}</span>
      <label className={s.drop}>
        <Svg d={UPLOAD} size={18} />
        <span>{busy ? W.uploading : W.upload}</span>
        <input
          type="file"
          accept="image/*,video/*"
          multiple
          disabled={busy}
          aria-label={W.upload}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (files.length) void upload(files);
          }}
        />
      </label>
      {post.media.length ? (
        <div className={s.thumbList}>
          {post.media.map((m) => (
            <div key={m.id} className={s.mediaItem}>
              <span className={s.thumbLarge} title={m.fileName}>
                {m.isVideo || !m.url ? (
                  <span className={s.play}>
                    <Svg d={PLAY} size={20} fill />
                  </span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.url} alt={m.fileName} />
                )}
                <button
                  type="button"
                  className={s.removeBtn}
                  aria-label={W.deleteCreative(m.fileName)}
                  title={W.deleteCreative(m.fileName)}
                  disabled={pending}
                  onClick={() =>
                    run(() => deleteSocialMediaAction({ id: m.id }))
                  }
                >
                  <Svg d={CLOSE} size={12} />
                </button>
              </span>
              {!m.isVideo ? (
                <AltText id={m.id} value={m.altText} fileName={m.fileName} />
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      {error ? (
        <p className={k.errorText} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function AltText({
  id,
  value,
  fileName,
}: {
  id: string;
  value: string | null;
  fileName: string;
}) {
  const [alt, setAlt] = useState(value ?? "");
  const { run, pending } = useAction();
  return (
    <input
      className={s.altInput}
      value={alt}
      maxLength={1000}
      placeholder={W.altText}
      aria-label={`${W.altText}: ${fileName}`}
      title={W.altTextHint}
      disabled={pending}
      onChange={(e) => setAlt(e.target.value)}
      onBlur={() => {
        if (alt !== (value ?? ""))
          run(() => setSocialMediaAltAction({ id, altText: alt }));
      }}
    />
  );
}

function EditPostDialog({
  post,
  pillars,
  users,
  onClose,
}: {
  post: SocialPostView;
  pillars: SocialPillarView[];
  users: SocialBoardData["users"];
  onClose: () => void;
}) {
  const [title, setTitle] = useState(post.title);
  const [notes, setNotes] = useState(post.notes ?? "");
  const [pillarId, setPillarId] = useState(post.pillarId);
  const [date, setDate] = useState(post.postDate ?? "");
  const [time, setTime] = useState(post.postTime ?? "");
  const [channels, setChannels] = useState<SocialChannel[]>(post.channels);
  const [ownerId, setOwnerId] = useState(post.ownerId ?? "");
  const [stage, setStage] = useState<SocialStage>(post.stage);
  const [postText, setPostText] = useState(post.postText ?? "");
  const [firstComment, setFirstComment] = useState(post.firstComment ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { run, pending, message, setMessage } = useAction();
  const save = () => {
    if (!title.trim())
      return setMessage({ ok: false, message: "Give the idea a title." });
    if (time && !date)
      return setMessage({ ok: false, message: "Pick a date for this time." });
    run(
      async () => {
        const r = await updateSocialPostAction({
          id: post.id,
          pillarId,
          title,
          notes,
          ownerId: ownerId || null,
          channels,
          postDate: date || null,
          postTime: time || null,
        });
        if (!r.ok) return r;
        if (
          postText !== (post.postText ?? "") ||
          firstComment !== (post.firstComment ?? "")
        ) {
          const c = await setSocialPostCopyAction({
            id: post.id,
            postText,
            firstComment,
          });
          if (!c.ok) return c;
        }
        if (stage === post.stage) return r;
        return setSocialPostStageAction({ id: post.id, stage });
      },
      (r) => r.ok && onClose(),
    );
  };
  return (
    <ControlledModal
      isOpen
      wide
      onDismiss={onClose}
      title={W.editIdea}
      footer={
        <div className={s.footSpread}>
          <div className={s.footRight}>
            <Button
              variant="text"
              danger
              disabled={pending}
              onClick={() =>
                run(
                  () =>
                    archiveSocialPostAction({ id: post.id, archived: true }),
                  (r) => r.ok && onClose(),
                )
              }
            >
              {W.archiveIdea}
            </Button>
            <Button
              variant="text"
              danger
              disabled={pending}
              onClick={() => setConfirmDelete(true)}
              aria-haspopup="dialog"
            >
              {W.deleteIdea}
            </Button>
          </div>
          <div className={s.footRight}>
            <Button onClick={onClose} disabled={pending}>
              {W.cancel}
            </Button>
            <Button
              variant="primary"
              onClick={save}
              disabled={pending}
              aria-busy={pending}
            >
              {W.save}
            </Button>
          </div>
        </div>
      }
    >
      <Field label={W.fields.idea}>
        <Input
          value={title}
          maxLength={300}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <Field label={W.fields.notes}>
        <TextArea
          rows={4}
          maxLength={5000}
          value={notes}
          placeholder={W.fields.notesPlaceholder}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
      <div className={s.grid2}>
        <Field label={W.fields.postDate}>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label={W.fields.time}>
          <Input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </Field>
        <Field label={W.fields.owner}>
          <Select
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            placeholder={W.unassigned}
            options={users.map((u) => ({ value: u.id, label: u.name }))}
          />
        </Field>
        <Field label={W.fields.stage}>
          <Select
            value={stage}
            onChange={(e) => setStage(e.target.value as SocialStage)}
            options={SOCIAL_STAGES.map((v) => ({
              value: v,
              label: W.stages[v],
            }))}
          />
        </Field>
        <Field label={W.fields.pillar}>
          <Select
            value={pillarId}
            onChange={(e) => setPillarId(e.target.value)}
            options={pillars.map((p) => ({ value: p.id, label: p.name }))}
          />
        </Field>
      </div>
      <Field
        label={W.fields.postText}
        hint={`${bufferLength(postText)} / ${LINKEDIN_TEXT_MAX}. ${W.fields.postTextHint}`}
      >
        <TextArea
          rows={6}
          maxLength={5000}
          value={postText}
          onChange={(e) => setPostText(e.target.value)}
        />
      </Field>
      <Field
        label={W.fields.firstComment}
        hint={`${bufferLength(firstComment)} / ${LINKEDIN_FIRST_COMMENT_MAX}. ${W.fields.firstCommentHint}`}
      >
        <TextArea
          rows={2}
          maxLength={3000}
          value={firstComment}
          onChange={(e) => setFirstComment(e.target.value)}
        />
      </Field>
      <ChannelToggles value={channels} onChange={setChannels} />
      <CreativeUpload post={post} />
      <Message m={message} />
      {confirmDelete ? (
        <DeleteIdeaDialog
          id={post.id}
          title={post.title}
          onClose={() => setConfirmDelete(false)}
          onDeleted={onClose}
        />
      ) : null}
    </ControlledModal>
  );
}

function ScheduleDialog({
  post,
  afterCreative,
  onClose,
}: {
  post: SocialPostView;
  afterCreative: boolean;
  onClose: () => void;
}) {
  const [date, setDate] = useState(post.postDate ?? "");
  const [time, setTime] = useState(post.postTime ?? "");
  const [channels, setChannels] = useState<SocialChannel[]>(post.channels);
  const { run, pending, message } = useAction();
  const save = () => {
    if (!date) return;
    run(
      () =>
        scheduleSocialPostAction({
          id: post.id,
          postDate: date,
          postTime: time || null,
          channels,
        }),
      (r) => r.ok && onClose(),
    );
  };
  return (
    <ControlledModal
      isOpen
      onDismiss={onClose}
      title={W.schedulePost}
      description={afterCreative ? W.scheduleLeadCreative : W.scheduleLead}
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>
            {W.decideLater}
          </Button>
          <Button
            variant="primary"
            onClick={save}
            disabled={pending || !date}
            aria-busy={pending}
          >
            {W.addToCalendar}
          </Button>
        </>
      }
    >
      <p className={s.lead}>{post.title}</p>
      <div className={s.grid2}>
        <Field label={W.fields.postDate}>
          <Input
            type="date"
            value={date}
            required
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label={W.fields.time}>
          <Input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </Field>
      </div>
      <ChannelToggles value={channels} onChange={setChannels} />
      <CreativeUpload post={post} />
      <p className={s.note}>{W.notSentNote}</p>
      <Message m={message} />
    </ControlledModal>
  );
}

function PillarDialog({
  pillar,
  usedColors,
  onClose,
}: {
  pillar: SocialPillarView | undefined;
  usedColors: PillarColor[];
  onClose: () => void;
}) {
  const [name, setName] = useState(pillar?.name ?? "");
  const [color, setColor] = useState<PillarColor>(
    pillar?.color ?? nextFreeColor(usedColors),
  );
  const { run, pending, message } = useAction();
  const save = () => {
    if (!name.trim()) return;
    run(
      () =>
        pillar
          ? updateSocialPillarAction({ id: pillar.id, name, color })
          : createSocialPillarAction({ name, color }),
      (r) => r.ok && onClose(),
    );
  };
  const footer: ReactNode = (
    <div className={s.footSpread}>
      {pillar ? (
        <Button
          variant="text"
          danger
          disabled={pending}
          onClick={() =>
            run(
              () => updateSocialPillarAction({ id: pillar.id, archived: true }),
              (r) => r.ok && onClose(),
            )
          }
        >
          {W.archivePillar}
        </Button>
      ) : (
        <span />
      )}
      <div className={s.footRight}>
        <Button onClick={onClose} disabled={pending}>
          {W.cancel}
        </Button>
        <Button
          variant="primary"
          onClick={save}
          disabled={pending || !name.trim()}
          aria-busy={pending}
        >
          {pillar ? W.save : W.addPillar}
        </Button>
      </div>
    </div>
  );
  return (
    <ControlledModal
      isOpen
      onDismiss={onClose}
      title={pillar ? W.editPillar : W.addPillar}
      footer={footer}
    >
      <Field label={W.fields.name}>
        <Input
          value={name}
          maxLength={80}
          placeholder={W.fields.namePlaceholder}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
          }}
        />
      </Field>
      <fieldset className={s.group}>
        <legend className={s.groupLabel}>{W.fields.colour}</legend>
        <div
          className={s.swatches}
          role="radiogroup"
          aria-label={W.fields.colour}
        >
          {PILLAR_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={W.colours[c]}
              className={cx(s.swatch, color === c && s.swatchOn, colorClass(c))}
              onClick={() => setColor(c)}
            >
              <span aria-hidden="true" />
            </button>
          ))}
        </div>
      </fieldset>
      <Message m={message} />
    </ControlledModal>
  );
}

// ---------------------------------------------------------------------------
// Archived ideas and delete (S-local-127)
// ---------------------------------------------------------------------------

function ArchivedIdeas({
  archived,
  pillarById,
}: {
  archived: SocialArchivedView[];
  pillarById: Map<string, SocialPillarView>;
}) {
  const [open, setOpen] = useState(false);
  if (!archived.length) return null;
  return (
    <section
      aria-label={W.archivedIdeas(archived.length)}
      className={s.archived}
    >
      <button
        type="button"
        className={s.postedToggle}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Svg d={open ? CHEV_DOWN : CHEV_RIGHT} size={14} />
        {W.archivedIdeas(archived.length)}
      </button>
      {open ? (
        <ul className={s.archivedList}>
          {archived.map((a) => (
            <ArchivedRow
              key={a.id}
              idea={a}
              pillar={pillarById.get(a.pillarId)}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ArchivedRow({
  idea,
  pillar,
}: {
  idea: SocialArchivedView;
  pillar: SocialPillarView | undefined;
}) {
  const { run, pending, message } = useAction();
  const [confirm, setConfirm] = useState(false);
  return (
    <li className={s.archivedRow} aria-busy={pending}>
      <span
        className={cx(s.archivedDot, pillar && colorClass(pillar.color))}
        aria-hidden="true"
      />
      <span className={s.archivedTitle}>
        {idea.title}
        <span className={s.archivedMeta}>
          {[
            pillar?.name,
            idea.posted ? W.stages.posted : null,
            W.archivedOn(dayLabel(idea.archivedAt.slice(0, 10))),
          ]
            .filter(Boolean)
            .join(", ")}
        </span>
      </span>
      <Button
        className={s.small}
        disabled={pending}
        onClick={() =>
          run(() => archiveSocialPostAction({ id: idea.id, archived: false }))
        }
      >
        {W.restore}
      </Button>
      <Button
        variant="text"
        danger
        className={s.small}
        disabled={pending}
        onClick={() => setConfirm(true)}
        aria-haspopup="dialog"
      >
        {W.deleteIdea}
      </Button>
      <Message m={message} />
      {confirm ? (
        <DeleteIdeaDialog
          id={idea.id}
          title={idea.title}
          onClose={() => setConfirm(false)}
        />
      ) : null}
    </li>
  );
}

function DeleteIdeaDialog({
  id,
  title,
  onClose,
  onDeleted,
}: {
  id: string;
  title: string;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const { run, pending, message } = useAction();
  return (
    <ControlledModal
      isOpen
      onDismiss={onClose}
      title={W.deleteIdeaTitle}
      description={W.deleteIdeaLead(title)}
      footer={
        <div className={s.footRight}>
          <Button onClick={onClose} disabled={pending}>
            {W.cancel}
          </Button>
          <Button
            danger
            disabled={pending}
            aria-busy={pending}
            onClick={() =>
              run(
                () => deleteSocialPostAction({ id }),
                (r) => {
                  if (r.ok) {
                    onClose();
                    onDeleted?.();
                  }
                },
              )
            }
          >
            {W.deleteIdea}
          </Button>
        </div>
      }
    >
      <Message m={message} />
    </ControlledModal>
  );
}
