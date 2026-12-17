/**
 * Field types and screen words for the Event research section. The database (events-work-2026-12-17/db) follows
 * Twenty CRM's model, so the type names shown on screen are Twenty's own.
 */
export const FIELD_TYPES = ["TEXT", "RICH_TEXT", "NUMBER", "BOOLEAN", "DATE", "DATE_TIME", "SELECT", "MULTI_SELECT", "LINK", "RELATION", "RATING"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

/** Twenty's names for its field types. */
export const FIELD_TYPE_WORDS: Record<FieldType, string> = {
  TEXT: "Text",
  RICH_TEXT: "Rich text",
  NUMBER: "Number",
  BOOLEAN: "True/False",
  DATE: "Date",
  DATE_TIME: "Date and time",
  SELECT: "Select",
  MULTI_SELECT: "Multi-select",
  LINK: "Link",
  RELATION: "Relation",
  RATING: "Rating",
};

export type FieldOption = { value: string; label?: string | null; color?: string | null };
export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  description: string | null;
  options: FieldOption[];
  relation_object: string | null;
  is_system: boolean;
};

/** How a change was made, as stored in the database, in plain words. */
export const SOURCE_WORDS: Record<string, string> = {
  MANUAL: "by hand",
  AI_ON_COMMAND: "AI, on request",
  AGENT: "AI agent",
  RADAR: "Radar",
  SYNC: "Sheet sync",
  IMPORT: "Import",
  SYSTEM: "System",
  API: "API",
};
export const sourceWord = (source: string | null | undefined): string => (source ? (SOURCE_WORDS[source] ?? source) : "");

/** Option colours (Twenty's colour names) → the kit's pillar tokens. */
const OPTION_TOKEN: Record<string, string> = {
  green: "green",
  turquoise: "teal",
  blue: "blue",
  sky: "cyan",
  purple: "purple",
  pink: "pink",
  red: "red",
  orange: "orange",
  yellow: "amber",
  gray: "slate",
};
export const OPTION_COLORS = Object.keys(OPTION_TOKEN);
export function optionToken(color: string | null | undefined): string {
  return OPTION_TOKEN[color ?? ""] ?? "slate";
}

/** A value as plain text (table cells, activity lines). Empty → "". */
export function displayValue(type: FieldType | null, value: unknown, relationLabel?: string | null): string {
  if (value === null || value === undefined || value === "") return "";
  if (type === "RELATION") return relationLabel ?? "";
  if (type === "BOOLEAN" || typeof value === "boolean") return value === true || value === "true" ? "Yes" : "No";
  if (Array.isArray(value)) return value.map(String).join(", ");
  if (type === "NUMBER" || type === "RATING" || typeof value === "number") {
    const n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString("en-GB") : String(value);
  }
  if (type === "DATE" && typeof value === "string") return formatDate(value);
  if (type === "DATE_TIME" && typeof value === "string") return formatDateTime(value);
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? m[2]} ${m[1]}`;
}
/** "17 Dec 2026, 05:42 UTC": the database stores UTC, and the screen says so. */
export function formatDateTime(iso: string): string {
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(iso);
  if (!m || !m[1]) return iso;
  return `${formatDate(m[1])}, ${m[2]} UTC`;
}

export type ParsedInput = { ok: true; value: string | number | boolean | string[] | null } | { ok: false; error: string };

/** What a person typed in a cell → the value to store. An empty box clears the field. */
export function parseInput(type: FieldType, raw: string): ParsedInput {
  const text = raw.trim();
  if (text === "") return { ok: true, value: null };
  switch (type) {
    case "NUMBER":
    case "RATING": {
      const n = Number(text.replace(/,/g, ""));
      if (!Number.isFinite(n)) return { ok: false, error: "Type a number." };
      if (type === "RATING" && (!Number.isInteger(n) || n < 0 || n > 5)) return { ok: false, error: "A rating is a whole number from 0 to 5." };
      return { ok: true, value: n };
    }
    case "BOOLEAN":
      return { ok: true, value: text === "true" };
    case "DATE":
      return /^\d{4}-\d{2}-\d{2}$/.test(text) ? { ok: true, value: text } : { ok: false, error: "Pick a date." };
    case "MULTI_SELECT":
      return { ok: true, value: text.split(",").map((x) => x.trim()).filter(Boolean) };
    case "LINK":
      return /^https?:\/\/\S+$/i.test(text) ? { ok: true, value: text } : { ok: false, error: "A link starts with http:// or https://." };
    default:
      return { ok: true, value: text };
  }
}

/** A field label → its column name ("Booth price (EUR)" → "booth_price_eur"). Null when nothing usable is left. */
export function fieldNameFromLabel(label: string): string | null {
  const base = label
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40)
    .replace(/_+$/g, "");
  if (!base) return null;
  return /^[a-z]/.test(base) ? base : `f_${base}`.slice(0, 41);
}
