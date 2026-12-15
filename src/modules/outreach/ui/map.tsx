"use client";

import { useEffect, useMemo, useState } from "react";
import { DataTable, DotWord, EmptyState, Small, Stack, TextLink, kitStyles as k } from "@/shared/kit";
import { OUTREACH_WORDS as W } from "@/shared/ui/words-outreach";
import s from "./map.module.css";

/**
 * Outreach › Map (the tracker's Map, owner decision 32): countries coloured by the most urgent status (Action needed)
 * or the furthest lead status (Lead status), a bubble with the number of accounts, view buttons and zoom; a click on a
 * country shows only its accounts. Shapes: Natural Earth 1:50m (public domain), Equal Earth projection, 1000×520,
 * loaded from /outreach/world.json when the page opens.
 */
export type MapAccount = {
  id: string;
  name: string;
  countryCode: string | null;
  type: string;
  /** reply | overdue | on_track | none (closed accounts are left out). */
  flag: "reply" | "overdue" | "on_track" | "none";
  stage: "new" | "attempted" | "connected" | "meeting_booked";
  statusWord: string;
  nextStep: string | null;
  due: string | null;
};

type World = { w: number; h: number; c: Array<{ c: string; n: string; d: string; x: number; y: number; b: [number, number, number, number] }> };
type Mode = "action" | "progress";
type View = [number, number, number, number];

/** Common non-ISO codes seen in data. */
const FIX: Record<string, string> = { UK: "GB", EL: "GR", DD: "DE" };
const ccOf = (c: string | null) => {
  const x = (c ?? "").trim().toUpperCase();
  return x ? (FIX[x] ?? x) : "?";
};
const ACTION_ORDER = ["reply", "overdue", "on_track", "none"] as const;
const PROGRESS_ORDER = ["meeting_booked", "connected", "attempted", "new"] as const;
const EUROPE: View = [440, 40, 170, 120];
const SWATCH: Record<string, string> = {
  reply: "var(--ev-likely)",
  overdue: "var(--ev-disagree)",
  on_track: "var(--ev-verified)",
  none: "var(--ev-weak)",
  meeting_booked: "var(--seq-1)",
  connected: "var(--seq-2)",
  attempted: "var(--seq-3)",
  new: "var(--seq-5)",
};
const DOT: Record<MapAccount["flag"], string> = { reply: "likely", overdue: "stale", on_track: "fresh", none: "single_weak_source" };

function aspect(v: View, w: World): View {
  const ar = w.w / w.h;
  let [x, y, vw, vh] = v;
  if (vw / vh < ar) {
    const nw = vh * ar;
    x -= (nw - vw) / 2;
    vw = nw;
  } else {
    const nh = vw / ar;
    y -= (nh - vh) / 2;
    vh = nh;
  }
  vw = Math.min(Math.max(vw, 60), w.w * 1.05);
  vh = vw / ar;
  return [x, y, vw, vh];
}

function fit(codes: string[], w: World): View {
  const bs = w.c.filter((x) => codes.includes(x.c)).map((x) => [Math.max(x.b[0], x.x - 45), Math.max(x.b[1], x.y - 30), Math.min(x.b[2], x.x + 45), Math.min(x.b[3], x.y + 30)] as const);
  if (!bs.length) return [0, 0, w.w, w.h];
  const x0 = Math.min(...bs.map((b) => b[0]));
  const y0 = Math.min(...bs.map((b) => b[1]));
  const x1 = Math.max(...bs.map((b) => b[2]));
  const y1 = Math.max(...bs.map((b) => b[3]));
  const vw = Math.max(x1 - x0, 160) * 1.15;
  const vh = Math.max(y1 - y0, 90) * 1.2;
  return aspect([(x0 + x1) / 2 - vw / 2, (y0 + y1) / 2 - vh / 2, vw, vh], w);
}

