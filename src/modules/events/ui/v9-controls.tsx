"use client";

import { Fragment, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Button, useToast } from "@/shared/kit";
import { EVENTS_V9_WORDS as W } from "@/shared/ui/words-v8-events";
import { ATTENDANCE_LEVELS, ATTENDANCE_VALUES, type AttendanceLevel, type AttendanceValue } from "../rules/attendance";
import { setBoothRatesAction, setEventAttendanceAction, setEventNotesAction, setSeriesClosedAction } from "../server/v9-actions";
import { useRouter } from "next/navigation";
import st from "./events-v9.module.css";

/** Saves one attendance value; keeps the old one on failure. */
function useAttendance(editionId: string, initial: AttendanceValue) {
  const [value, setValue] = useState<AttendanceValue>(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const save = (next: AttendanceValue) => {
    const before = value;
    setValue(next);
    start(async () => {
      const r = await setEventAttendanceAction({ editionId, value: next });
      if (r.ok) toast(r.message ?? W.attendanceSaved);
      else {
        setValue(before);
        toast(r.error, "error");
      }
    });
  };
  return { value, pending, save };
}

/** Attendance select (All events rows, event page header): Not set, Going, Not going, L1, L2, L3. */
export function AttendanceSelect({ editionId, value: initial, label, large }: { editionId: string; value: AttendanceValue; label: string; large?: boolean }) {
  const { value, pending, save } = useAttendance(editionId, initial);
  const select = (
    <select
      className={`${st.attSelect}${large ? ` ${st.large}` : ""}`}
      aria-label={label}
      value={value}
      data-v={value}
      disabled={pending}
      onChange={(e) => save(e.target.value as AttendanceValue)}
    >
      {ATTENDANCE_VALUES.map((v) => (
        <option key={v} value={v}>
          {W.attendanceChoice[v]}
        </option>
      ))}
    </select>
  );
  if (!large) return select;
  // The event page (owner, 10 Dec 2026): as wide as its words, with a drawn chevron that stays inside the box.
  return (
    <span className={st.attWrap}>
      {select}
      <svg className={st.attChev} width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <path d="M2.5 4.5 6 8l3.5-3.5" />
      </svg>
    </span>
  );
}

/** Confirm attendance card: Yes / No, then L1 / L2 / L3 after Yes; Change goes back to Yes / No. */
export function AttendanceYesNo({ editionId, value: initial, name }: { editionId: string; value: AttendanceValue; name: string }) {
  const { value, pending, save } = useAttendance(editionId, initial);
  const [levels, setLevels] = useState(value === "going" || ATTENDANCE_LEVELS.includes(value as AttendanceLevel));
  const level = ATTENDANCE_LEVELS.includes(value as AttendanceLevel) ? (value as AttendanceLevel) : null;
  const caption = levels ? (level ? W.attendanceChoice[level] : W.levelsHelp) : value === "not_going" ? W.attendanceChoice.not_going : W.attendanceChoice.none;
  return (
    <div className={st.att}>
      <div className={st.attHead}>
        {level ? <b>{caption}</b> : <span className={st.small}>{caption}</span>}
        {levels ? (
          <button
            type="button"
            className={st.chg}
            disabled={pending}
            onClick={() => {
              setLevels(false);
              save("none");
            }}
          >
            {W.change}
          </button>
        ) : null}
      </div>
      {levels ? (
        <div className={st.seg} data-levels="yes" role="group" aria-label={`${W.attendance}, ${name}`}>
          {ATTENDANCE_LEVELS.map((l) => (
            <button key={l} type="button" aria-pressed={level === l} disabled={pending} onClick={() => save(l)}>
              {l}
            </button>
          ))}
        </div>
      ) : (
        <div className={st.seg} role="group" aria-label={`${W.attendance}, ${name}`}>
          <button type="button" aria-pressed={false} disabled={pending} onClick={() => setLevels(true)}>
            {W.yes}
          </button>
          <button type="button" aria-pressed={value === "not_going"} disabled={pending} onClick={() => save("not_going")}>
            {W.no}
          </button>
        </div>
      )}
    </div>
  );
}

/** A wide dialog opened by a button (My events, "+N more"): the kit's Modal is too narrow for a month grid. */
export function DialogButton({
  trigger,
  title,
  sub,
  children,
  triggerClass,
  triggerAttrs,
}: {
  trigger: ReactNode;
  title: string;
  sub?: string;
  children: ReactNode;
  triggerClass?: string;
  /** data-* and aria-label for the trigger (month cards keep their look). */
  triggerAttrs?: Record<string, string | undefined>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <>
      <button type="button" className={triggerClass} onClick={() => setOpen(true)} {...triggerAttrs}>
        {trigger}
      </button>
      <dialog ref={ref} className={st.dialog} aria-label={title} onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && setOpen(false)}>
        {open ? (
          <div className={st.dialogBody}>
            <div className={st.sec}>
              <div className={st.secText}>
                <h2 className={st.h2}>{title}</h2>
                {sub ? <span className={st.small}>{sub}</span> : null}
              </div>
              <Button onClick={() => setOpen(false)}>{W.myEvents.close}</Button>
            </div>
            {children}
          </div>
        ) : null}
      </dialog>
    </>
  );
}

