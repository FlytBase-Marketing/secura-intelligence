"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/shared/kit";
import { LEVELS, shownLevel, type Level } from "../rules/groups";
import { setDecisionAction, setPriorityAction } from "../server/actions";
import s from "./event-views.module.css";

/**
 * An event's Priority / Not priority switch and its level switch (L1, L2, L3, Skip). The two are set apart (the
 * user's rule, 17 Dec 2026): changing one never changes the other. With no level saved, an event that is not a
 * priority shows Skip. A click shows at once while the page reloads behind it.
 */
export function PriorityControls({
  id,
  name,
  priority,
  decision,
  variant,
}: {
  id: string;
  name: string;
  priority: boolean;
  decision: string | null;
  /** main = both switches (Priority events, Calendar); event = the level switch alone (the event page). */
  variant: "main" | "event";
}) {
  const [pending, start] = useTransition();
  const [local, setLocal] = useState<{ priority: boolean; decision: string | null } | null>(null);
  const toast = useToast();
  const router = useRouter();
  const now = local && pending ? local : { priority, decision };
  const main = variant === "main";
  const level = shownLevel(now.priority, now.decision);

  function save(next: { priority: boolean; decision: string | null }, run: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setLocal(next);
    start(async () => {
      const res = await run();
      if (!res.ok) toast(res.error, "error");
      router.refresh();
    });
  }
  const setPriority = (value: boolean) => {
    if (value === now.priority) return;
    save({ ...now, priority: value }, () => setPriorityAction({ id, priority: value }));
  };
  const pick = (value: Level) => {
    if (value === now.decision) return;
    save({ ...now, decision: value }, () => setDecisionAction({ id, decision: value }));
  };

  return (
    <div className={main ? s.controls : s.panelField}>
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
      <span className={s.mono} id={`level-${id}`}>
        Level
      </span>
      <div role="group" aria-label={`Level for ${name}`} className={s.switch} data-busy={pending ? "yes" : undefined}>
        {LEVELS.map((l) => (
          <button key={l} type="button" data-kind={l === "Skip" ? "no" : "yes"} aria-pressed={level === l} disabled={pending} onClick={() => pick(l)}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
