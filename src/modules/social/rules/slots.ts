import { SOCIAL_TIME_ZONE } from "./buffer";
import { onCalendar } from "./calendar";
import { stageOf, type StageInput } from "./stage";

// Posting slots (owner decision 35, S-local-128): a day + a content pillar, never an idea and never a time.
// Open is derived, never stored: a pillar's slots on a day minus its posts that day with the creative made.

export type Slot = { id: string; date: string; pillarId: string };
export type SlotPost = StageInput & { id: string; pillarId: string; title: string; postDate: string | null };
export type SlotPillar = { id: string; sortOrder: number };

export const PLAN_MAX_WEEKS = 4;
export const PLAN_MAX_PER_DAY = 3;
/** Matches the limit in create_social_slots. */
export const SLOTS_PER_SAVE = 60;
export const TODO_DAYS = 7;

/** Today's date where the team works (YYYY-MM-DD). */
export function todayIn(now: Date, timeZone: string = SOCIAL_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const v = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${v("year")}-${v("month")}-${v("day")}`;
}

export function addDays(iso: string, by: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

export function isWeekday(iso: string): boolean {
  const dow = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return dow !== 0 && dow !== 6;
}

const keyOf = (date: string, pillarId: string) => `${date}|${pillarId}`;
const bySlot = (a: Slot, b: Slot) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.id < b.id ? -1 : 1);

/** The slots left once each post in `fills` has taken one of its own pillar on its day. */
function without<S extends Slot>(slots: readonly S[], fills: readonly SlotPost[]): S[] {
  const taken = new Map<string, number>();
  for (const p of fills) {
    if (!p.postDate) continue;
    const key = keyOf(p.postDate, p.pillarId);
    taken.set(key, (taken.get(key) ?? 0) + 1);
  }
  return [...slots].sort(bySlot).filter((s) => {
    const key = keyOf(s.date, s.pillarId);
    const n = taken.get(key) ?? 0;
    if (n > 0) taken.set(key, n - 1);
    return n === 0;
  });
}

/** Soonest first. */
export function openSlots<S extends Slot>(slots: readonly S[], posts: readonly SlotPost[]): S[] {
  return without(slots, posts.filter(onCalendar));
}

/** The earliest open slot for a pillar from today on, leaving alone the ones another idea is already dated for. */
export function nextOpenSlot<S extends Slot>(pillarId: string, today: string, slots: readonly S[], posts: readonly SlotPost[], forPostId?: string): S | null {
  const others = posts.filter((p) => p.postDate && p.id !== forPostId);
  return without(slots, others).find((s) => s.pillarId === pillarId && s.date >= today) ?? null;
}

/** The last day with a slot, from today on. */
export function plannedUntil(slots: readonly Slot[], today: string): string | null {
  return slots.reduce<string | null>((max, s) => (s.date >= today && (max === null || s.date > max) ? s.date : max), null);
}

/** Where Plan slots starts: the first weekday after the last planned slot, else from today. */
export function planStart(slots: readonly Slot[], today: string): string {
  const last = plannedUntil(slots, today);
  let d = last ? addDays(last, 1) : today;
  while (!isWeekday(d)) d = addDays(d, 1);
  return d;
}

/** The weekdays of the planning window. */
export function planDays(start: string, weeks: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i);
    if (isWeekday(d)) out.push(d);
  }
  return out;
}

/** Christmas Day and New Year's Day start unticked in Plan slots. */
export function isSkippedByDefault(iso: string): boolean {
  return iso.endsWith("-12-25") || iso.endsWith("-01-01");
}

/**
 * Proposes slots for the given days up to `perDay`, counting what is already there. Pillars take turns (the one
 * planned longest ago first), never twice in a day; a pillar with no idea left to make waits until the others run out.
 */
export function planSlots(input: {
  days: readonly string[];
  perDay: number;
  today: string;
  pillars: readonly SlotPillar[];
  slots: readonly Slot[];
  posts: readonly SlotPost[];
}): Array<{ date: string; pillarId: string }> {
  const { days, perDay, today, pillars, slots, posts } = input;
  const open = openSlots(slots, posts);
  const shown = posts.filter(onCalendar);
  const left = new Map(pillars.map((p) => [p.id, 0]));
  const last = new Map<string, string>();
  const used = (pillarId: string, at: string) => {
    if ((last.get(pillarId) ?? "") < at) last.set(pillarId, at);
  };
  for (const p of posts) if (stageOf(p) === "idea" && left.has(p.pillarId)) left.set(p.pillarId, (left.get(p.pillarId) ?? 0) + 1);
  for (const s of open) if (s.date >= today && left.has(s.pillarId)) left.set(s.pillarId, (left.get(s.pillarId) ?? 0) - 1);
  for (const s of slots) used(s.pillarId, s.date);
  for (const p of shown) used(p.pillarId, p.postDate as string); // onCalendar: the date is set

  const out: Array<{ date: string; pillarId: string }> = [];
  for (const date of [...days].sort()) {
    const here = [...open.filter((s) => s.date === date).map((s) => s.pillarId), ...shown.filter((p) => p.postDate === date).map((p) => p.pillarId)];
    const onDay = new Set(here);
    for (let n = here.length; n < perDay; n++) {
      const free = pillars.filter((p) => !onDay.has(p.id));
      const withIdeas = free.filter((p) => (left.get(p.id) ?? 0) > 0);
      const pick = [...(withIdeas.length ? withIdeas : free)].sort((a, b) => {
        const la = last.get(a.id) ?? "";
        const lb = last.get(b.id) ?? "";
        return la !== lb ? (la < lb ? -1 : 1) : a.sortOrder - b.sortOrder;
      })[0];
      if (!pick) break;
      onDay.add(pick.id);
      left.set(pick.id, (left.get(pick.id) ?? 0) - 1);
      last.set(pick.id, `${date}#${n}`);
      out.push({ date, pillarId: pick.id });
    }
  }
  return out;
}

