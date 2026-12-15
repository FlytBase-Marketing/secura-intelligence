import { z } from "zod";

/**
 * AI text fields (V7-10, S-local-43, field contract in
 * `.claude/skills/secura-intelligence-ui/references/field-contract.md`).
 * Pure and client-safe.
 *
 * The model sees accepted facts as short refs ("F1", "F2", …; gaps "G1",
 * playbooks "P1") and returns every field as sentences, each with the refs it
 * rests on. The citation validator (the Account Brief's `validateBrief`
 * pattern) keeps a sentence only when it cites at least one ref that was in
 * the input; unknown refs are removed from the sentence's citations. "Why
 * now" also needs a cited fact whose known date is less than 12 months old.
 * Word and sentence limits drop the sentences past the limit (never cut a
 * sentence in half). What is kept is a cache, never a fact.
 */

export const AI_TEXT_STEPS = ["account_brief", "signal_summary", "contact_summary", "country_summary", "event_why_go", "event_synopsis"] as const;
export type AiTextStep = (typeof AI_TEXT_STEPS)[number];

/** One citable input item. `id` is the stored id (claim, country_fact, presence…); `ref` the short label the model sees. */
export type TextFact = {
  ref: string;
  id: string;
  /** One plain line: what the fact says (and its best quote). */
  text: string;
  /** ISO day the fact is known for (stated, else seen), or null. */
  knownDate: string | null;
  /** fact (claim / country_fact / presence) · gap (code-detected) · playbook (messaging matrix). */
  kind: "fact" | "gap" | "playbook";
};

export const citedSentenceSchema = z.object({
  text: z.string(),
  cites: z.array(z.string()),
});
export type CitedSentence = z.infer<typeof citedSentenceSchema>;

export const CITED_SENTENCES_JSON: Record<string, unknown> = {
  type: "array",
  items: {
    type: "object",
    additionalProperties: false,
    required: ["text", "cites"],
    properties: { text: { type: "string" }, cites: { type: "array", items: { type: "string" } } },
  },
};

/** A strict JSON Schema object whose every property is a list of cited sentences. */
export function citedFieldsJsonSchema(fields: readonly string[]): Record<string, unknown> {
  return {
    type: "object",
    additionalProperties: false,
    required: [...fields],
    properties: Object.fromEntries(fields.map((f) => [f, CITED_SENTENCES_JSON])),
  };
}

/** The Zod twin of `citedFieldsJsonSchema`. */
export function citedFieldsSchema<F extends string>(fields: readonly F[]) {
  return z.object(Object.fromEntries(fields.map((f) => [f, z.array(citedSentenceSchema)])) as Record<F, z.ZodArray<typeof citedSentenceSchema>>);
}

export type DropReason = "empty" | "uncited" | "unknown_citation" | "not_recent" | "wrong_kind" | "over_limit";

export const DROP_REASON_WORDS: Record<DropReason, string> = {
  empty: "Empty sentence",
  uncited: "No citation",
  unknown_citation: "Cites a fact that was not given",
  not_recent: "No cited fact under 12 months old",
  wrong_kind: "Cites the wrong kind of input",
  over_limit: "Over the length limit",
};

export type DroppedSentence = { field: string; text: string; reason: DropReason };

export type FieldRules = {
  /** Most words across the kept sentences. */
  maxWords?: number;
  /** Most sentences kept. */
  maxSentences?: number;
  /** A cited FACT must be known within this many months (the "Why now" rule). */
  recentMonths?: number;
  /** Which input kinds count as a citation (default: facts only). */
  citeKinds?: ReadonlyArray<TextFact["kind"]>;
};

export type ValidatedField = {
  /** The kept sentences joined, or null when nothing survived. */
  text: string | null;
  sentences: string[];
  /** Stored ids of every cited input (all kinds), in first-cited order. */
  cited: string[];
  dropped: DroppedSentence[];
};

