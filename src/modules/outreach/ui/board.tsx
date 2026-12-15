"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type DragEvent } from "react";
import { ControlledModal, DotWord, Field, formatDay, Input, Select, TextArea, kitStyles as k, useToast } from "@/shared/kit";
import { plainCaught } from "@/shared/db-errors";
import { OUTREACH_WORDS as W } from "@/shared/ui/words-outreach";
import { BOARD_STAGES, moveKind, moveNeedsMeetingDate, moveNeedsReason, type BoardStage } from "../rules/board-stage";
import { CLOSE_REASONS } from "../rules/vocab";
import { closeOutreachAccountAction, setBoardStageAction } from "../server/actions";
import s from "./board.module.css";

/**
 * The Outreach board (S-local-125, the 25 Nov 2026 plan): six columns, one card per account. Drag a card to another
 * column, or use Move on the card (keyboard). A move back or out of Dead asks for a reason, Meeting set for the date,
 * Dead for a close reason; the server action checks the permission and writes the audit log.
 */
export type BoardCard = {
  accountId: string;
  name: string;
  sub: string;
  stage: BoardStage;
  daysInColumn: number;
  activities: number;
  lastLine: string | null;
  about: string | null;
  note: string | null;
  /** YYYY-MM-DD. */
  meetingOn: string | null;
  reason: string | null;
  /** Tracker status to flag on the card (Reply waiting, Follow-up due…), with its DotWord value. */
  flag: { word: string; dot: string } | null;
};

const PER_COLUMN = 30;

type Pending = { card: BoardCard; to: BoardStage };

export function OutreachBoard({ cards }: { cards: BoardCard[] }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const [over, setOver] = useState<BoardStage | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [moving, setMoving] = useState<string | null>(null);

  const send = (fd: FormData, call: (fd: FormData) => Promise<{ ok: true; message?: string } | { ok: false; error: string }>, id: string) => {
    setMoving(id);
    start(async () => {
      try {
        const r = await call(fd);
        if (r.ok) {
          if (r.message) toast(r.message);
          setPending(null);
          router.refresh();
        } else toast(r.error, "error");
      } catch (err) {
        toast(plainCaught(err), "error");
      } finally {
        setMoving(null);
      }
    });
  };

  const tryMove = (card: BoardCard, to: BoardStage) => {
    const kind = moveKind(card.stage, to);
    if (kind === "none") return;
    if (kind === "direct") {
      const fd = new FormData();
      fd.set("accountId", card.accountId);
      fd.set("stage", to);
      send(fd, setBoardStageAction, card.accountId);
      return;
    }
    setPending({ card, to });
  };

  const onDrop = (e: DragEvent<HTMLElement>, to: BoardStage) => {
    e.preventDefault();
    setOver(null);
    const card = cards.find((c) => c.accountId === e.dataTransfer.getData("text/plain"));
    if (card) tryMove(card, to);
  };

  return (
    <>
      <div className={s.board}>
        {BOARD_STAGES.map((stage) => {
          const list = cards.filter((c) => c.stage === stage);
          return (
            <section
              key={stage}
              aria-label={W.board.stage[stage]}
              className={`${s.col} ${over === stage ? s.colOver : ""} ${stage === "dead" ? s.colDead : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(stage);
              }}
              onDragLeave={() => setOver((x) => (x === stage ? null : x))}
              onDrop={(e) => onDrop(e, stage)}
            >
              <div className={s.colHead}>
                <span className={s.colTitle}>{W.board.stage[stage]}</span>
                <span className={s.count}>{list.length}</span>
              </div>
              {list.length === 0 ? <span className={s.more}>{W.board.empty}</span> : null}
              {list.slice(0, PER_COLUMN).map((c) => (
                <div
                  key={c.accountId}
                  className={`${s.card} ${busy && moving === c.accountId ? s.cardBusy : ""}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", c.accountId);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                >
                  <Link href={`/accounts/${c.accountId}/outreach`} className={s.name} draggable={false} title={c.name}>
                    {c.name}
                  </Link>
                  <span className={s.line}>{c.sub}</span>
                  {c.flag ? (
                    <span className={s.line}>
                      <DotWord value={c.flag.dot}>{c.flag.word}</DotWord>
                    </span>
                  ) : null}
                  {c.lastLine ? <span className={s.line}>{c.lastLine}</span> : null}
                  {c.about ? <span className={s.line}>{W.board.about(c.about)}</span> : null}
                  {c.note ? <span className={s.note}>{c.note}</span> : null}
                  {c.meetingOn ? <span className={s.line}>{W.board.meeting(formatDay(c.meetingOn))}</span> : null}
                  {c.reason ? <span className={s.line}>{W.board.reasonLine(c.reason)}</span> : null}
                  <div className={s.foot}>
                    <span className={s.line}>{`${W.board.activities(c.activities)}, ${W.board.inColumn(c.daysInColumn)}`}</span>
                    <button type="button" className={k.textBtn} onClick={() => setPending({ card: c, to: c.stage })} aria-label={`${W.board.move}: ${c.name}`}>
                      {W.board.move}
                    </button>
                  </div>
                </div>
              ))}
              {list.length > PER_COLUMN ? (
                <Link className={s.more} href="/outreach/accounts">
                  {W.board.moreCards(list.length - PER_COLUMN)}
                </Link>
              ) : null}
            </section>
          );
        })}
      </div>
      {pending ? <MoveDialog key={`${pending.card.accountId}:${pending.to}`} pending={pending} busy={busy} onCancel={() => setPending(null)} onSubmit={(fd, call) => send(fd, call, pending.card.accountId)} /> : null}
    </>
  );
}

