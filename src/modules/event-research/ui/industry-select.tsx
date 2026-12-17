"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/shared/kit";
import { INDUSTRIES } from "../rules/groups";
import { setIndustryAction } from "../server/actions";
import s from "./event-views.module.css";

/**
 * Industry on the event page: the three industries only (user, 17 Dec 2026). The one the attendees point to reads
 * "<Industry> (Default)"; picking it clears the field (worked out from attendees). Picking another sets it by hand.
 * With no security or drone organisations recorded there is no default, and "Not set" stands in for it.
 */
export function IndustrySelect({ id, value, defaultIndustry, hint }: { id: string; value: string | null; defaultIndustry: string | null; hint: string }) {
  // The default option's value is "" (= cleared): an Industry set by hand to the default also shows as the default.
  const toSelect = (v: string | null) => (!v || v === defaultIndustry ? "" : v);
  const [shown, setShown] = useState(toSelect(value));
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
        {defaultIndustry ? null : <option value="">Not set</option>}
        {INDUSTRIES.map((i) =>
          i === defaultIndustry ? (
            <option key={i} value="">
              {i} (Default)
            </option>
          ) : (
            <option key={i} value={i}>
              {i}
            </option>
          ),
        )}
      </select>
      <p id={hintId} className={s.panelHint}>
        {pending ? "Saving…" : hint}
      </p>
    </div>
  );
}
