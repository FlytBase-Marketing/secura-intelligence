import { isEuEea } from "./eu-eea";

/**
 * May a person send this hand-typed Gmail email from the app? (owner decision 32, NFR-5, PRD 16.1 as amended.)
 * Refused: an EU/EEA account before the GDPR sign-off is recorded; a suppressed account; a suppressed (opted-out)
 * recipient; no recipient. PRD 16.1's "Verified signal + Ready brief" does not apply to hand-typed Gmail.
 * The server re-checks with fresh data right before sending; this is the one rule both use.
 */
export type SendGuardInput = {
  accountCountryCode: string | null;
  gdprSignedOff: boolean;
  accountSuppressed: boolean;
  /** To, Cc and Bcc together. */
  recipients: string[];
  /** Lower-cased suppressed emails among (or beyond) the recipients. */
  suppressedEmails: ReadonlySet<string>;
};

export type SendGuardResult =
  | { ok: true }
  | { ok: false; reason: "no_recipient" | "eu_eea_no_signoff" | "account_suppressed" }
  | { ok: false; reason: "email_suppressed"; emails: string[] };

export function sendGuard(x: SendGuardInput): SendGuardResult {
  const to = [...new Set(x.recipients.map((e) => e.trim().toLowerCase()).filter(Boolean))];
  if (!to.length) return { ok: false, reason: "no_recipient" };
  if (isEuEea(x.accountCountryCode) && !x.gdprSignedOff) return { ok: false, reason: "eu_eea_no_signoff" };
  if (x.accountSuppressed) return { ok: false, reason: "account_suppressed" };
  const blocked = to.filter((e) => x.suppressedEmails.has(e));
  if (blocked.length) return { ok: false, reason: "email_suppressed", emails: blocked };
  return { ok: true };
}