/** Notes rendering: **bold** and "- " bullet lines only, as React nodes (never HTML). */
export function NotesView({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: Array<{ kind: "ul"; items: string[] } | { kind: "p"; text: string }> = [];
  for (const line of lines) {
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    const last = blocks[blocks.length - 1];
    if (bullet) {
      if (last && last.kind === "ul") last.items.push(bullet[1] ?? "");
      else blocks.push({ kind: "ul", items: [bullet[1] ?? ""] });
    } else if (line.trim()) blocks.push({ kind: "p", text: line });
  }
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>));
  return (
    <div className={st.noteView}>
      {blocks.map((b, i) =>
        b.kind === "ul" ? (
          <ul key={i}>
            {b.items.map((it, j) => (
              <li key={j}>{inline(it)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(b.text)}</p>
        ),
      )}
    </div>
  );
}

/** Event page Notes: a plain text box with Bold and Bulleted list, saved with Save. */
export function NotesEditor({ editionId, initial }: { editionId: string; initial: string }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const ref = useRef<HTMLTextAreaElement>(null);
  const edit = (fn: (v: string, a: number, b: number) => { v: string; a: number; b: number }) => {
    const el = ref.current;
    if (!el) return;
    const r = fn(text, el.selectionStart, el.selectionEnd);
    setText(r.v);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(r.a, r.b);
    });
  };
  const bold = () =>
    edit((v, a, b) => {
      const sel = v.slice(a, b) || "bold";
      return { v: `${v.slice(0, a)}**${sel}**${v.slice(b)}`, a: a + 2, b: a + 2 + sel.length };
    });
  const bullets = () =>
    edit((v, a, b) => {
      const start = v.lastIndexOf("\n", a - 1) + 1;
      const end = v.indexOf("\n", b) === -1 ? v.length : v.indexOf("\n", b);
      const block = v
        .slice(start, end)
        .split("\n")
        .map((l) => (/^\s*[-*]\s+/.test(l) ? l : `- ${l}`))
        .join("\n");
      return { v: `${v.slice(0, start)}${block}${v.slice(end)}`, a: start, b: start + block.length };
    });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--s3)" }}>
      <div>
        <div className={st.toolbar} role="toolbar" aria-label="Format">
          <button type="button" aria-label={W.page.bold} title={W.page.bold} style={{ fontWeight: 700 }} onClick={bold}>
            B
          </button>
          <button type="button" aria-label={W.page.bullets} title={W.page.bullets} onClick={bullets}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="5" cy="7" r="1" />
              <circle cx="5" cy="12" r="1" />
              <circle cx="5" cy="17" r="1" />
              <path d="M10 7h10M10 12h10M10 17h10" />
            </svg>
          </button>
        </div>
        <label htmlFor={`note-${editionId}`} className={st.visuallyHidden}>
          {W.page.notes}
        </label>
        <textarea id={`note-${editionId}`} ref={ref} className={st.note} placeholder={W.page.notesPlaceholder} value={text} maxLength={20000} onChange={(e) => setText(e.target.value)} />
      </div>
      {saved.trim() ? <NotesView text={saved} /> : null}
      <div className={st.noteActions}>
        <span className={st.small}>{W.page.notesHelp}</span>
        <Button
          disabled={pending || text === saved}
          onClick={() =>
            start(async () => {
              const r = await setEventNotesAction({ editionId, notes: text });
              if (r.ok) {
                setSaved(text);
                toast(r.message ?? W.page.notesSaved);
              } else toast(r.error, "error");
            })
          }
        >
          {W.page.save}
        </Button>
      </div>
    </div>
  );
}

