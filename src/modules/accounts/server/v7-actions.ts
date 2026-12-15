"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { researchAccountAction } from "@/modules/collectors/server";
import { addMention, saveTextSource } from "@/modules/evidence/server";
import { requireUser } from "@/shared/auth/session";
import { createClient } from "@/shared/supabase/server";
import { V7_ACCOUNT_WORDS as W } from "@/shared/ui/words";

// V7-2 Server Actions for the Accounts list and Account record. Each validates
// with Zod, checks the session and goes through an audited RPC or an existing
// write path (mentions before records: an added account waits in Match review).

type Result = { ok: true; message?: string } | { ok: false; error: string };

function failed(err: unknown, what: string): Result {
  unstable_rethrow(err);
  console.error(`accounts: ${what} failed`, err);
  return { ok: false, error: `Could not ${what}. Try again.` };
}

const ownerSchema = z.object({
  ids: z.array(z.uuid()).min(1, "Select at least one account.").max(200, "Assign at most 200 accounts at once."),
  ownerId: z.uuid("Choose an owner."),
});

/** Bulk bar › Assign owner (rule 9.11): `set_account_owner`, one audit row per changed account. */
export async function assignOwnerAction(input: z.input<typeof ownerSchema>): Promise<Result> {
  try {
    await requireUser();
    const parsed = ownerSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the owner." };
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("set_account_owner", { p_account_ids: parsed.data.ids, p_owner_user_id: parsed.data.ownerId });
    if (error) {
      console.error("accounts: set_account_owner failed", error);
      return { ok: false, error: error.code === "42501" ? "You don't have permission to assign owners." : error.code === "22023" ? error.message : "Could not assign the owner. Try again." };
    }
    revalidatePath("/accounts");
    const n = data ?? 0;
    return { ok: true, message: n === 0 ? "Nothing changed: they already have this owner." : `Owner set on ${n} ${n === 1 ? "account" : "accounts"}.` };
  } catch (err) {
    return failed(err, "assign the owner");
  }
}

const addSchema = z.object({
  name: z.string().trim().min(2, "Write the official name.").max(200),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Choose a country."),
  website: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^https?:\/\/[^\s]+\.[^\s]+/i.test(v), "The website starts with https://")
    .default(""),
});

/**
 * Add account (board V7_Accounts): mentions before records (FR-ACCT-7). The
 * request is saved as our team's note (S-local-11) and the name is marked on
 * it as an account mention, so it waits in Match review and is never added twice.
 */
export async function addAccountAction(formData: FormData): Promise<Result> {
  try {
    const user = await requireUser();
    const parsed = addSchema.safeParse({ name: formData.get("name") ?? "", country: formData.get("country") ?? "", website: formData.get("website") ?? "" });
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the fields." };
    const { name, country, website } = parsed.data;
    const text = `${name}\nCountry: ${country}${website ? `\nWebsite: ${website}` : ""}\nAdded on the Accounts page by ${user.email}.`;
    const saved = await saveTextSource({
      kind: "team_note",
      text,
      capturedFrom: "Accounts › Add account",
      title: `Team note: ${name}`,
      tier: "primary", // S-local-81: a signed team note is Primary
      isPrimaryPublisher: false,
    });
    if (!saved.ok) return { ok: false, error: saved.message };
    const mention = await addMention({ itemId: saved.itemId, kind: "account", rawText: name, prefix: "", suffix: "", context: { country } });
    if (!mention.ok) return { ok: false, error: mention.message };
    revalidatePath("/accounts");
    return { ok: true, message: mention.resolution === "auto_linked" ? mention.message : W.addModal.done };
  } catch (err) {
    return failed(err, "add the account");
  }
}

/** Kundli bar and Accounts › Kundli › Generate: the existing research run with the `kundli` playbook. */
export async function generateKundliAction(accountId: string): Promise<Result> {
  try {
    if (!z.uuid().safeParse(accountId).success) return { ok: false, error: "Unknown account." };
    const r = await researchAccountAction({ accountId, playbook: "kundli" });
    revalidatePath(`/accounts/${accountId}`);
    return r.ok ? { ok: true, message: r.message } : { ok: false, error: r.message };
  } catch (err) {
    return failed(err, "generate the Kundli");
  }
}
