"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AiMark, Button, useToast } from "@/shared/kit";
import { displayValue, optionToken, parseInput, sourceWord, type FieldDef } from "../rules/fields";
import { reviewSuggestionAction, searchRecordsAction, updateFieldAction } from "../server/actions";
import s from "./event-research.module.css";

export type CellSuggestion = { id: string; proposed: unknown; reason?: string | null; by?: string | null; source?: string | null };
type CellField = Pick<FieldDef, "name" | "label" | "type" | "options" | "relation_object">;

/**
 * One editable value, in a table cell or on the record page. Click (or Enter) to edit; Enter or leaving the box
 * saves, Escape cancels. The last write wins, and the database logs every change in the record's activity.
 */
export function EditableCell({
  object,
  id,
  field,
  value,
  relationLabel,
  suggestion,
  full,
  emptyText = "Empty",
}: {
  object: string;
  id: string;
  field: CellField;
  value: unknown;
  relationLabel?: string | null;
  suggestion?: CellSuggestion | null;
  /** The record page shows the whole value; a table cell shows two lines. */
  full?: boolean;
  /** What an empty value says (default "Empty"), e.g. "Not checked yet". */
  emptyText?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  // The value just saved, shown at once while the page reloads behind it (cleared when the saved value arrives).
  const [saved, setSaved] = useState<{ value: unknown } | null>(null);
  const toast = useToast();
  const router = useRouter();
  const shown = saved && pending ? saved.value : value;

  function save(next: unknown) {
    setEditing(false);
    if (sameValue(next, value)) return;
    setSaved({ value: next });
    start(async () => {
      const res = await updateFieldAction({ object, id, field: field.name, value: next });
      if (!res.ok) toast(res.error, "error");
      router.refresh();
    });
  }
  function saveText(raw: string) {
    const parsed = parseInput(field.type, raw);
    if (!parsed.ok) {
      toast(parsed.error, "error");
      setEditing(false);
      return;
    }
    save(parsed.value);
  }

  const text = displayValue(field.type, shown, field.type === "RELATION" && shown !== value ? "Saving…" : relationLabel);
  const label = `${field.label}: ${text || emptyText.toLowerCase()}. Edit`;
  let body: React.ReactNode;

  if (field.type === "BOOLEAN") {
    body = (
      <input type="checkbox" className={s.check} checked={shown === true} disabled={pending} aria-label={field.label} onChange={(e) => save(e.target.checked)} />
    );
  } else if (editing && (field.type === "SELECT" || field.type === "MULTI_SELECT")) {
    body = <OptionEditor field={field} value={value} onSave={save} onCancel={() => setEditing(false)} />;
  } else if (editing && field.type === "RELATION") {
    body = <RelationEditor target={field.relation_object ?? ""} label={field.label} onSave={save} onCancel={() => setEditing(false)} canClear={value !== null && value !== undefined} />;
  } else if (editing) {
    body = <TextEditor field={field} value={value} onSave={saveText} onCancel={() => setEditing(false)} />;
  } else {
    body = (
      <>
        <button type="button" className={s.display} data-empty={text ? undefined : "yes"} data-busy={pending ? "yes" : undefined} aria-label={label} onClick={() => setEditing(true)}>
          {field.type === "SELECT" && text ? (
            <OptionChip field={field} value={text} />
          ) : field.type === "MULTI_SELECT" && Array.isArray(shown) && shown.length ? (
            <span className={s.options}>
              {shown.map((v) => (
                <OptionChip key={String(v)} field={field} value={String(v)} />
              ))}
            </span>
          ) : (
            <span className={full ? s.full : s.clamp}>{text || emptyText}</span>
          )}
        </button>
        {field.type === "LINK" && text ? (
          <a className={s.open} href={text} target="_blank" rel="noreferrer">
            Open link
          </a>
        ) : null}
        {field.type === "RELATION" && typeof value === "string" && field.relation_object ? (
          <Link className={s.open} href={`/event-research/${field.relation_object}/${value}`}>
            Open record
          </Link>
        ) : null}
      </>
    );
  }

  return (
    <div className={s.cell}>
      {body}
      {suggestion ? <SuggestionLine field={field} suggestion={suggestion} full={full} /> : null}
    </div>
  );
}

function sameValue(a: unknown, b: unknown): boolean {
  const norm = (v: unknown) => (v === undefined || v === "" ? null : v);
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}

function OptionChip({ field, value }: { field: CellField; value: string }) {
  const opt = field.options.find((o) => o.value === value);
  return (
    <span className={s.option} data-color={optionToken(opt?.color)}>
      {opt?.label ?? value}
    </span>
  );
}

function TextEditor({ field, value, onSave, onCancel }: { field: CellField; value: unknown; onSave: (raw: string) => void; onCancel: () => void }) {
  const initial = value === null || value === undefined ? "" : Array.isArray(value) ? value.join(", ") : String(value);
  const done = useRef(false);
  const finish = (raw: string) => {
    if (done.current) return;
    done.current = true;
    onSave(raw);
  };
  const cancel = () => {
    done.current = true;
    onCancel();
  };
  if (field.type === "RICH_TEXT") {
    return (
      <textarea
        className={s.input}
        defaultValue={initial}
        autoFocus
        aria-label={field.label}
        onBlur={(e) => finish(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") cancel();
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) finish(e.currentTarget.value);
        }}
      />
    );
  }
  const type = field.type === "NUMBER" || field.type === "RATING" ? "text" : field.type === "DATE" ? "date" : field.type === "LINK" ? "url" : "text";
  return (
    <input
      className={s.input}
      type={type}
      inputMode={field.type === "NUMBER" || field.type === "RATING" ? "decimal" : undefined}
      defaultValue={field.type === "DATE" ? initial.slice(0, 10) : initial}
      autoFocus
      aria-label={field.label}
      onBlur={(e) => finish(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
        if (e.key === "Enter") finish(e.currentTarget.value);
      }}
    />
  );
}

