import { describe, expect, it } from "vitest";
import { outreachAccountType } from "./account-type";

describe("outreach account type (S-local-121)", () => {
  it.each([
    [{ kind: "agency", segment: "dfr", isPartner: false }, "public_safety"],
    [{ kind: "parent_body", segment: "dfr", isPartner: false }, "public_safety"],
    [{ kind: "enterprise", segment: "ssp", isPartner: false }, "private_security"],
    [{ kind: "enterprise", segment: "ssp", isPartner: true }, "partner"],
    [{ kind: "vendor", segment: null, isPartner: false }, "vendor"],
    [{ kind: "si", segment: null, isPartner: false }, "partner"],
    [{ kind: "dsp", segment: null, isPartner: false }, "partner"],
    [{ kind: "other", segment: null, isPartner: false }, "partner"],
    [{ kind: "agency", segment: null, isPartner: false }, "public_safety"],
  ] as const)("%o → %s", (a, want) => {
    expect(outreachAccountType(a)).toBe(want);
  });
});
