/**
 * Accounts › Export CSV (owner, 15 Dec 2026: "a export … with all the fields … any filter the page is on, the export
 * … with filters"). Pure: the CSV text and the export link. No I/O.
 */

export type CsvValue = string | number | boolean | null | undefined;

/** Params that only move around the screen (page, open row, popup, closed groups): never part of an export. */
const SCREEN_ONLY = new Set(["page", "pageSize", "open", "account", "closed"]);

/**
 * `/accounts/export` with the list's own filters, quick view and tab. Repeated params stay repeated; empty ones go.
 */
export function exportHref(searchParams: Record<string, string | string[] | undefined>, base = "/accounts/export"): string {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (SCREEN_ONLY.has(key)) continue;
    for (const v of Array.isArray(value) ? value : [value]) if (v !== undefined && v !== "") q.append(key, v);
  }
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

/**
 * One cell, RFC 4180: quoted when it holds a comma, quote or line break. A text cell a spreadsheet would run as a
 * formula (starts with =, +, -, @, tab or carriage return; OWASP CSV injection) gets a leading apostrophe; numbers
 * stay numbers.
 */
export function csvCell(v: CsvValue): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** The whole file: a UTF-8 byte order mark (so Excel reads non-Latin names), the header, one line per row, CRLF. */
export function toCsv(head: readonly string[], rows: readonly CsvValue[][]): string {
  return "﻿" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
