"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/shared/kit";
import { LEVELS, shownLevel, type Level } from "../rules/groups";
import { reviewSuggestionAction, setDecisionAction, setPriorityAction } from "../server/actions";
import s from "./event-views.module.css";

/**
 * An event's Priority / Not priority switch and its level switch (L1, L2, L3, Skip). The two are set apart (the
 * user's rule, 17 Dec 2026): changing one never changes the other. With no level saved, an event that is not a
 * priority shows Skip. A click shows at once while the page reloads behind it.
 *
 * An open AI suggestion for the level is a lime outline on the suggested level (user, 17 Dec 2026), never a fill, so it
 * never looks like a choice made by hand. Clicking the outlined level accepts the suggestion; picking another level
 * dismisses it. Both are logged.
 */
export function PriorityControls({
  id,
  name,
  priority,
  decision,
  variant,
  suggestion,
}: {
  id: string;
  name: string;
  priority: boolean;
  decision: string | null;
  /** main = the List view row (stacked); event = the line under the event name (inline). Both show Priority and Level. */
  variant: "main" | "event";
  /** The open AI suggestion for the level, if any. */
  suggestion?: { id: string; proposed: unknown; reason?: string | null; by?: string | null } | null;
}) {
  const [pending, start] = useTransition();
  const [local, setLocal] = useState<{ priority: boolean; decision: string | null } | null>(null);
  const toast = useToast();
  const router = useRouter();
  const now = local && pending ? local : { priority, decision };
  const main = variant === "main";
  const level = shownLevel(now.priority, now.decision);
  const [reviewed, setReviewed] = useState(false);
  const hintId = useId();
  const proposed = typeof suggestion?.proposed === "string" ? suggestion.proposed : null;
  // The suggested level ("No-go" reads as Skip); none once it is accepted or dismissed here.
  const suggested = !reviewed && suggestion && proposed ? (proposed === "No-go" ? "Skip" : (LEVELS as readonly string[]).includes(proposed) ? (proposed as Level) : null) : null;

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
    if (suggestion && suggested && value === suggested) {
      // the outlined level: accept the AI suggestion (it saves the level, as the person)
      setReviewed(true);
      save({ ...now, decision: proposed }, () => reviewSuggestionAction({ id: suggestion.id, decision: "accept" }));
      return;
    }
    if (value === now.decision) return;
    const dismiss = suggestion && suggested ? suggestion.id : null;
    if (dismiss) setReviewed(true);
    save({ ...now, decision: value }, async () => {
      const res = await setDecisionAction({ id, decision: value });
      if (res.ok && dismiss) await reviewSuggestionAction({ id: dismiss, decision: "dismiss" });
      return res;
    });
  };
  const aiWords = suggested ? `AI suggestion: ${suggested}${suggestion?.reason ? `. ${suggestion.reason}` : ""}` : "";

  return (
    <div className={main ? s.controls : s.panelField}>
      {/* Priority on both: the List view rows and the event page line (user, 17 Dec 2026) */}
      <span className={s.mono}>Priority?</span>
      <div role="group" aria-label={`Priority for ${name}`} className={s.switch}>
        <button type="button" data-kind="yes" aria-pressed={now.priority} disabled={pending} onClick={() => setPriority(true)}>
          Priority
        </button>
        <button type="button" data-kind="no" aria-pressed={!now.priority} disabled={pending} onClick={() => setPriority(false)}>
          Not priority
        </button>
      </div>
      <span className={s.mono} id={`level-${id}`}>
        Level
      </span>
      <div role="group" aria-label={`Level for ${name}`} className={s.switch} data-busy={pending ? "yes" : undefined}>
        {LEVELS.map((l) => (
          <button
            key={l}
            type="button"
            data-kind={l === "Skip" ? "no" : "yes"}
            data-ai={suggested === l && level !== l ? "yes" : undefined}
            aria-pressed={level === l}
            aria-describedby={suggested === l ? hintId : undefined}
            title={suggested === l ? `${aiWords} Click to accept.` : undefined}
            disabled={pending}
            onClick={() => pick(l)}
          >
            {l}
          </button>
        ))}
      </div>
      {suggested ? (
        <span id={hintId} className={s.visuallyHidden}>
          {aiWords}. Click it to accept, or pick another level to dismiss it.
        </span>
      ) : null}
      {!main && suggested && suggestion?.reason ? (
        <details className={s.aiWhy}>
          <summary>
            <span className={s.aiMark} aria-hidden="true" /> AI suggests {suggested}: why
          </summary>
          <p>{suggestion.reason}</p>
        </details>
      ) : null}
    </div>
  );
}