function MoveDialog({
  pending,
  busy,
  onCancel,
  onSubmit,
}: {
  pending: Pending;
  busy: boolean;
  onCancel: () => void;
  onSubmit: (fd: FormData, call: (fd: FormData) => Promise<{ ok: true; message?: string } | { ok: false; error: string }>) => void;
}) {
  const [to, setTo] = useState<BoardStage>(pending.to);
  const [closeReason, setCloseReason] = useState("");
  const from = pending.card.stage;
  const toDead = to === "dead";
  const needsReason = !toDead && to !== from && moveNeedsReason(from, to);
  const needsDate = moveNeedsMeetingDate(to);
  return (
    <ControlledModal isOpen onDismiss={onCancel} title={W.board.moveTitle(pending.card.name)} description={toDead ? W.board.toDeadHint : undefined}>
      <form
        className={k.stack}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          fd.set("accountId", pending.card.accountId);
          if (toDead) onSubmit(fd, closeOutreachAccountAction);
          else {
            fd.set("stage", to);
            onSubmit(fd, setBoardStageAction);
          }
        }}
      >
        <Field label={W.board.moveTo}>
          <Select value={to} onChange={(e) => setTo(e.target.value as BoardStage)} options={BOARD_STAGES.map((x) => ({ value: x, label: W.board.stage[x] }))} />
        </Field>
        {toDead ? (
          <>
            <Field label={W.dialogs.close.reason}>
              <Select name="reason" required value={closeReason} onChange={(e) => setCloseReason(e.target.value)} options={CLOSE_REASONS.map((r) => ({ value: r, label: W.closeReason[r] }))} placeholder="Choose a reason" />
            </Field>
            <Field label={W.dialogs.close.note} hint={W.dialogs.close.noteHint}>
              <TextArea name="note" rows={3} maxLength={500} required={closeReason === "other"} />
            </Field>
          </>
        ) : null}
        {needsReason ? (
          <Field label={W.board.reason} hint={W.board.reasonHint}>
            <Input name="reason" required maxLength={500} />
          </Field>
        ) : null}
        {needsDate ? (
          <Field label={W.board.meetingOn}>
            <Input name="meetingOn" type="date" required defaultValue={pending.card.meetingOn ?? ""} />
          </Field>
        ) : null}
        <div className={k.row}>
          <button type="submit" className={k.primary} disabled={busy || (to === from && to !== "meeting")}>
            {W.board.moveOk}
          </button>
          <button type="button" className={k.btn} onClick={onCancel}>
            {W.actions.cancel}
          </button>
        </div>
      </form>
    </ControlledModal>
  );
}
