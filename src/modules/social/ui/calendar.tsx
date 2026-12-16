"use client";

import { useState, type DragEvent } from "react";
import Link from "next/link";
import { Button, kitStyles as k } from "@/shared/kit";
import { SOCIAL_WORDS as W } from "@/shared/ui/words";
import { monthGrid, monthKey, shiftMonth } from "../rules/calendar";
import { moveBlocker, openSlots, plannedUntil } from "../rules/slots";
import {
  moveSocialPostAction,
  updateSocialSlotAction,
} from "../server/actions";
import type {
  SocialBoardData,
  SocialPillarView,
  SocialSlotView,
} from "../server/types";
import {
  CHEV_LEFT,
  CHEV_RIGHT,
  Message,
  PLUS,
  Svg,
  VIEW_HREF,
  channelNames,
  colorClass,
  cx,
  dayLabel,
  monthLabel,
  useAction,
} from "./common";
import { PlanSlotsDialog } from "./plan-slots";
import { SlotDialog } from "./slot-dialog";
import s from "./social.module.css";

/**
 * The month (S-local-124, S-local-128): solid = a post with its creative made, dotted = an open slot.
 * Either can be dragged to another day; the slot and Edit idea dialogs do the same without a mouse.
 */
type SlotDialogState = { slot: SocialSlotView | null };

export function Calendar({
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
  const [over, setOver] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [planning, setPlanning] = useState(false);
  const [slotDialog, setSlotDialog] = useState<SlotDialogState | null>(null);
  const { run, pending, message } = useAction();
  const slotsByDay = new Map<string, SocialSlotView[]>();
  for (const slot of openSlots(data.slots, data.posts))
    slotsByDay.set(slot.date, [...(slotsByDay.get(slot.date) ?? []), slot]);
  const until = plannedUntil(data.slots, data.today);

  const drag = (kind: "slot" | "post", id: string) => ({
    draggable: true,
    onDragStart: (e: DragEvent<HTMLElement>) => {
      e.dataTransfer.setData("text/plain", `${kind}:${id}`);
      e.dataTransfer.effectAllowed = "move";
    },
    onDragEnd: () => setOver(null),
  });
  const drop = (e: DragEvent<HTMLElement>, date: string) => {
    e.preventDefault();
    setOver(null);
    if (pending) return;
    const [kind, id] = e.dataTransfer.getData("text/plain").split(":");
    const slot = kind === "slot" && data.slots.find((x) => x.id === id);
    const post = kind === "post" && data.posts.find((x) => x.id === id);
    if (slot && slot.date !== date) {
      setMoving(slot.id);
      run(() =>
        updateSocialSlotAction({ id: slot.id, date, pillarId: slot.pillarId }),
      );
    }
    if (post && post.postDate !== date) {
      setMoving(post.id);
      run(() => moveSocialPostAction({ id: post.id, postDate: date }));
    }
  };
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
        <div className={s.monthNav}>
          <span className={s.note}>
            {until ? W.slots.until(dayLabel(until)) : W.slots.none}
          </span>
          <Button
            onClick={() => setSlotDialog({ slot: null })}
            disabled={pillars.length === 0}
            aria-haspopup="dialog"
          >
            <Svg d={PLUS} size={14} />
            {W.slots.add}
          </Button>
          <Button
            variant="primary"
            onClick={() => setPlanning(true)}
            disabled={pillars.length === 0}
            aria-haspopup="dialog"
          >
            {W.slots.plan}
          </Button>
        </div>
      </div>
      <div className={s.legend}>
        {pillars.map((p) => (
          <span key={p.id} className={cx(s.legendItem, colorClass(p.color))}>
            <span className={s.dot} aria-hidden="true" />
            {p.name}
          </span>
        ))}
        <span className={s.legendItem}>
          <span className={s.legendSlot} aria-hidden="true" />
          {W.slots.open}
        </span>
        <span className={s.legendItem}>
          <span className={s.legendPost} aria-hidden="true" />
          {W.stages.creative_made}
        </span>
      </div>
      <Message m={message} />
      <div className={s.calendar}>
        <div className={s.weekdays} aria-hidden="true">
          {W.weekdays.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className={s.days}>
          {days.map((d) => {
            const expanded = openDay === d.iso;
            const open = slotsByDay.get(d.iso) ?? [];
            const total = d.posts.length + open.length;
            const shown = expanded ? d.posts : d.posts.slice(0, 3);
            const shownSlots = expanded
              ? open
              : open.slice(0, 3 - shown.length);
            const past = d.iso < data.today;
            return (
              <div
                key={d.iso}
                className={cx(
                  s.day,
                  !d.inMonth && s.outside,
                  d.inMonth && d.isWeekend && s.weekend,
                  over === d.iso && s.dayOver,
                )}
                onDragOver={
                  past
                    ? undefined
                    : (e) => {
                        e.preventDefault();
                        setOver(d.iso);
                      }
                }
                onDragLeave={() => setOver((x) => (x === d.iso ? null : x))}
                onDrop={past ? undefined : (e) => drop(e, d.iso)}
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
                        pending && moving === p.id && s.chipBusy,
                      )}
                      {...(moveBlocker({
                        ...p,
                        bufferStatus: p.buffer?.status ?? null,
                      })
                        ? {}
                        : drag("post", p.id))}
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
                {shownSlots.map((slot) => {
                  const pillar = pillarById.get(slot.pillarId);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      className={cx(
                        s.slot,
                        pillar && colorClass(pillar.color),
                        past && s.slotPast,
                        pending && moving === slot.id && s.chipBusy,
                      )}
                      {...drag("slot", slot.id)}
                      onClick={() => setSlotDialog({ slot })}
                      aria-haspopup="dialog"
                      aria-label={`${W.slots.open}: ${pillar?.name ?? ""}, ${dayLabel(slot.date)}`}
                    >
                      {pillar?.name}
                    </button>
                  );
                })}
                {total > 3 ? (
                  <button
                    type="button"
                    className={s.moreBtn}
                    onClick={() => setOpenDay(expanded ? null : d.iso)}
                    aria-expanded={expanded}
                  >
                    {expanded ? W.less : W.more(total - 3)}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      <p className={s.note}>{W.calendarNote}</p>
      {planning ? (
        <PlanSlotsDialog
          data={data}
          pillars={pillars}
          onClose={() => setPlanning(false)}
        />
      ) : null}
      {slotDialog ? (
        <SlotDialog
          key={slotDialog.slot?.id ?? "new"}
          slot={slotDialog.slot}
          pillars={pillars}
          today={data.today}
          onClose={() => setSlotDialog(null)}
        />
      ) : null}
    </section>
  );
}
