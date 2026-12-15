import "server-only";
import { cache } from "react";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";

// GDPR sign-off for EU and EEA contacts (NFR-5). Kept from S-local-39 when the campaign
// screens were removed (owner decision 32): the send guard reads it before any Gmail send.

export type GdprSignoff = { signedBy: string; signedOn: string; document: string; recordedAt: string };

export const getGdprSignoff = cache(async (): Promise<GdprSignoff | null> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("compliance_signoff")
    .select("signed_by, signed_on, document, created_at")
    .eq("region", "eu_eea")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not load the GDPR sign-off: ${error.message}`);
  return data ? { signedBy: data.signed_by, signedOn: data.signed_on, document: data.document, recordedAt: data.created_at } : null;
});
