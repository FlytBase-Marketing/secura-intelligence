"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/shared/kit";
import { LEVEL_WORDS, MONTHS, buildGeography, cardLook, fitPills, levelTag, type GeoEvent, type GeoLevel } from "../rules/geography";
import { setDecisionAction, setPriorityAction } from "../server/actions";
import s from "./event-views.module.css";
import { ScrollMemory } from "./trail";

const LEVELS: GeoLevel[] = ["L1", "L2", "L3", "Skip"];
const anchor = (r: string) => `geo-${r.toLowerCase().replace(/[^a-z]+/g, "-")}`;
/** Height of the sticky month header: a region jump puts the region right under it. */
const MONTH_HEAD = 34;

type Pending = Record<string, { priority?: boolean; level?: GeoLevel }>;

/**
 * Year by geography (owner's design, LOGIC.md, 17 Dec 2026): events by region, country and month in their own
 * viewport, with the month header and region headers pinned. Click a card to set Priority and the level; click dock
 * users to see only their events. Priority and level are saved apart, as everywhere in Event research.
 */
export function YearByGeography({
  events,
  localPartners,
  scrollId,
  initialPriorityOnly,
  initialPicked,
}: {
  events: GeoEvent[];
  localPartners: Record<string, string[]>;
  scrollId: string;
  /** From the address (?pri=1, ?dk=a|b), so the way back from an event keeps the filters. */
  initialPriorityOnly: boolean;
  initialPicked: string[];
}) {
  const [priorityOnly, setPriorityOnlyState] = useState(initialPriorityOnly);
  const [picked, setPickedState] = useState<string[]>(initialPicked);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [region, setRegion] = useState<string | null>(null);
  const [local, setLocal] = useState<Pending>({});
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();

  const live = useMemo(() => events.map((e) => ({ ...e, ...local[e.id], level: local[e.id]?.level ?? e.level, priority: local[e.id]?.priority ?? e.priority })), [events, local]);
  const geo = useMemo(() => buildGeography(live, { priorityOnly, dockUsers: picked, localPartners }), [live, priorityOnly, picked, localPartners]);
  const sel = selected ? live.find((e) => e.id === selected) : undefined;

  // Filters live in the address too, so the breadcrumb back to this view (and its scroll memory) keeps them.
  const remember = (pri: boolean, dk: string[]) => {
    const u = new URLSearchParams({ tab: "geo" });
    if (pri) u.set("pri", "1");
    if (dk.length) u.set("dk", dk.join("|"));
    router.replace(`/event-research?${u.toString()}`, { scroll: false });
  };
  const setPriorityOnly = (v: boolean) => {
    setPriorityOnlyState(v);
    remember(v, picked);
  };
  const setPicked = (next: string[]) => {
    setPickedState(next);
    remember(priorityOnly, next);
  };
  const toggle = (key: string) => setOpen((o) => ({ ...o, [key]: !o[key] }));
  const pick = (n: string) => setPicked(picked.includes(n) ? picked.filter((x) => x !== n) : [...picked, n]);
  const save = (id: string, next: { priority?: boolean; level?: GeoLevel }, run: () => Promise<{ ok: true } | { ok: false; error: string }>) => {
    setLocal((l) => ({ ...l, [id]: { ...l[id], ...next } }));
    start(async () => {
      const r = await run();
      if (!r.ok) {
        toast(r.error, "error");
        setLocal((l) => Object.fromEntries(Object.entries(l).filter(([k]) => k !== id)));
      }
      router.refresh();
    });
  };
  const jump = (r: string, target: HTMLElement) => {
    setRegion(r);
    const el = document.getElementById(anchor(r));
    const vp = target.closest(`.${s.geoFrame}`)?.querySelector<HTMLElement>(`.${s.geoVp}`);
    if (el && vp) vp.scrollTo({ top: Math.max(0, el.offsetTop - MONTH_HEAD), behavior: "smooth" });
  };

  return (
    <section className={s.geo}>
      <div className={s.geoTop}>
        <p className={s.geoIntro}>Only countries with events. Click an event to open it; use its pen to set Priority and the level. Click dock users to see only the events they go to; pick as many as you like.</p>
        <div className={s.geoFilters}>
          {picked.length ? (
            <button type="button" className={s.geoClear} onClick={() => setPicked([])}>
              {`Showing events of ${picked.length} dock ${picked.length === 1 ? "user" : "users"}: ${picked.slice(0, 3).join(", ")}${picked.length > 3 ? ` +${picked.length - 3}` : ""}`} <span aria-hidden="true">×</span>
              <span className={s.visuallyHidden}>, clear</span>
            </button>
          ) : null}
          <button type="button" className={s.geoToggle} aria-pressed={priorityOnly} onClick={() => setPriorityOnly(!priorityOnly)}>
            Priority only
          </button>
        </div>
      </div>
      <div className={s.geoLegend}>
        <span>
          <span className={s.geoSample} data-look="priority">Event</span> Priority
        </span>
        <span>
          <span className={s.geoSample} data-look="partner">Event</span> Not priority, but we go (L1–L3)
        </span>
        <span>
          <span className={s.geoSample} data-look="skip">Event</span> Not priority: skip
        </span>
        <span>
          <span className={s.geoTag}>L1</span> {LEVEL_WORDS.L1} · <span className={s.geoTag}>L2</span> {LEVEL_WORDS.L2} · <span className={s.geoTag}>L3</span> {LEVEL_WORDS.L3}
        </span>
        <span>
          <span className={s.geoDock}>● 5 DJI dock</span> DJI dock users at the event
        </span>
        <span>
          <span className={s.geoPartner}>Genetec</span> Secura partner at the 2027 edition
        </span>
      </div>
      {geo.length === 0 ? <div className={s.geoNone}>No events match. Clear the dock users or turn off Priority only.</div> : null}
      <div className={s.geoFrame}>
        <nav aria-label="Jump to region" className={s.geoRegions}>
          <span className={s.geoRegionsLabel}>Region</span>
          {geo.map((g) => (
            <button key={g.region} type="button" aria-pressed={region === g.region} onClick={(ev) => jump(g.region, ev.currentTarget)}>
              {g.region}
              <span>{g.events}</span>
            </button>
          ))}
        </nav>
        {sel ? (
          <div className={s.geoEditor} aria-live="polite">
            <span className={s.geoEditorName}>
              <b>{sel.name}</b>
              <span>
                {[sel.dates ?? "Date not set", [sel.city, sel.country].filter(Boolean).join(", "), sel.dockUsers.length ? `${sel.dockUsers.length} DJI dock ${sel.dockUsers.length === 1 ? "user" : "users"}` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            <span role="group" aria-label={`Priority for ${sel.name}`} className={s.geoSeg}>
              {([true, false] as const).map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  aria-pressed={sel.priority === v}
                  disabled={pending}
                  onClick={() => sel.priority !== v && save(sel.id, { priority: v }, () => setPriorityAction({ id: sel.id, priority: v }))}
                >
                  {v ? "Priority" : "Not priority"}
                </button>
              ))}
            </span>
            <span className={s.geoEditorLabel}>Level</span>
            <span role="group" aria-label={`Level for ${sel.name}`} className={s.geoLevels}>
              {LEVELS.map((l) => (
                <button
                  key={l}
                  type="button"
                  title={LEVEL_WORDS[l]}
                  aria-pressed={sel.level === l}
                  disabled={pending}
                  onClick={() => sel.level !== l && save(sel.id, { level: l }, () => setDecisionAction({ id: sel.id, decision: l }))}
                >
                  {l}
                </button>
              ))}
            </span>
            <span className={s.geoEditorDesc}>{sel.level ? `${sel.level}: ${LEVEL_WORDS[sel.level]}` : sel.priority ? "Priority. Choose L1, L2 or L3 when decided." : "Not priority, so it shows as a skip."}</span>
            <Link href={`/event-research/event/${sel.id}`} className={s.geoEditorLink}>
              Open the event
            </Link>
            <button type="button" className={s.geoClose} aria-label="Close" onClick={() => setSelected(null)}>
              ×
            </button>
          </div>
        ) : null}
        <ScrollMemory id={scrollId} className={s.geoVp}>
          <div className={`${s.geoRow} ${s.geoHead}`}>
            <span>Country</span>
            {MONTHS.map((m) => (
              <span key={m}>{m}</span>
            ))}
            <span>No date</span>
          </div>
          {geo.map((g) => (
            <div key={g.region}>
              <div id={anchor(g.region)} className={s.geoAnchor} />
              <div className={s.geoRegion}>
                <span>{g.region}</span>
                <span>
                  {g.countries.length} {g.countries.length === 1 ? "country" : "countries"}
                </span>
              </div>
              {g.countries.map((c) => {
                const key = `d:${c.country}`;
                const users = [...c.dockUsers].sort((a, b) => Number(picked.includes(b)) - Number(picked.includes(a)) || a.localeCompare(b));
                const fit = fitPills(users, 222, 12, 8);
                const shown = open[key] ? users : users.slice(0, fit.shown);
                return (
                  <div key={c.country} className={s.geoRow}>
                    <div className={s.geoCountry}>
                      <span className={s.geoCountryName}>
                        <b>{c.country}</b>
                        {c.dockUsers.length ? <span className={s.geoBadge}>{c.dockUsers.length} dock</span> : null}
                      </span>
                      {users.length ? (
                        <span className={s.geoPills}>
                          {shown.map((n) => (
                            <button key={n} type="button" className={s.geoUser} aria-pressed={picked.includes(n)} onClick={() => pick(n)}>
                              {n}
                            </button>
                          ))}
                          {fit.more ? (
                            <button type="button" className={s.geoMore} aria-expanded={!!open[key]} onClick={() => toggle(key)}>
                              {open[key] ? "Show less" : `+${fit.more}`}
                            </button>
                          ) : null}
                        </span>
                      ) : null}
                      <span className={s.geoRefer} data-none={c.localPartners.length ? undefined : "yes"}>
                        <span>Refer to</span>
                        {c.localPartners.length ? c.localPartners.join(", ") : "No local partner yet"}
                      </span>
                    </div>
                    {c.cells.map((cell, i) => (
                      <div key={i} className={s.geoCell}>
                        {cell.map((e) => (
                          <GeoCard key={e.id} e={e} selected={selected === e.id} open={!!open[`p:${e.id}`]} onToggle={() => toggle(`p:${e.id}`)} onPick={() => setSelected((x) => (x === e.id ? null : e.id))} />
                        ))}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </ScrollMemory>
      </div>
    </section>
  );
}

function GeoCard({ e, selected, open, onToggle, onPick }: { e: GeoEvent; selected: boolean; open: boolean; onToggle: () => void; onPick: () => void }) {
  const tag = levelTag(e.priority, e.level);
  const fit = fitPills(e.partners27, 92, 10.5, 6);
  const partners = open ? e.partners27 : e.partners27.slice(0, fit.shown);
  const status = `${e.priority ? "Priority" : "Not priority"} · ${e.level ? `${e.level} ${LEVEL_WORDS[e.level]}` : e.priority ? "not decided" : "skip"}`;
  const tip = [
    `${e.name} · ${e.dates ?? "date not set"} · ${[e.city, e.country].filter(Boolean).join(", ")}`,
    `${status}${e.dockUsers.length ? ` · ${e.dockUsers.length} DJI dock users` : ""}`,
    e.partners27.length ? `Partners at 2027: ${e.partners27.join(", ")}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <div className={s.geoCard} data-look={cardLook(e.priority, e.level)} data-selected={selected ? "yes" : undefined}>
      <span className={s.geoCardTop}>
        <span>{e.month ? (e.dates ?? "Date TBC") : "Date TBC"}</span>
        <span className={s.geoCardTools}>
          {tag ? <span className={s.geoTag}>{tag}</span> : null}
          <button type="button" className={s.geoEdit} aria-pressed={selected} aria-label={`Set Priority and level for ${e.name}`} title="Set Priority and level" onClick={onPick}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 20h4L19 9l-4-4L4 16v4z" />
              <path d="M13.5 6.5l4 4" />
            </svg>
          </button>
        </span>
      </span>
      {/* The card opens the event page; the breadcrumb brings you back here, scrolled where you were. */}
      <Link href={`/event-research/event/${e.id}`} className={s.geoCardLink} title={tip}>
        <span className={s.geoCardName} lang="en">
          {e.name}
        </span>
        {e.dockUsers.length ? <span className={s.geoDock}>● {e.dockUsers.length} DJI dock</span> : null}
      </Link>
      {e.partners27.length ? (
        <span className={s.geoPills}>
          {partners.map((p) => (
            <span key={p} className={s.geoPartner}>
              {p}
            </span>
          ))}
          {fit.more ? (
            <button type="button" className={s.geoMore} data-size="small" aria-expanded={open} onClick={onToggle}>
              {open ? "Show less" : `+${fit.more}`}
            </button>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
