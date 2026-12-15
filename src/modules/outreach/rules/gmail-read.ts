/**
 * Reading Gmail messages and deciding automatic thread pickup (decision 32). Ported from the outreach tracker's
 * read.ts. Pure: no network. Email bodies are read live for a person and never stored (only a 280-character snippet).
 */
export type Person = { name: string; email: string };
export const FREE_MAIL = /^(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|msn|icloud|me|aol|proton|protonmail|gmx|mail|yandex|zoho)\./;
const NOISE = /^(no-?reply|mailer-daemon|postmaster|notifications?|bounce|calendar-notification)@/;

/** 'Name <a@b>, "Last, First" <c@d>, e@f' → [{name, email}] (lower-cased emails). */
export function parseAddrs(v: string): Person[] {
  return String(v || "")
    .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const m = x.match(/^(.*?)\s*<([^>]+)>$/);
      return { name: (m ? (m[1] ?? "") : "").replace(/^"|"$/g, "").trim(), email: (m ? (m[2] ?? "") : x).replace(/^<|>$/g, "").trim().toLowerCase() };
    })
    .filter((p) => p.email.includes("@"));
}
export const domainOf = (e: string) => (e.split("@")[1] || "").toLowerCase();
/** Our side of a thread: the mailbox itself or anyone at its domain (colleagues writing to accounts are our outreach). */
export const isOurs = (email: string, me: string) => !!me && (email === me || domainOf(email) === domainOf(me));
export const isBounce = (email: string) => /mailer-daemon|postmaster/.test(email);

type Part = { mimeType?: string; filename?: string; body?: { data?: string }; headers?: Array<{ name: string; value: string }>; parts?: Part[] };

function decodePart(p: Part): string {
  const data = p.body?.data;
  if (!data) return "";
  const bytes = Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64");
  const cs = (p.headers ?? []).find((h) => h.name.toLowerCase() === "content-type")?.value?.match(/charset="?([\w-]+)/i)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(cs.toLowerCase()).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}
const ENT: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };
export function htmlToText(h: string): string {
  return h
    .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6]|blockquote)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, t: string) => {
      const tx = t.replace(/<[^>]+>/g, "").trim();
      return tx && !href.includes(tx) && !href.startsWith("mailto:") ? `${tx} (${href})` : tx || href;
    })
    .replace(/<[^>]+>/g, "")
    .replace(/&(#?\w+);/g, (m, e: string) => ENT[e] ?? (e[0] === "#" ? String.fromCharCode(Number(e.slice(1).replace(/^x/, "0x"))) : m))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Best readable body of a Gmail `format=full` message + attachment names. Prefers text/plain, falls back to HTML. */
export function messageBody(payload: Part | undefined): { text: string; attachments: string[] } {
  let plain = "";
  let html = "";
  const attachments: string[] = [];
  const walk = (p: Part | undefined) => {
    if (!p) return;
    if (p.filename) {
      attachments.push(p.filename);
      return;
    }
    if (p.mimeType === "text/plain" && !plain) plain = decodePart(p);
    else if (p.mimeType === "text/html" && !html) html = decodePart(p);
    for (const c of p.parts ?? []) walk(c);
  };
  walk(payload);
  const text = (plain.trim() ? plain : htmlToText(html)).replace(/\r\n/g, "\n").trim();
  return { text: text.length > 60000 ? text.slice(0, 60000) + "\n\n[…message shortened, open it in Gmail to read the rest]" : text, attachments };
}

export type PickupIndex = { byEmail: Map<string, string>; byDomain: Map<string, string> };

/** Index for pickup: exact contact emails, and organisation domains that belong to exactly one account. */
export function pickupIndex(contacts: Array<{ accountId: string; email: string | null }>, me: string): PickupIndex {
  const byEmail = new Map<string, string>();
  const domains = new Map<string, Set<string>>();
  for (const c of contacts) {
    const e = (c.email ?? "").trim().toLowerCase();
    if (!e.includes("@") || isOurs(e, me)) continue;
    byEmail.set(e, c.accountId);
    const d = domainOf(e);
    if (FREE_MAIL.test(d)) continue;
    if (!domains.has(d)) domains.set(d, new Set());
    domains.get(d)?.add(c.accountId);
  }
  const byDomain = new Map([...domains].filter(([, s]) => s.size === 1).map(([d, s]) => [d, [...s][0] as string]));
  return { byEmail, byDomain };
}

/** Which account a thread belongs to, from its outside participants. null = no match; "ambiguous" = more than one. */
export function matchThread(people: Person[], idx: PickupIndex, me: string): string | "ambiguous" | null {
  const ext = people.filter((p) => !isOurs(p.email, me) && !NOISE.test(p.email));
  const exact = new Set(ext.map((p) => idx.byEmail.get(p.email)).filter((x): x is string => !!x));
  const pool = exact.size ? exact : new Set(ext.map((p) => idx.byDomain.get(domainOf(p.email))).filter((x): x is string => !!x));
  return pool.size === 1 ? ([...pool][0] as string) : pool.size > 1 ? "ambiguous" : null;
}

/** Gmail search queries (chunked) for threads with these emails / domains after `afterSec`. */
export function pickupQueries(idx: PickupIndex, afterSec: number, chunk = 12): string[] {
  const terms = [...[...idx.byEmail.keys()].map((e) => `from:${e} to:${e} cc:${e}`), ...[...idx.byDomain.keys()].map((d) => `from:@${d} to:@${d} cc:@${d}`)];
  const qs: string[] = [];
  for (let i = 0; i < terms.length; i += chunk) qs.push(`{${terms.slice(i, i + chunk).join(" ")}} after:${afterSec} -in:chats -in:spam -in:trash`);
  return qs;
}

/** A Gmail thread id from a pasted Gmail address (…#inbox/FMfcg…, …#all/18c…) or the id itself; null if neither. */
export function threadIdFrom(input: string): string | null {
  const s = input.trim();
  if (/^[0-9a-f]{12,20}$/i.test(s)) return s.toLowerCase();
  const m = s.match(/#(?:inbox|all|sent|label\/[^/]+|search\/[^/]+)\/([0-9a-f]{12,20})(?:[/?]|$)/i);
  return m?.[1] ? m[1].toLowerCase() : null;
}
