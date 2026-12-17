"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { nextTrail, readTrail, type Crumb } from "../rules/trail";
import s from "./event-views.module.css";

const BASE = "/event-research";
const TRAIL_KEY = "event-research:trail";
const SCROLL_KEY = "event-research:scroll:";
const ROOT: Crumb = { label: "Event research", href: BASE };
const FALLBACK: Crumb = { label: "List view", href: BASE };

function store(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/**
 * Breadcrumbs that remember where you came from (owner, 17 Dec 2026). A view (kind "view") starts the trail; a page
 * (kind "page") is added to it. The first paint shows "Event research › <here>"; the stored trail fills in after.
 */
export function TrailCrumbs({ here, kind }: { here: Crumb; kind: "view" | "page" }) {
  // The stored trail, read on the client only (the server and the first paint use null).
  const raw = useSyncExternalStore(subscribe, () => store()?.getItem(TRAIL_KEY) ?? null, () => null);
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  // Working the trail out again from a trail that already ends here gives the same trail, so this is stable.
  const trail = hydrated ? nextTrail(readTrail(raw, BASE), here, kind, FALLBACK) : kind === "view" ? [here] : [FALLBACK, here];
  const saved = JSON.stringify(trail);
  useEffect(() => {
    if (hydrated) store()?.setItem(TRAIL_KEY, saved);
  }, [hydrated, saved]);
  const items = [ROOT, ...trail];
  return (
    <nav aria-label="Breadcrumb">
      <ol className={s.crumbs}>
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${c.href}-${i}`}>
              {last ? <span aria-current="page">{c.label}</span> : <Link href={c.href}>{c.label}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * A box that remembers how far it (and the window) was scrolled, per view address, so the breadcrumb back to a view
 * lands exactly where you left off, not at the top. Pass `className` for a box that scrolls on its own.
 */
export function ScrollMemory({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const st = store();
    const key = SCROLL_KEY + id;
    const el = box.current;
    let raw: { top?: unknown; y?: unknown } = {};
    try {
      raw = JSON.parse(st?.getItem(key) ?? "{}") as typeof raw;
    } catch {
      raw = {};
    }
    const top = typeof raw.top === "number" ? raw.top : 0;
    const y = typeof raw.y === "number" ? raw.y : 0;
    // Twice: once now, once after the router's own scroll to the top has run.
    const restore = () => {
      if (el && top) el.scrollTop = top;
      if (y) window.scrollTo({ top: y });
    };
    restore();
    const frame = requestAnimationFrame(() => requestAnimationFrame(restore));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      clearTimeout(timer);
      timer = setTimeout(() => st?.setItem(key, JSON.stringify({ top: el?.scrollTop ?? 0, y: window.scrollY })), 120);
    };
    el?.addEventListener("scroll", save, { passive: true });
    window.addEventListener("scroll", save, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      el?.removeEventListener("scroll", save);
      window.removeEventListener("scroll", save);
    };
  }, [id]);
  return (
    <div ref={box} className={className}>
      {children}
    </div>
  );
}
