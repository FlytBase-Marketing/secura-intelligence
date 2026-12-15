import { describe, expect, it } from "vitest";
import { sendGuard } from "./send-guard";

const base = { accountCountryCode: "US", gdprSignedOff: false, accountSuppressed: false, recipients: ["chief@pd.example"], suppressedEmails: new Set<string>() };

describe("send guard (decision 32, NFR-5)", () => {
  it("a non-EU account with a clean recipient may send", () => {
    expect(sendGuard(base)).toEqual({ ok: true });
  });
  it("no recipient is refused", () => {
    expect(sendGuard({ ...base, recipients: [" "] })).toEqual({ ok: false, reason: "no_recipient" });
  });
  it.each(["BE", "NO", "de"])("an EU/EEA account (%s) without the GDPR sign-off is refused", (cc) => {
    expect(sendGuard({ ...base, accountCountryCode: cc })).toEqual({ ok: false, reason: "eu_eea_no_signoff" });
  });
  it("an EU account with the sign-off may send", () => {
    expect(sendGuard({ ...base, accountCountryCode: "BE", gdprSignedOff: true })).toEqual({ ok: true });
  });
  it("a suppressed account is refused even with the sign-off", () => {
    expect(sendGuard({ ...base, accountSuppressed: true })).toEqual({ ok: false, reason: "account_suppressed" });
  });
  it("a suppressed recipient is refused, case-insensitively, and named", () => {
    const r = sendGuard({ ...base, recipients: ["Chief@PD.example", "ok@pd.example"], suppressedEmails: new Set(["chief@pd.example"]) });
    expect(r).toEqual({ ok: false, reason: "email_suppressed", emails: ["chief@pd.example"] });
  });
  it("the UK and Switzerland are not EU/EEA", () => {
    expect(sendGuard({ ...base, accountCountryCode: "GB" }).ok).toBe(true);
    expect(sendGuard({ ...base, accountCountryCode: "CH" }).ok).toBe(true);
  });
});
