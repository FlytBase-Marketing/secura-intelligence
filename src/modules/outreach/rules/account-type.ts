import type { Segment } from "@/shared/segment";
import type { OutreachAccountType } from "./status";

/**
 * The outreach account type (S-local-121): the tracker's four types, worked out from the app's data, never stored.
 *   a Secura partner (partner row) → partner (a route, no first-touch deadline), whatever its kind;
 *   DFR segment → public_safety; SSP segment → private_security;
 *   kind vendor → vendor; the other partner kinds (si = system integrator, dsp = drone service provider, other) → partner.
 */
export type AccountTypeInput = { kind: string; segment: Segment | null; isPartner: boolean };

export function outreachAccountType(a: AccountTypeInput): OutreachAccountType {
  if (a.isPartner) return "partner";
  if (a.segment === "dfr") return "public_safety";
  if (a.segment === "ssp") return "private_security";
  if (a.kind === "vendor") return "vendor";
  if (a.kind === "agency") return "public_safety";
  if (a.kind === "enterprise") return "private_security";
  return "partner";
}