/** S-local-94: open a series closed to companies again (it returns to the Events lists). */
export function ReopenCompaniesButton({ seriesId }: { seriesId: string }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={st.chg}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await setSeriesClosedAction({ seriesId, closed: false });
          if (r.ok) {
            toast(r.message ?? W.closed.reopened);
            router.refresh();
          } else toast(r.error, "error");
        })
      }
    >
      {W.closed.reopen}
    </button>
  );
}

/**
 * S-local-123 (owner, 15 Dec 2026): booth rates edited in place on the event page. The value (or "Add booth rates")
 * is a button; clicking it opens a text box. Enter or Save keeps it, Esc or Cancel leaves it; empty clears it.
 */
export function BoothRatesEdit({ editionId, initial, meta, canEdit }: { editionId: string; initial: string; meta: string | null; canEdit: boolean }) {
  const [value, setValue] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (editing) input.current?.focus();
  }, [editing]);
  const close = () => {
    setEditing(false);
    requestAnimationFrame(() => button.current?.focus());
  };
  const save = () => {
    const next = draft.trim();
    if (next === value) return close();
    start(async () => {
      const r = await setBoothRatesAction({ editionId, boothRates: next });
      if (!r.ok) return toast(r.error, "error");
      setValue(next);
      close();
      toast(r.message ?? W.page.booth.saved);
      router.refresh();
    });
  };
  if (!canEdit) return value ? <span>{value}</span> : <span className={st.faint}>{W.page.notFound}</span>;
  if (editing)
    return (
      <div className={st.boothEdit}>
        <input
          ref={input}
          className={st.boothInput}
          type="text"
          aria-label={W.page.booth.label}
          placeholder={W.page.booth.placeholder}
          maxLength={500}
          value={draft}
          disabled={pending}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              save();
            } else if (e.key === "Escape") {
              e.preventDefault();
              setDraft(value);
              close();
            }
          }}
        />
        <div className={st.boothActions}>
          <Button variant="primary" disabled={pending} onClick={save}>
            {W.page.booth.save}
          </Button>
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => {
              setDraft(value);
              close();
            }}
          >
            {W.page.booth.cancel}
          </Button>
          <span className={st.small}>{W.page.booth.hint}</span>
        </div>
      </div>
    );
  return (
    <>
      <button
        ref={button}
        type="button"
        className={st.boothValue}
        data-empty={value ? undefined : "yes"}
        title={W.page.booth.edit}
        onClick={() => {
          setDraft(value);
          setEditing(true);
        }}
      >
        <span>{value || W.page.booth.add}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20h4L19 9l-4-4L4 16v4z" />
          <path d="M13.5 6.5l4 4" />
        </svg>
        <span className={st.visuallyHidden}>{`, ${W.page.booth.edit}`}</span>
      </button>
      {value && meta ? <span className={st.small}>{meta}</span> : null}
    </>
  );
}