/** Refs and stray ids are never shown: "[F1]", "(F2, F3)", "F4" and uuids are removed from the words. */
export function cleanSentence(text: string): string {
  return text
    .replace(/[([]\s*(?:[FGP]\d{1,3}\s*[,;]?\s*)+[)\]]/g, "")
    .replace(/\b[FGP]\d{1,3}\b/g, "")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Splits on sentence ends followed by a capital or a quote ("No. 3" and "1.200" stay whole). */
export function splitSentences(text: string): string[] {
  const parts = text.split(/(?<=[a-z0-9)"”’'][.!?]["”’]?)\s+(?=["“‘A-ZÀ-ÖØ-Þ])/u).map((p) => p.trim()).filter(Boolean);
  return parts.length ? parts : [text];
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Months between an ISO day and now (fractional; future dates count as 0). */
export function monthsSince(isoDay: string, now: Date): number {
  const t = Date.parse(isoDay.slice(0, 10));
  if (Number.isNaN(t)) return Number.POSITIVE_INFINITY;
  return Math.max(0, (now.getTime() - t) / (1000 * 60 * 60 * 24 * 30.4375));
}

/** The citation validator for one field. Pure. */
export function validateField(field: string, sentences: CitedSentence[], inputs: TextFact[], rules: FieldRules = {}, now: Date = new Date()): ValidatedField {
  const byRef = new Map(inputs.map((f) => [f.ref.toUpperCase(), f]));
  const kinds = new Set(rules.citeKinds ?? ["fact"]);
  const kept: string[] = [];
  const cited: string[] = [];
  const dropped: DroppedSentence[] = [];
  let words = 0;
  // An item holding several sentences is split: each sentence carries the item's citations, and the limits
  // then drop trailing sentences instead of the whole item.
  const items = sentences.flatMap((s) => splitSentences(s.text).map((text) => ({ text, cites: s.cites })));
  for (const s of items) {
    const text = cleanSentence(s.text);
    if (!text) {
      dropped.push({ field, text: s.text, reason: "empty" });
      continue;
    }
    if (s.cites.length === 0) {
      dropped.push({ field, text, reason: "uncited" });
      continue;
    }
    const known = [...new Set(s.cites.map((c) => c.trim().replace(/^\[|\]$/g, "").toUpperCase()))].map((r) => byRef.get(r)).filter((f): f is TextFact => !!f);
    if (known.length === 0) {
      dropped.push({ field, text, reason: "unknown_citation" });
      continue;
    }
    const allowed = known.filter((f) => kinds.has(f.kind));
    // A playbook citation rides along with a fact; on its own it is the wrong kind.
    const counting = allowed.filter((f) => f.kind !== "playbook" || kinds.size === 1);
    if (counting.length === 0) {
      dropped.push({ field, text, reason: "wrong_kind" });
      continue;
    }
    if (rules.recentMonths !== undefined) {
      const recent = counting.some((f) => f.kind === "fact" && f.knownDate !== null && monthsSince(f.knownDate, now) < (rules.recentMonths ?? 12));
      if (!recent) {
        dropped.push({ field, text, reason: "not_recent" });
        continue;
      }
    }
    const n = wordCount(text);
    if ((rules.maxSentences !== undefined && kept.length >= rules.maxSentences) || (rules.maxWords !== undefined && words + n > rules.maxWords)) {
      dropped.push({ field, text, reason: "over_limit" });
      continue;
    }
    kept.push(text);
    words += n;
    for (const f of allowed) if (!cited.includes(f.id)) cited.push(f.id);
  }
  return { text: kept.length ? kept.join(" ") : null, sentences: kept, cited, dropped };
}

/** Field rules per step (field contract: Summary ≤ 30 words, Why now ≤ 2 sentences with a fact < 12 months, Open questions ≤ 3). */
export const TEXT_FIELD_RULES = {
  account_brief: {
    summary: { maxWords: 30, maxSentences: 2 },
    why_now: { maxSentences: 2, maxWords: 60, recentMonths: 12 },
    what_to_say: { maxSentences: 2, maxWords: 60, citeKinds: ["fact", "playbook"] },
    open_questions: { maxSentences: 3, maxWords: 75, citeKinds: ["gap"] },
  },
  signal_summary: { text: { maxSentences: 2, maxWords: 50, recentMonths: 12 } },
  contact_summary: { text: { maxSentences: 2, maxWords: 50 } },
  country_summary: {
    summary: { maxSentences: 3, maxWords: 70 },
    procurement: { maxSentences: 2, maxWords: 50 },
  },
  event_why_go: { text: { maxSentences: 2, maxWords: 50 } },
  // S-local-91: the event page Synopsis (what the event is, editions known, partners and accounts attending, drone talks).
  event_synopsis: { text: { maxSentences: 3, maxWords: 75 } },
} as const satisfies Record<AiTextStep, Record<string, FieldRules>>;

export type TextFieldsOf<S extends AiTextStep> = keyof (typeof TEXT_FIELD_RULES)[S] & string;

export function textFieldNames<S extends AiTextStep>(step: S): TextFieldsOf<S>[] {
  return Object.keys(TEXT_FIELD_RULES[step]) as TextFieldsOf<S>[];
}

export type ValidatedText = {
  fields: Record<string, ValidatedField>;
  /** Stored ids of every cited input across fields (facts, gaps and playbooks; callers keep only what they store). */
  cited: string[];
  dropped: DroppedSentence[];
  kept: number;
};

/** Validates every field of one step's model output. */
export function validateText(step: AiTextStep, output: Record<string, CitedSentence[]>, inputs: TextFact[], now: Date = new Date()): ValidatedText {
  const rules = TEXT_FIELD_RULES[step] as Record<string, FieldRules>;
  const fields: Record<string, ValidatedField> = {};
  const cited: string[] = [];
  const dropped: DroppedSentence[] = [];
  let kept = 0;
  for (const [name, r] of Object.entries(rules)) {
    const v = validateField(name, output[name] ?? [], inputs, r, now);
    fields[name] = v;
    kept += v.sentences.length;
    dropped.push(...v.dropped);
    for (const id of v.cited) if (!cited.includes(id)) cited.push(id);
  }
  return { fields, cited, dropped, kept };
}

/** The input list as the model sees it: one line per ref. */
export function inputLines(inputs: TextFact[]): string {
  return inputs.map((f) => `[${f.ref}]${f.knownDate ? ` (${f.knownDate.slice(0, 10)})` : ""} ${f.text}`).join("\n");
}

/** Numbers refs in order: facts F1…, gaps G1…, playbooks P1…. */
export function withRefs(items: Array<Omit<TextFact, "ref">>): TextFact[] {
  const n = { fact: 0, gap: 0, playbook: 0 };
  const letter = { fact: "F", gap: "G", playbook: "P" } as const;
  return items.map((f) => ({ ...f, ref: `${letter[f.kind]}${++n[f.kind]}` }));
}

/**
 * A stable hash of the input (the facts with their ids, words and dates).
 * When it changes, the cached text is rebuilt. Two FNV-1a 32-bit passes
 * (different seeds), hex: pure, no crypto import, same on server and client.
 */
export function inputHash(value: unknown): string {
  const s = stableJson(value);
  const fnv = (seed: number) => {
    let h = seed >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  };
  return `${fnv(0x811c9dc5)}${fnv(0x01000193 ^ 0x5bd1e995)}-${s.length.toString(36)}`;
}

function stableJson(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v) ?? "null";
  if (Array.isArray(v)) return `[${v.map(stableJson).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o)
    .sort()
    .filter((k) => o[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${stableJson(o[k])}`)
    .join(",")}}`;
}

/** What the code knows is missing about an account (field contract › Open questions: maker, model, budget, person, stage). */
export type GapInput = {
  dockVendors: Array<string | null>;
  dockModels: Array<string | null>;
  hasStage: boolean;
  hasMoneyFact: boolean;
  hasDecider: boolean;
  topContactWithoutEmail: string | null;
};

export function accountGaps(g: GapInput): string[] {
  const gaps: string[] = [];
  const named = g.dockVendors.filter((v) => v && v.toLowerCase() !== "unknown");
  if (g.dockVendors.length === 0) gaps.push("No dock fact yet: which dock, if any, does this agency use?");
  else if (named.length === 0) gaps.push("The dock's maker is not named on any page.");
  if (g.dockVendors.length > 0 && g.dockModels.every((m) => !m)) gaps.push("The dock model is not named on any page.");
  if (!g.hasStage) gaps.push("No stage fact yet: how far has the agency got with a dock?");
  if (!g.hasMoneyFact) gaps.push("No budget, grant or tender found yet.");
  if (!g.hasDecider) gaps.push("No champion or decision maker named yet.");
  if (g.topContactWithoutEmail) gaps.push(`No work email found for ${g.topContactWithoutEmail}.`);
  return gaps;
}