export type TodoItem = { key: string; date: string; pillarId: string; /** The idea already dated for this day, if any. */ post: { id: string; title: string } | null };
export type TodoGroup = { when: "overdue" | "today" | "tomorrow" | "later"; date: string | null; items: TodoItem[] };

/** Creatives still to make: ideas dated before today, then each of the next 7 days' dated ideas and open slots. */
export function todoItems(slots: readonly Slot[], posts: readonly SlotPost[], today: string): TodoGroup[] {
  const end = addDays(today, TODO_DAYS);
  const ideas = posts.filter((p) => p.postDate && p.postDate < end && stageOf(p) === "idea");
  const rest = without(slots, posts.filter((p) => p.postDate)).filter((s) => s.date >= today && s.date < end);
  const items: TodoItem[] = [
    ...ideas.map((p) => ({ key: p.id, date: p.postDate as string, pillarId: p.pillarId, post: { id: p.id, title: p.title } })),
    ...rest.map((s) => ({ key: s.id, date: s.date, pillarId: s.pillarId, post: null })),
  ];
  const groups = new Map<string, TodoGroup>();
  for (const i of items.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
    const late = i.date < today;
    const key = late ? "overdue" : i.date;
    const when = late ? "overdue" : i.date === today ? "today" : i.date === addDays(today, 1) ? "tomorrow" : "later";
    const g = groups.get(key) ?? { when, date: late ? null : i.date, items: [] };
    g.items.push(i);
    groups.set(key, g);
  }
  return [...groups.values()];
}

/** Why a post can't move to another day, or null. */
export function moveBlocker(p: StageInput & { bufferStatus: string | null }): "posted" | "in_buffer" | null {
  if (stageOf(p) === "posted" || p.bufferStatus === "sent") return "posted";
  return p.bufferStatus === "scheduled" ? "in_buffer" : null;
}