export function OutreachMap({ accounts }: { accounts: MapAccount[] }) {
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<Mode>("action");
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/outreach/world.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((w: World) => live && setWorld(w))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const groups = useMemo(() => {
    const g = new Map<string, MapAccount[]>();
    for (const a of accounts) {
      const c = ccOf(a.countryCode);
      g.set(c, [...(g.get(c) ?? []), a]);
    }
    return g;
  }, [accounts]);

  const top = (list: MapAccount[]) =>
    mode === "action" ? (ACTION_ORDER.find((f) => list.some((a) => a.flag === f)) ?? null) : (PROGRESS_ORDER.find((p) => list.some((a) => a.stage === p)) ?? null);

  const ranked = [...groups.entries()].sort(
    ([ca, la], [cb, lb]) =>
      Number(ca === "?") - Number(cb === "?") ||
      lb.filter((a) => a.flag === "reply" || a.flag === "overdue").length - la.filter((a) => a.flag === "reply" || a.flag === "overdue").length ||
      lb.length - la.length ||
      ca.localeCompare(cb),
  );
  const name = (c: string) => (c === "?" ? W.map.noCountry : (world?.c.find((x) => x.c === c)?.n ?? c));
  const vb = view ?? (world ? fit([...groups.keys()], world) : ([0, 0, 1000, 520] as View));
  const zoom = (f: number) => {
    if (!world) return;
    const [x, y, w, h] = vb;
    setView(aspect([x + (w - w * f) / 2, y + (h - h * f) / 2, w * f, h * f], world));
  };
  const rankFlag = (a: MapAccount) => ACTION_ORDER.indexOf(a.flag);
  const keys = mode === "action" ? ACTION_ORDER.map((f) => [f, W.map.actionKeys[f]] as const) : PROGRESS_ORDER.map((p) => [p, W.map.progressKeys[p]] as const);

  return (
    <Stack gap={4}>
      <div className={s.controls}>
        <div className={k.row} role="group" aria-label="Colour the map by">
          {(["action", "progress"] as const).map((m) => (
            <button key={m} type="button" className={mode === m ? k.primary : k.btn} aria-pressed={mode === m} onClick={() => setMode(m)}>
              {W.map.modes[m]}
            </button>
          ))}
        </div>
        <div className={k.row} role="group" aria-label="View">
          <button type="button" className={k.textBtn} onClick={() => setView(null)}>
            {W.map.views.fit}
          </button>
          <button type="button" className={k.textBtn} onClick={() => world && setView(aspect(EUROPE, world))}>
            {W.map.views.europe}
          </button>
          <button type="button" className={k.textBtn} onClick={() => world && setView([0, 0, world.w, world.h])}>
            {W.map.views.world}
          </button>
        </div>
      </div>
      <div className={s.wrap}>
        {world ? (
          <svg className={s.svg} viewBox={vb.join(" ")} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of accounts in outreach by country">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="transparent" onClick={() => setSel(null)} />
            {world.c.map((x) => {
              const list = groups.get(x.c);
              const t = list ? top(list) : null;
              const cls = [s.cty, list ? s.has : "", t ? s[`f-${t}`] : "", sel === x.c ? s.sel : ""].join(" ");
              return list ? (
                <path
                  key={x.c}
                  d={x.d}
                  className={cls}
                  tabIndex={0}
                  role="button"
                  aria-label={`${x.n}: ${W.map.accounts(list.length)}`}
                  onClick={() => setSel(sel === x.c ? null : x.c)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSel(sel === x.c ? null : x.c);
                    }
                  }}
                >
                  <title>{`${x.n}: ${W.map.accounts(list.length)}`}</title>
                </path>
              ) : (
                <path key={x.c} d={x.d} className={cls} />
              );
            })}
            {world.c
              .filter((x) => groups.has(x.c))
              .map((x) => {
                const n = groups.get(x.c)?.length ?? 0;
                const r = Math.max(9, Math.min(15, 7 + Math.sqrt(n) * 2.2)) * (vb[2] / 1000) * 1.6;
                return (
                  <g key={`b-${x.c}`} className={s.bub} transform={`translate(${x.x},${x.y})`}>
                    <circle r={r} />
                    <text dy=".35em" style={{ fontSize: r * 1.05 }}>
                      {n}
                    </text>
                  </g>
                );
              })}
          </svg>
        ) : (
          <div style={{ padding: "var(--s6)" }}>
            <Small>{failed ? W.map.loadError : W.map.loading}</Small>
          </div>
        )}
        {world ? (
          <div className={s.zoom}>
            <button type="button" className={k.btn} aria-label={W.map.zoomIn} onClick={() => zoom(0.7)}>
              +
            </button>
            <button type="button" className={k.btn} aria-label={W.map.zoomOut} onClick={() => zoom(1.4)}>
              −
            </button>
          </div>
        ) : null}
      </div>
      <div className={s.legend}>
        {keys.map(([key, label]) => (
          <span key={key}>
            <span className={s.sw} style={{ background: SWATCH[key] }} />
            {label}
          </span>
        ))}
        <span>
          <span className={`${s.sw} ${s.swNone}`} />
          {W.map.legendNone}
        </span>
      </div>
      <Small>{W.map.hint}</Small>
      <DataTable
        title={sel ? `${W.map.tableTitle}: ${name(sel)}` : W.map.tableTitle}
        caption={W.map.tableTitle}
        action={
          sel ? (
            <button type="button" className={k.textBtn} onClick={() => setSel(null)}>
              {W.map.showAll}
            </button>
          ) : undefined
        }
        rows={ranked.filter(([c]) => !sel || c === sel).flatMap(([c, list]) => [...list].sort((p, q) => rankFlag(p) - rankFlag(q) || p.name.localeCompare(q.name)).map((a) => ({ c, a })))}
        rowKey={(r) => r.a.id}
        empty={<EmptyState title="No accounts" />}
        foot={<Small>{W.map.tableNote}</Small>}
        columns={[
          { key: "c", header: "Country", frozen: true, cell: (r) => name(r.c) },
          { key: "a", header: W.columns.account, cell: (r) => <TextLink href={`/accounts/${r.a.id}/outreach`}>{r.a.name}</TextLink> },
          { key: "st", header: W.columns.status, cell: (r) => <DotWord value={DOT[r.a.flag]}>{r.a.statusWord}</DotWord> },
          { key: "ls", header: W.columns.leadStatus, cell: (r) => W.stage[r.a.stage] },
          { key: "n", header: W.columns.nextStep, cell: (r) => r.a.nextStep ?? "—" },
        ]}
      />
    </Stack>
  );
}
