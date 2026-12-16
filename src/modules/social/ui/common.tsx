"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { kitStyles as k } from "@/shared/kit";
import { SOCIAL_WORDS as W } from "@/shared/ui/words";
import type { PillarColor, SocialChannel } from "../rules/vocab";
import type { SocialActionResult, SocialPageView } from "../server/types";
import s from "./social.module.css";

// Small pieces shared by the Social Calendar's screens.

export const colorClass = (c: PillarColor) => s[`c-${c}`];
export const cx = (...v: Array<string | false | null | undefined>) =>
  v.filter(Boolean).join(" ");

export const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
export const monthLabel = (year: number, month: number) =>
  new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
export const channelNames = (cs: readonly SocialChannel[]) =>
  cs.map((c) => W.channels[c]).join(", ");

export function useAction() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<SocialActionResult | null>(null);
  const router = useRouter();
  const run = (
    call: () => Promise<SocialActionResult>,
    after?: (r: SocialActionResult) => void,
  ) => {
    setMessage(null);
    start(async () => {
      const r = await call();
      if (!r.ok || r.notice) setMessage(r);
      if (r.ok) router.refresh();
      after?.(r);
    });
  };
  return { run, pending, message, setMessage };
}

export const Message = ({ m }: { m: SocialActionResult | null }) =>
  m ? (
    <p className={m.ok ? s.note : k.errorText} role={m.ok ? "status" : "alert"}>
      {m.message}
    </p>
  ) : null;

export const Svg = ({
  d,
  size = 16,
  fill = false,
}: {
  d: string;
  size?: number;
  fill?: boolean;
}) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill ? "currentColor" : "none"}
    stroke={fill ? "none" : "currentColor"}
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);
export const PENCIL =
  "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4";
export const PLUS = "M12 5v14M5 12h14";
export const PLAY = "M8 5v14l11-7z";
export const CHECK = "M5 12.5l4.5 4.5L19 7.5";
export const CHEV_RIGHT = "M9 6l6 6-6 6";
export const CHEV_LEFT = "M15 6l-6 6 6 6";
export const CHEV_DOWN = "M6 9l6 6 6-6";
export const UPLOAD =
  "M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4";
export const CLOSE = "M6 6l12 12M18 6L6 18";
export const PERSON_PLUS =
  "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.9 3.1-6 7-6s7 2.1 7 6M19 8v6M16 11h6";
export const CAL = "M3.5 5h17v15h-17zM3.5 10h17M8 3v4M16 3v4";

export const VIEW_HREF: Record<SocialPageView, string> = {
  pillars: "/social",
  calendar: "/social?view=calendar",
};
