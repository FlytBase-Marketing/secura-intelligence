import { describe, expect, it } from "vitest";
import { buildRaw, recipients, toBase64Url } from "./gmail-mime";
import { htmlToText, isOurs, matchThread, messageBody, parseAddrs, pickupIndex, pickupQueries, threadIdFrom } from "./gmail-read";

const b64url = (s: string) => Buffer.from(s, "utf8").toString("base64url");

describe("gmail mime (send)", () => {
  it("de-duplicates To over Cc over Bcc and lower-cases", () => {
    expect(recipients({ to: "A@x.com, b@y.com", cc: ["a@x.com", "c@z.com"], bcc: "c@z.com; d@w.com" })).toEqual({ to: ["a@x.com", "b@y.com"], cc: ["c@z.com"], bcc: ["d@w.com"] });
  });
  it.each([
    [{ to: "" }, "Add at least one address in To"],
    [{ to: "not-an-email" }, 'To: "not-an-email" is not a valid email address'],
    [{ to: "a@x.com\nBcc: evil@x.com" }, "line breaks"],
  ])("refuses %o", (m, msg) => {
    expect(() => recipients(m)).toThrow(msg);
  });
  it("builds a UTF-8 message with encoded subject and Bcc, and thread headers", () => {
    const r = buildRaw({ to: "a@x.com", bcc: "b@y.com", subject: "Türkiye'de iş birliği", body: "Merhaba", inReplyTo: "<m1@x>", references: "<m0@x>" });
    expect(r.raw).toContain("To: a@x.com");
    expect(r.raw).toContain("Bcc: b@y.com");
    expect(r.raw).toContain("Subject: =?UTF-8?B?");
    expect(r.raw).toContain("In-Reply-To: <m1@x>");
    expect(r.raw).toContain("References: <m0@x> <m1@x>");
    expect(Buffer.from(r.raw.split("\r\n\r\n")[1] ?? "", "base64").toString("utf8")).toBe("Merhaba");
  });
  it("refuses an empty subject or body, or a subject with a line break", () => {
    expect(() => buildRaw({ to: "a@x.com", subject: " ", body: "x" })).toThrow("Subject is required");
    expect(() => buildRaw({ to: "a@x.com", subject: "x", body: " " })).toThrow("Message is required");
    expect(() => buildRaw({ to: "a@x.com", subject: "a\r\nBcc: e@x.com", body: "x" })).toThrow("line breaks");
  });
  it("base64url has no padding", () => {
    expect(toBase64Url("ab?")).not.toMatch(/[=+/]/);
  });
});

describe("gmail read", () => {
  it("parses address lists with quoted commas", () => {
    expect(parseAddrs('"Last, First" <A@x.com>, b@y.com')).toEqual([
      { name: "Last, First", email: "a@x.com" },
      { name: "", email: "b@y.com" },
    ]);
  });
  it("our side is the mailbox and its domain", () => {
    expect(isOurs("rohan@flytbase.com", "devang@flytbase.com")).toBe(true);
    expect(isOurs("chief@pd.gov", "devang@flytbase.com")).toBe(false);
  });
  it("reads text/plain first, else HTML as text, and lists attachments", () => {
    const html = { mimeType: "multipart/alternative", parts: [{ mimeType: "text/html", body: { data: b64url("<p>Hi&nbsp;<b>Nico</b></p><br>See <a href=\"https://x.test\">site</a>") } }, { filename: "deck.pdf", mimeType: "application/pdf" }] };
    expect(messageBody(html)).toEqual({ text: "Hi Nico\n\nSee site (https://x.test)", attachments: ["deck.pdf"] });
    expect(messageBody({ mimeType: "multipart/alternative", parts: [{ mimeType: "text/plain", body: { data: b64url("Plain") } }, { mimeType: "text/html", body: { data: b64url("<p>H</p>") } }] }).text).toBe("Plain");
    expect(htmlToText("&#39;ok&#39;")).toBe("'ok'");
  });
  it("pickup: exact email first, then a domain owned by one account; free mail and shared domains never", () => {
    const idx = pickupIndex(
      [
        { accountId: "A", email: "chief@pd.gov" },
        { accountId: "B", email: "x@shared.org" },
        { accountId: "C", email: "y@shared.org" },
        { accountId: "D", email: "me@gmail.com" },
        { accountId: "E", email: "colleague@flytbase.com" },
      ],
      "devang@flytbase.com",
    );
    expect([...idx.byDomain.keys()]).toEqual(["pd.gov"]);
    expect(matchThread([{ name: "", email: "deputy@pd.gov" }], idx, "devang@flytbase.com")).toBe("A");
    expect(matchThread([{ name: "", email: "x@shared.org" }, { name: "", email: "y@shared.org" }], idx, "devang@flytbase.com")).toBe("ambiguous");
    expect(matchThread([{ name: "", email: "noreply@pd.gov" }], idx, "devang@flytbase.com")).toBeNull();
    expect(pickupQueries(idx, 100, 2)).toHaveLength(3);
  });
  it.each([
    ["https://mail.google.com/mail/u/0/#inbox/18c2f4a9b0d1e2f3", "18c2f4a9b0d1e2f3"],
    ["https://mail.google.com/mail/u/0/#all/18C2F4A9B0D1E2F3?compose=new", "18c2f4a9b0d1e2f3"],
    ["18c2f4a9b0d1e2f3", "18c2f4a9b0d1e2f3"],
    ["https://mail.google.com/mail/u/0/#inbox/FMfcgzQZTMDhQ", null],
    ["hello", null],
  ])("thread id from %s", (input, id) => {
    expect(threadIdFrom(input)).toBe(id);
  });
});
