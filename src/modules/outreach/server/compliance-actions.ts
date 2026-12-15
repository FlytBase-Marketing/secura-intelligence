"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";

export type ComplianceActionResult = { ok: true; message?: string } | { ok: false; error: string };

const signoffInput = z.object({
  signedBy: z.string().trim().min(2, "Who signed it?").max(200),
  signedOn: z.iso.date("Pick the date it was signed."),
  document: z.string().trim().min(3, "Add the document link or reference.").max(1000),
});

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};

/** Settings › GDPR sign-off: an admin records the sign-off (RPC `record_compliance_signoff`, audited). */
export async function recordGdprSignoffAction(fd: FormData): Promise<ComplianceActionResult> {
  try {
    await requireUser();
    const parsed = signoffInput.safeParse({ signedBy: str(fd, "signed_by"), signedOn: str(fd, "signed_on"), document: str(fd, "document") });
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the fields." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("record_compliance_signoff", {
      p_region: "eu_eea",
      p_signed_by: parsed.data.signedBy,
      p_signed_on: parsed.data.signedOn,
      p_document: parsed.data.document,
    });
    if (error) return { ok: false, error: error.code === "42501" ? "Only an admin can record the GDPR sign-off." : "Could not record the sign-off." };
    revalidatePath("/outreach", "layout");
    revalidatePath("/settings", "layout");
    return { ok: true, message: "GDPR sign-off recorded." };
  } catch (err) {
    unstable_rethrow(err);
    console.error("outreach: record sign-off failed", err);
    return { ok: false, error: "Could not record the sign-off. Try again." };
  }
}
