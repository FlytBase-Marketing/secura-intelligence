/**
 * The RFC 2822 message for Gmail's messages.send (decision 32: a person sends one hand-typed email). Ported from the
 * outreach tracker's mime.ts. Pure: no network.
 */
export type Mail = { to: string[] | string; cc?: string[] | string; bcc?: string[] | string; subject: string; body: string; inReplyTo?: string; references?: string };

const EMAIL = /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/;
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");

/** "a@x.com, b@y.com; Name <c@z.com>" or an array → lower-cased addresses. Throws on anything that is not an address. */
export function parseList(v: string[] | string | undefined, label: string): string[] {
  const parts = (Array.isArray(v) ? v : String(v ?? "").split(/[,;]/)).map((x) => String(x).trim()).filter(Boolean);
  return parts.map((p) => {
    if (/[\r\n]/.test(p)) throw new Error(`${label}: line breaks are not allowed`);
    const a = (p.match(/<([^>]+)>\s*$/)?.[1] ?? p).trim().toLowerCase();
    if (!EMAIL.test(a)) throw new Error(`${label}: "${p}" is not a valid email address`);
    return a;
  });
}

/** Validates, removes duplicates (To wins over Cc, Cc over Bcc) and returns the three lists. */
export function recipients(m: Pick<Mail, "to" | "cc" | "bcc">) {
  const seen = new Set<string>();
  const keep = (xs: string[]) => xs.filter((x) => !seen.has(x) && (seen.add(x), true));
  const to = keep(parseList(m.to, "To"));
  const cc = keep(parseList(m.cc, "Cc"));
  const bcc = keep(parseList(m.bcc, "Bcc"));
  if (!to.length) throw new Error("Add at least one address in To");
  if (to.length + cc.length + bcc.length > 100) throw new Error("Gmail allows at most 100 recipients per email");
  return { to, cc, bcc };
}

const header = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);

/** Bcc goes in the raw message: Gmail delivers to Bcc recipients and strips the header from what everyone receives. */
export function buildRaw(m: Mail): { raw: string; to: string[]; cc: string[]; bcc: string[] } {
  if (/[\r\n]/.test(m.subject || "")) throw new Error("Subject: line breaks are not allowed");
  if (!String(m.subject || "").trim()) throw new Error("Subject is required");
  if (!String(m.body || "").trim()) throw new Error("Message is required");
  for (const h of [m.inReplyTo, m.references]) if (h && /[\r\n]/.test(h)) throw new Error("Invalid thread headers");
  const r = recipients(m);
  const lines = [`To: ${r.to.join(", ")}`];
  if (r.cc.length) lines.push(`Cc: ${r.cc.join(", ")}`);
  if (r.bcc.length) lines.push(`Bcc: ${r.bcc.join(", ")}`);
  lines.push(`Subject: ${header(m.subject.trim())}`);
  if (m.inReplyTo) lines.push(`In-Reply-To: ${m.inReplyTo}`, `References: ${[m.references, m.inReplyTo].filter(Boolean).join(" ")}`);
  lines.push("MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64");
  return { raw: lines.join("\r\n") + "\r\n\r\n" + b64(m.body).replace(/(.{76})/g, "$1\r\n"), ...r };
}

/** base64url without padding, as Gmail's `raw` field wants. */
export const toBase64Url = (s: string) => Buffer.from(s, "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
