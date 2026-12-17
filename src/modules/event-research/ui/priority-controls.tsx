"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/shared/kit";
import { NOT_DECIDED, shownDecision } from "../rules/groups";
import { setDecisionAction, setPriorityAction } from "../server/actions";
import s from "./event-views.module.css";

/**
 * The Priority / Not priority switch and the "How we go" menu of one event. Not priority is a Skip (saved with it);
 * a way of going makes the event a priority. The choice shows at once while the page reloads behind it.
 */
export function PriorityControls({
  id,
  name,
  priority,
  decision,
  options,
  variant,
}: {
  id: string;
  name: string;
  priority: boolean;
  decision: string | null;
  /** The decisions offered in the menu, besides "Not decided". */
  options: readonly string[];
  /** main = switch + menu (menu disabled when not priority); event = the menu alone, every decision offered. */
  variant: "main" | "event";
}) {
  const [pending, start] = useTransition();
  const [local, setLocal] = useState<{ priority: boolean; decision: string | null } | null>(null);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const router = useRouter();
  const now = local && pending ? local : { priority, decision };
  const main = variant === "main";
  const shown = shownDecision(now.priority, now.decision, main);
  const locked = main && !now.priority;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function save(next: { priority: boolean; decision: string | null }, run: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setOpen(false);
    setLocal(next);
    start(async () => {
      const res = await run();
      if (!res.ok) toast(res.error, "error");
      router.refresh();
    });
  }
  const setPriority = (value: boolean) => {
    if (value === now.priority) return;
    save({ priority: value, decision: value ? (now.decision === "Skip" || now.decision === "No-go" ? null : now.decision) : "Skip" }, () => setPriorityAction({ id, priority: value }));
  };
  const pick = (value: string | null) => {
    if (value === now.decision) return setOpen(false);
    const makesPriority = value === null ? now.priority : value !== "Skip" && value !== "No-go";
    save({ priority: makesPriority, decision: value }, () => setDecisionAction({ id, decision: value }));
  };

  return (
    <div className={main ? s.controls : s.heroDecision}>
      {main ? (
        <>
          <span className={s.mono}>Priority?</span>
          <div role="group" aria-label={`Priority for ${name}`} className={s.switch}>
            <button type="button" data-kind="yes" aria-pressed={now.priority} disabled={pending} onClick={() => setPriority(true)}>
              Priority
            </button>
            <button type="button" data-kind="no" aria-pressed={!now.priority} disabled={pending} onClick={() => setPriority(false)}>
              Not priority
            </button>
          </div>
        </>
      ) : null}
      <span className={s.mono}>{main ? "How we go" : "Decision"}</span>
      <div className={s.menuWrap} ref={wrap}>
        <button
          type="button"
          className={s.pill}
          data-d={shown}
          data-busy={pending ? "yes" : undefined}
          disabled={locked || pending}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={`Decision for ${name}: ${shown}`}
          onClick={() => setOpen((o) => !o)}
        >
          <span className={s.sw} data-d={shown} />
          {shown} <span aria-hidden="true">▾</span>
        </button>
        {open ? (
          <div role="menu" className={s.menu} data-align={main ? undefined : "right"}>
            {[null, ...options].map((o) => (
              <button key={o ?? "none"} type="button" role="menuitemradio" aria-checked={(now.decision ?? null) === o} onClick={() => pick(o)}>
                <span className={s.sw} data-d={o ?? NOT_DECIDED} />
                {o ?? NOT_DECIDED}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
