"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/shared/kit";
import { INDUSTRIES } from "../rules/groups";
import { setIndustryAction } from "../server/actions";
import s from "./event-views.module.css";

/**
 * Industry on the event page: a labelled dropdown. "Worked out from attendees" (empty) or Security / Both / Drone set
 * by hand. The hint under it says what the attendees say, and is tied to the dropdown for screen readers.
 */
export function IndustrySelect({ id, value, hint }: { id: string; value: string | null; hint: string }) {
  const [shown, setShown] = useState(value ?? "");
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const inputId = useId();
  const hintId = useId();
  return (
    <div className={s.panelField}>
      <label htmlFor={inputId} className={s.mono}>
        Industry
      </label>
      <select
        id={inputId}
        className={s.panelSelect}
        value={shown}
        disabled={pending}
        aria-describedby={hintId}
        onChange={(e) => {
          const next = e.target.value;
          const before = shown;
          setShown(next);
          start(async () => {
            const res = await setIndustryAction({ id, industry: next || null });
            if (!res.ok) {
              setShown(before);
              toast(res.error, "error");
            }
            router.refresh();
          });
        }}
      >
        <option value="">Worked out from attendees</option>
        {INDUSTRIES.map((i) => (
          <option key={i} value={i}>
            {i}
          </option>
        ))}
      </select>
      <p id={hintId} className={s.panelHint}>
        {pending ? "Saving…" : hint}
      </p>
    </div>
  );
}