function OptionEditor({ field, value, onSave, onCancel }: { field: CellField; value: unknown; onSave: (v: unknown) => void; onCancel: () => void }) {
  const multi = field.type === "MULTI_SELECT";
  const [picked, setPicked] = useState<string[]>(Array.isArray(value) ? value.map(String) : []);
  if (!multi) {
    return (
      <select
        className={s.input}
        defaultValue={typeof value === "string" ? value : ""}
        autoFocus
        aria-label={field.label}
        onChange={(e) => onSave(e.target.value === "" ? null : e.target.value)}
        onBlur={onCancel}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
        }}
      >
        <option value="">Empty</option>
        {field.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label ?? o.value}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div className={s.cell}>
      {field.options.map((o) => (
        <label key={o.value} className={s.editRow}>
          <input
            type="checkbox"
            className={s.check}
            checked={picked.includes(o.value)}
            onChange={(e) => setPicked((p) => (e.target.checked ? [...p, o.value] : p.filter((x) => x !== o.value)))}
          />
          {o.label ?? o.value}
        </label>
      ))}
      <div className={s.editRow}>
        <Button className={s.small} onClick={() => onSave(picked.length ? picked : null)}>
          Save
        </Button>
        <Button variant="text" className={s.small} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function RelationEditor({ target, label, onSave, onCancel, canClear }: { target: string; label: string; onSave: (id: string | null) => void; onCancel: () => void; canClear: boolean }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Array<{ id: string; name: string }>>([]);
  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      const rows = await searchRecordsAction({ object: target, q });
      if (live) setResults(rows);
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, target]);
  return (
    <div className={s.picker}>
      <input
        className={s.input}
        value={q}
        autoFocus
        placeholder="Search by name"
        aria-label={`${label}: search`}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
        }}
      />
      <ul className={s.results}>
        {results.map((r) => (
          <li key={r.id}>
            <button type="button" className={s.result} onClick={() => onSave(r.id)}>
              {r.name}
            </button>
          </li>
        ))}
        {results.length === 0 ? <li className={s.result}>No match</li> : null}
        {canClear ? (
          <li>
            <button type="button" className={s.result} onClick={() => onSave(null)}>
              Clear this field
            </button>
          </li>
        ) : null}
        <li>
          <button type="button" className={s.result} onClick={onCancel}>
            Cancel
          </button>
        </li>
      </ul>
    </div>
  );
}

/** An open AI suggestion for this field: Accept writes it as your change, Dismiss keeps the value. Both are logged. */
export function SuggestionLine({ field, suggestion, full, why }: { field: CellField; suggestion: CellSuggestion; full?: boolean; why?: boolean }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const proposed = displayValue(field.type, suggestion.proposed) || "Empty";
  const from = `${suggestion.by ?? ""}${suggestion.source ? ` (${sourceWord(suggestion.source)})` : ""}`;
  function review(decision: "accept" | "dismiss") {
    start(async () => {
      const res = await reviewSuggestionAction({ id: suggestion.id, decision });
      if (!res.ok) toast(res.error, "error");
      router.refresh();
    });
  }
  // In a table cell: one line, the reason on hover. On the record page: the reason in full. "why": behind a toggle.
  return (
    <div className={s.suggestion} title={full || why ? undefined : [suggestion.reason, from].filter(Boolean).join(" · ")}>
      <span>
        <AiMark /> AI suggestion: <strong>{proposed}</strong>
      </span>
      {full && suggestion.reason ? <span className={s.reason}>{suggestion.reason}</span> : null}
      {full && from ? <span className={s.reason}>{from}</span> : null}
      {why && (suggestion.reason || from) ? (
        <details className={s.why}>
          <summary>Why</summary>
          {suggestion.reason ? <p className={s.reason}>{suggestion.reason}</p> : null}
          {from ? <p className={s.reason}>{from}</p> : null}
        </details>
      ) : null}
      <span className={s.suggestionActions}>
        <Button variant="text" className={s.small} disabled={pending} onClick={() => review("accept")}>
          Accept
        </Button>
        <Button variant="text" className={s.small} disabled={pending} onClick={() => review("dismiss")}>
          Dismiss
        </Button>
      </span>
    </div>
  );
}
