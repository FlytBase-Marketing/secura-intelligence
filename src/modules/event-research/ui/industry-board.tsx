"use client";

import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/shared/kit";
import { setDecisionAction, setIndustryAction, setPriorityAction } from "../server/actions";
import { LEVEL_WORDS, cardLook, skipsLast, type GeoLevel } from "../rules/geography";

const LEVELS: GeoLevel[] = ["L1", "L2", "L3", "Skip"];
import s from "./event-views.module.css";

export type BoardCircle = "security" | "both" | "drone";
export type BoardEvent = {
  id: string;
  name: string;
  /** Priority and level (L1, L2, L3, Skip; null = no level yet), set apart as everywhere in Event research. */
  priority: boolean;
  level: GeoLevel | null;
  security: number;
  accounts: number;
  tech: number;
  drone: number;
  /** "142 accounts · 3 tech · 4 drone" */
  parts: string;
  circle: BoardCircle;
  setByHand: boolean;
  /** What the attendees say: the default column. */
  attendeesSay: string | null;
};

const COLUMNS: Array<{ key: BoardCircle; title: string; industry: string }> = [
  { key: "security", title: "Security industry only", industry: "Security" },
  { key: "both", title: "Both", industry: "Both" },
  { key: "drone", title: "Drone industry only", industry: "Drone" },
];
const CIRCLE_OF: Record<string, BoardCircle> = { Security: "security", Both: "both", Drone: "drone" };

/**
 * The three columns of the Security vs drone view. Drag an event to another column to set its Industry by hand; the
 * "Move to" menu on each event does the same with one click or the keyboard (WCAG 2.2 dragging movements).
 */
