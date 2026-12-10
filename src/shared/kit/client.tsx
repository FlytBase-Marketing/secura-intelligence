"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { plainCaught } from "@/shared/db-errors";
import s from "./kit.module.css";
import { useReportPending } from "./nav-pending";

/**
 * V7 kit, interactive leaves (owner decision 18). Keep them small; pages stay
 * Server Components and pass plain props.
 */

/* ---------------- filters in the URL ---------------- */

export type FilterSelect = { name: string; label: string; options: Array<{ value: string; label: string }>; allLabel?: string };

/**
 * Labelled selects + Search + Clear. Every change rewrites the URL (and drops
 * `page`), so the server pages the list and the link can be shared.
 */
/** Reads the URL, so it wraps itself in <Suspense>. */
export function FilterBar(props: FilterBarProps) {
  return (
    <Suspense fallback={<div className={s.filterBar} style={{ minHeight: 70 }} />}>
      <FilterBarInner {...props} />
    </Suspense>
  );
}

type FilterBarProps = {
  selects: FilterSelect[];
  search?: { name?: string; label?: string; placeholder?: string };
  keep?: string[];
};

function FilterBarInner({
  selects,
  search,
  keep = [],
}: {
  selects: FilterSelect[];
  search?: { name?: string; label?: string; placeholder?: string };
  /** URL params that Clear keeps (e.g. the quick view `view`). */
  keep?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  // The shell's bar and dim while the filtered list loads (nav-pending.tsx).
  useReportPending(pending);
  const qName = search?.name ?? "q";
  const [q, setQ] = useState(params.get(qName) ?? "");

  const push = useCallback(
    (next: URLSearchParams) => {
      next.delete("page");
      const qs = next.toString();
      start(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    },
    [pathname, router],
  );

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    push(next);
  }

  // Search applies 400 ms after typing stops.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      if ((params.get(qName) ?? "") !== q) setParam(qName, q.trim());
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the typed text should restart the timer
  }, [q]);

  function clear() {
    const next = new URLSearchParams();
    for (const k of keep) {
      const v = params.get(k);
      if (v) next.set(k, v);
    }
    setQ("");
    push(next);
  }

  const active = selects.some((f) => params.get(f.name)) || Boolean(params.get(qName));

  return (
    <div className={s.filterBar} aria-busy={pending}>
      {selects.map((f) => (
        <label key={f.name} className={s.field} data-set={params.get(f.name) ? "yes" : undefined}>
          <span className={s.small}>{f.label}</span>
          <select className={s.control} value={params.get(f.name) ?? ""} onChange={(e) => setParam(f.name, e.target.value)}>
            <option value="">{f.allLabel ?? "All"}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}
      {search ? (
        <label className={`${s.field} ${s.search}`}>
          <span className={s.small}>{search.label ?? "Search"}</span>
          <input className={s.control} type="search" value={q} placeholder={search.placeholder ?? search.label ?? "Search"} onChange={(e) => setQ(e.target.value)} />
        </label>
      ) : null}
      <button type="button" className={s.textBtn} onClick={clear} disabled={!active}>
        Clear
      </button>
    </div>
  );
}

/** Link-like "Clear filters" used inside empty states. */
export function ClearFiltersButton(props: { keep?: string[] }) {
  return (
    <Suspense fallback={null}>
      <ClearFiltersInner {...props} />
    </Suspense>
  );
}

function ClearFiltersInner({ keep = [] }: { keep?: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <button
      type="button"
      className={s.textBtn}
      onClick={() => {
        const next = new URLSearchParams();
        for (const k of keep) {
          const v = params.get(k);
          if (v) next.set(k, v);
        }
        const qs = next.toString();
        router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      }}
    >
      Clear filters
    </button>
  );
}

/* ---------------- toast ---------------- */

type Toast = { id: number; text: string; tone: "ok" | "error" };
const ToastContext = createContext<((text: string, tone?: "ok" | "error") => void) | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((text: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 8000 : 4000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className={s.toastRegion} role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`${s.toast} ${t.tone === "error" ? s.error : ""}`}>
            <span>{t.text}</span>
            <button type="button" className={s.textBtn} style={{ color: "inherit" }} onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
              Dismiss
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Show a short message. Falls back to a no-op outside the provider. */
export function useToast() {
  return useContext(ToastContext) ?? (() => undefined);
}

/* ---------------- modal ---------------- */

/**
 * A native <dialog> opened by its trigger button. `children` gets a `close`
 * function so a form inside can close it after its action succeeds.
 */
export function Modal({
  trigger,
  triggerVariant = "secondary",
  title,
  description,
  children,
  triggerDisabled,
  triggerTitle,
  triggerClassName,
}: {
  trigger: ReactNode;
  triggerVariant?: "secondary" | "primary" | "text";
  title: string;
  description?: ReactNode;
  children: (close: () => void) => ReactNode;
  triggerDisabled?: boolean;
  triggerTitle?: string;
  /** Extra class on the trigger button (an icon-only trigger sizes itself square). */
  triggerClassName?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const cls = triggerVariant === "primary" ? s.primary : triggerVariant === "text" ? s.textBtn : s.btn;
  return (
    <>
      <button
        type="button"
        className={triggerClassName ? `${cls} ${triggerClassName}` : cls}
        disabled={triggerDisabled}
        title={triggerTitle}
        onClick={() => setOpen(true)}
      >
        {trigger}
      </button>
      <dialog ref={ref} className={s.modal} aria-labelledby={titleId} onClose={() => setOpen(false)}>
        <div className={s.modalBody}>
          <h2 className={s.section} id={titleId}>
            {title}
          </h2>
          {description ? <p className={s.muted}>{description}</p> : null}
          {open ? children(close) : null}
        </div>
      </dialog>
    </>
  );
}

export type Choice = { value: string; label: string; description?: string };
/** Radio choices inside a modal or form (e.g. reject reasons, participation). */
export function ChoiceList({ name, choices, defaultValue }: { name: string; choices: Choice[]; defaultValue?: string }) {
  return (
    <div className={s.stack} role="radiogroup">
      {choices.map((c) => (
        <label key={c.value} className={s.choice}>
          <input type="radio" name={name} value={c.value} defaultChecked={c.value === defaultValue} required />
          <span className={s.stack} style={{ gap: 2 }}>
            <span>{c.label}</span>
            {c.description ? <span className={s.small}>{c.description}</span> : null}
          </span>
        </label>
      ))}
    </div>
  );
}

/* ---------------- server-action form with toast ---------------- */

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

/**
 * A form that calls a server action returning ActionResult, shows a toast, and
 * refreshes the page on success. Use for every write button in V7 screens.
 */
export function ActionForm({
  action,
  children,
  onDone,
  className,
  refresh = true,
  id,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  children: ReactNode | ((pending: boolean) => ReactNode);
  onDone?: () => void;
  className?: string;
  refresh?: boolean;
  /** Lets a submit button outside the form (e.g. in the page header) submit it with `form={id}`. */
  id?: string;
}) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Set at submit, before React re-renders: a second Enter or click in the same moment is ignored.
  const busy = useRef(false);
  return (
    <form
      id={id}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (busy.current) return;
        busy.current = true;
        // Read the fields before the fieldset disables them (disabled fields are left out of FormData).
        const fd = new FormData(e.currentTarget);
        setError(null);
        start(async () => {
          try {
            const r = await action(fd);
            if (r.ok) {
              if (r.message) toast(r.message);
              onDone?.();
              if (refresh) router.refresh();
            } else {
              setError(r.error);
              toast(r.error, "error");
            }
          } catch (err) {
            const msg = plainCaught(err);
            setError(msg);
            toast(msg, "error");
          } finally {
            busy.current = false;
          }
        });
      }}
      aria-busy={pending}
    >
      {/* Every field and button is disabled while the action runs, so no form can be sent twice. */}
      <fieldset disabled={pending} className={s.formFieldset}>
        {typeof children === "function" ? children(pending) : children}
      </fieldset>
      {error ? (
        <p className={s.errorText} role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

/* ---------------- row selection + bulk bar ---------------- */

const SelectionContext = createContext<{ selected: Set<string>; toggle: (id: string) => void; setAll: (ids: string[], on: boolean) => void } | null>(
  null,
);

/** Wrap a table to enable row checkboxes (<RowCheckbox>) and a sticky bulk bar. */
export function Selection({ children, bulk }: { children: ReactNode; bulk: (ids: string[], clear: () => void) => ReactNode }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const value = useMemo(
    () => ({
      selected,
      toggle: (id: string) =>
        setSelected((prev) => {
          const n = new Set(prev);
          if (n.has(id)) n.delete(id);
          else n.add(id);
          return n;
        }),
      setAll: (ids: string[], on: boolean) => setSelected(on ? new Set(ids) : new Set()),
    }),
    [selected],
  );
  const ids = [...selected];
  return (
    <SelectionContext.Provider value={value}>
      {children}
      {ids.length > 0 ? (
        <div className={s.bulkBar} role="region" aria-label="Selected rows">
          <span className={s.num}>{ids.length} selected</span>
          {bulk(ids, () => setSelected(new Set()))}
          <button type="button" className={s.textBtn} onClick={() => setSelected(new Set())}>
            Clear selection
          </button>
        </div>
      ) : null}
    </SelectionContext.Provider>
  );
}

export function RowCheckbox({ id, label = "Select row" }: { id: string; label?: string }) {
  const ctx = useContext(SelectionContext);
  if (!ctx) return null;
  return (
    <label className={s.cb}>
      <input type="checkbox" aria-label={label} checked={ctx.selected.has(id)} onChange={() => ctx.toggle(id)} />
    </label>
  );
}

export function SelectAllCheckbox({ ids }: { ids: string[] }) {
  const ctx = useContext(SelectionContext);
  if (!ctx) return null;
  const all = ids.length > 0 && ids.every((i) => ctx.selected.has(i));
  return (
    <label className={s.cb}>
      <input type="checkbox" aria-label="Select all" checked={all} onChange={() => ctx.setAll(ids, !all)} />
    </label>
  );
}

/* ---------------- small popover menu (top-bar menus) ---------------- */

export function Popover({ label, button, children, align = "right" }: { label: string; button: ReactNode; children: ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" className={s.btn} aria-haspopup="true" aria-expanded={open} aria-label={label} onClick={() => setOpen((v) => !v)}>
        {button}
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label={label}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            [align]: 0,
            minWidth: 280,
            maxWidth: "min(380px, calc(100vw - 32px))",
            background: "var(--surface)",
            border: "1px solid var(--hairline)",
            borderRadius: "var(--radius)",
            boxShadow: "0 8px 24px rgba(26,29,33,0.10)",
            padding: "var(--s2)",
            zIndex: 50,
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