export function IndustryBoard({ events, emptyCount }: { events: BoardEvent[]; emptyCount: number }) {
  const [moved, setMoved] = useState<Record<string, string | null>>({});
  const [over, setOver] = useState<BoardCircle | null>(null);
  const [status, setStatus] = useState<Record<string, { priority?: boolean; level?: GeoLevel }>>({});
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();

  // While a move is saving, show the event where it was put.
  // While Priority or a level is saving, show it at once (the page reloads behind it).
  const placed = events.map((e0) => {
    const e = e0.id in status ? { ...e0, ...status[e0.id] } : e0;
    if (!(e.id in moved)) return e;
    const to = moved[e.id];
    return to ? { ...e, circle: CIRCLE_OF[to] ?? e.circle, setByHand: true } : e;
  });

  /** Priority and level, set apart as everywhere in Event research (the List view's actions). */
  function saveStatus(id: string, next: { priority?: boolean; level?: GeoLevel }, run: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setStatus((m) => ({ ...m, [id]: { ...m[id], ...next } }));
    start(async () => {
      const res = await run();
      if (!res.ok) toast(res.error, "error");
      router.refresh();
      setStatus((m) => {
        const rest = { ...m };
        delete rest[id];
        return rest;
      });
    });
  }

  function move(id: string, industry: string | null) {
    setMoved((m) => ({ ...m, [id]: industry }));
    start(async () => {
      const res = await setIndustryAction({ id, industry });
      if (!res.ok) toast(res.error, "error");
      router.refresh();
      setMoved((m) => {
        const next = { ...m };
        delete next[id];
        return next;
      });
    });
  }

  const columns = COLUMNS.map((c) => ({ ...c, items: placed.filter((e) => e.circle === c.key).sort((a, b) => skipsLast(a, b) || bySize(a, b)) }));
  const handSet = placed.filter((e) => e.setByHand).length;
  return (
    <>
      <figure className={s.venn}>
        <svg viewBox="0 0 420 210" role="img" aria-label={columns.map((c) => `${c.items.length} ${c.title}`).join(", ")}>
          <circle cx="150" cy="105" r="98" className={s.vennSec} />
          <circle cx="270" cy="105" r="98" className={s.vennDrone} />
          {columns.map((c, i) => (
            <g key={c.key}>
              <text x={[100, 210, 320][i]} y="108" className={s.vennBig}>
                {c.items.length}
              </text>
              <text x={[100, 210, 320][i]} y="132" className={s.vennSmall}>
                {["security only", "both", "drone only"][i]}
              </text>
            </g>
          ))}
        </svg>
        <figcaption className={s.none}>
          {[
            handSet ? `${handSet} ${handSet === 1 ? "event is" : "events are"} set by hand.` : null,
            emptyCount ? `${emptyCount} ${emptyCount === 1 ? "event has" : "events have"} no security or drone organisations recorded yet.` : null,
            "Drag an event to another column, or use its Move to menu, to set its industry by hand.",
          ]
            .filter(Boolean)
            .join(" ")}
        </figcaption>
      </figure>
      <div className={s.vennCols} aria-busy={pending || undefined}>
        {columns.map((c) => (
          <section
            key={c.key}
            className={s.vennCol}
            data-over={over === c.key ? "yes" : undefined}
            onDragOver={(ev) => {
              if (!ev.dataTransfer.types.includes("application/x-event-id")) return;
              ev.preventDefault();
              ev.dataTransfer.dropEffect = "move";
              if (over !== c.key) setOver(c.key);
            }}
            onDragLeave={(ev) => {
              if (!ev.currentTarget.contains(ev.relatedTarget as Node | null)) setOver(null);
            }}
            onDrop={(ev) => {
              ev.preventDefault();
              setOver(null);
              const id = ev.dataTransfer.getData("application/x-event-id");
              const e = placed.find((x) => x.id === id);
              if (e && e.circle !== c.key) move(id, c.industry);
            }}
          >
            <h2 className={s.vennHead} data-k={c.key}>
              {c.title} <span>{c.items.length}</span>
            </h2>
            <ol className={s.vennList}>
              {c.items.map((e, i) => (
                <Fragment key={e.id}>
                  {cardLook(e.priority, e.level) === "skip" && (i === 0 || cardLook(c.items[i - 1]!.priority, c.items[i - 1]!.level) !== "skip") ? (
                    <li className={s.vennDivider}>
                      <span>Skip</span>
                      <span aria-label={`${c.items.length - i} events`}>{c.items.length - i}</span>
                    </li>
                  ) : null}
                  <BoardRow
                    e={e}
                    onMove={(industry) => move(e.id, industry)}
                    onPriority={(v) => saveStatus(e.id, { priority: v }, () => setPriorityAction({ id: e.id, priority: v }))}
                    onLevel={(l) => saveStatus(e.id, { level: l }, () => setDecisionAction({ id: e.id, decision: l }))}
                  />
                </Fragment>
              ))}
              {c.items.length === 0 ? <li className={s.vennEmpty}>Drop an event here</li> : null}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}

const bySize = (a: BoardEvent, b: BoardEvent) => b.security + b.drone - (a.security + a.drone) || a.name.localeCompare(b.name);

function BoardRow({
  e,
  onMove,
  onPriority,
  onLevel,
}: {
  e: BoardEvent;
  onMove: (industry: string | null) => void;
  onPriority: (v: boolean) => void;
  onLevel: (l: GeoLevel) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const items = () => Array.from(menu.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const onDoc = (ev: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(ev.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  const targets = COLUMNS.filter((c) => c.key !== e.circle);
  return (
    <li
      className={s.vennRow}
      data-look={cardLook(e.priority, e.level)}
      draggable
      onDragStart={(ev) => {
        ev.dataTransfer.setData("application/x-event-id", e.id);
        ev.dataTransfer.effectAllowed = "move";
      }}
    >
      <div className={s.vennMain}>
        <Link href={`/event-research/event/${e.id}`} className={s.vennName} title={e.name} draggable={false}>
          {e.name}
        </Link>
        <div className={s.moveWrap} ref={wrap}>
          <button
            ref={trigger}
            type="button"
            className={s.moveBtn}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={`Move ${e.name} to another column`}
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <circle cx="3" cy="8" r="1.5" fill="currentColor" />
              <circle cx="8" cy="8" r="1.5" fill="currentColor" />
              <circle cx="13" cy="8" r="1.5" fill="currentColor" />
            </svg>
          </button>
          {open ? (
            <div
              ref={menu}
              role="menu"
              aria-label={`Move ${e.name}`}
              className={s.moveMenu}
              onKeyDown={(ev) => {
                const list = items();
                const i = list.indexOf(document.activeElement as HTMLButtonElement);
                if (ev.key === "Escape") {
                  ev.preventDefault();
                  close(true);
                } else if (ev.key === "ArrowDown") {
                  ev.preventDefault();
                  list[(i + 1) % list.length]?.focus();
                } else if (ev.key === "ArrowUp") {
                  ev.preventDefault();
                  list[(i - 1 + list.length) % list.length]?.focus();
                } else if (ev.key === "Tab") {
                  close(false);
                }
              }}
            >
              <span className={s.moveMenuHead}>Move to</span>
              {targets.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  role="menuitem"
                  className={s.moveItem}
                  onClick={() => {
                    close(true);
                    onMove(c.industry);
                  }}
                >
                  {c.title}
                </button>
              ))}
              {e.setByHand ? (
                <button
                  type="button"
                  role="menuitem"
                  className={s.moveItem}
                  data-sep="yes"
                  onClick={() => {
                    close(true);
                    onMove(null);
                  }}
                >
                  {e.attendeesSay ? `Back to default (${e.attendeesSay})` : "Back to default"}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      {e.parts ? <span className={s.vennParts}>{e.parts}</span> : null}
      <div className={s.vennFoot}>
        <span role="group" aria-label={`Priority for ${e.name}`} className={s.vennSeg}>
          {([true, false] as const).map((v) => (
            <button key={String(v)} type="button" draggable={false} data-kind={v ? "yes" : "no"} aria-pressed={e.priority === v} onClick={() => e.priority !== v && onPriority(v)}>
              {v ? "Priority" : "Not priority"}
            </button>
          ))}
        </span>
        <span role="group" aria-label={`Level for ${e.name}`} className={s.vennSeg}>
          {LEVELS.map((l) => (
            <button key={l} type="button" draggable={false} data-kind={l === "Skip" ? "no" : "yes"} title={LEVEL_WORDS[l]} aria-pressed={e.level === l} onClick={() => e.level !== l && onLevel(l)}>
              {l}
            </button>
          ))}
        </span>
      </div>

    </li>
  );
}
