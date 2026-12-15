"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { ACCOUNT_KINDS, AGENCY_TYPES, isTrackedAccountKind } from "@/modules/accounts";
import { addMention, saveTextSource } from "@/modules/evidence/server";
import { requireUser } from "@/shared/auth/session";
import { plainRpcError } from "@/shared/db-errors";
import { createClient } from "@/shared/supabase/server";

/**
 * New account and Add person from Outreach (owner decision 32, mentions before records): a signed team note is saved
 * (a Primary source, S-local-81), the name becomes a mention, and the record is created from that mention with the
 * same RPCs as Match review. A close existing name (> 0.6 in the same country) needs a reason, as create_account
 * enforces. Nothing here is automatic: a person fills in and submits the form.
 */
export type AddRecordResult =
  | { ok: true; message: string; accountId?: string; personId?: string }
  | { ok: false; error: string; strongMatch?: { mentionId: string; message: string } };

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const opt = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : undefined));

function str(fd: FormData, key: string): string | undefined {
  const v = fd.get(key);
  return typeof v === "string" ? v : undefined;
}

const accountSchema = z.object({
  name: z.string().trim().min(2).max(300),
  nativeName: opt(300),
  kind: z.enum(ACCOUNT_KINDS),
  agencyType: z
    .string()
    .optional()
    .transform((v) => (v ? v : undefined))
    .pipe(z.enum(AGENCY_TYPES).optional()),
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),
  region: opt(200),
  website: opt(300).pipe(z.url().optional()),
  parentId: opt(64).pipe(z.uuid().optional()),
  ownerId: opt(64).pipe(z.uuid().optional()),
  source: z.string().trim().min(5).max(4000),
  qualifiedOn: day,
  notes: opt(2000),
  reason: opt(500),
  mentionId: opt(64).pipe(z.uuid().optional()),
});

const domainOf = (url: string | undefined) => {
  if (!url) return undefined;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
};

/** New account: team note → mention → create_account → profile, owner → in outreach. */
export async function newOutreachAccountAction(fd: FormData): Promise<AddRecordResult> {
  try {
    const user = await requireUser();
    const p = accountSchema.safeParse(Object.fromEntries(["name", "nativeName", "kind", "agencyType", "country", "region", "website", "parentId", "ownerId", "source", "qualifiedOn", "notes", "reason", "mentionId"].map((k) => [k, str(fd, k)])));
    if (!p.success) return { ok: false, error: `Check the form: ${p.error.issues[0]?.path.join(".") ?? "a field"} is missing or not valid.` };
    const d = p.data;
    if (isTrackedAccountKind(d.kind) && !d.agencyType) return { ok: false, error: "Choose the agency or company type." };
    const db = await createClient();

    // 1. The source and the name (reused when the person answers a close-match question).
    let mentionId = d.mentionId;
    if (!mentionId) {
      const text = [
        d.name,
        d.nativeName ? `Native name: ${d.nativeName}` : null,
        `Country: ${d.country}`,
        d.region ? `Region or city: ${d.region}` : null,
        d.website ? `Website: ${d.website}` : null,
        `Source: ${d.source}`,
        `Added in Outreach › New account by ${user.email}.`,
      ]
        .filter(Boolean)
        .join("\n");
      const saved = await saveTextSource({ kind: "team_note", text, capturedFrom: "Outreach › New account", title: `Team note: ${d.name}`, tier: "primary", isPrimaryPublisher: false });
      if (!saved.ok) return { ok: false, error: saved.message };
      const mention = await addMention({ itemId: saved.itemId, kind: "account", rawText: d.name, prefix: "", suffix: "", context: { country: d.country } });
      if (!mention.ok) return { ok: false, error: mention.message };
      mentionId = mention.mentionId;
      if (mention.resolution === "dismissed") return { ok: false, error: mention.message };
      if (mention.resolution === "auto_linked") {
        // The name is an account we already have: use it.
        const { data: m } = await db.from("mention").select("resolved_account_id").eq("id", mentionId).maybeSingle().throwOnError();
        const existing = m?.resolved_account_id;
        if (existing) {
          const { error } = await db.rpc("outreach_add_accounts", { p_account_ids: [existing], p_qualified_on: d.qualifiedOn, p_source: "ui" });
          if (error) return { ok: false, error: plainRpcError(error, "Could not add the account to outreach.") };
          revalidatePath("/outreach", "layout");
          return { ok: true, message: `${mention.message} It is now in outreach.`, accountId: existing };
        }
      }
    }

    // 2. The account, from the mention.
    const { data: accountId, error } = await db.rpc("create_account", {
      p_kind: d.kind,
      p_canonical_name: d.name,
      p_native_name: d.nativeName,
      p_country_code: d.country,
      p_domain: domainOf(d.website),
      p_parent_account_id: d.parentId,
      p_mention_id: mentionId,
      p_reason: d.reason,
    });
    if (error) {
      if (error.hint === "strong_match")
        return {
          ok: false,
          error: "A close name already exists. Give a reason to add this one anyway, or use Add to outreach on the existing account.",
          strongMatch: { mentionId: mentionId as string, message: plainRpcError(error, "A close name already exists.") },
        };
      return { ok: false, error: plainRpcError(error, "Could not create the account.") };
    }
    const id = accountId as string;

    // 3. Type, owner, region note, outreach.
    const problems: string[] = [];
    if (d.agencyType && isTrackedAccountKind(d.kind)) {
      const { error: e } = await db.rpc("set_dfr_profile", { p_account_id: id, p_agency_type: d.agencyType });
      if (e) problems.push("its type");
    }
    if (d.ownerId) {
      const { error: e } = await db.rpc("set_account_owner", { p_account_ids: [id], p_owner_user_id: d.ownerId, p_reason: "Set in Outreach › New account" });
      if (e) problems.push("its owner");
    }
    const { error: addError } = await db.rpc("outreach_add_accounts", { p_account_ids: [id], p_qualified_on: d.qualifiedOn, p_source: "ui" });
    if (addError) return { ok: false, error: `The account was created, but not added to outreach: ${plainRpcError(addError, "try Add to outreach on it.")}` };
    const notes = [d.region ? `Region or city: ${d.region}` : null, d.notes ?? null].filter(Boolean).join("\n");
    if (notes) {
      const { error: e } = await db.rpc("outreach_update_account", { p_account_id: id, p_fields: { notes }, p_source: "ui" });
      if (e) problems.push("its notes");
    }
    revalidatePath("/outreach", "layout");
    revalidatePath("/accounts", "layout");
    return {
      ok: true,
      accountId: id,
      message: problems.length ? `Added ${d.name} to outreach, but ${problems.join(" and ")} could not be saved. Set them on the account.` : `Added ${d.name} to outreach. Research follows on the account.`,
    };
  } catch (err) {
    unstable_rethrow(err);
    console.error("outreach: new account failed", err);
    return { ok: false, error: "Could not add the account. Try again." };
  }
}

const personSchema = z.object({
  accountId: z.uuid(),
  name: z.string().trim().min(2).max(300),
  title: opt(300),
  email: opt(320).pipe(z.email().optional()),
  linkedin: opt(500).pipe(z.url().optional()),
  phone: opt(40),
  notes: opt(2000),
  reason: opt(500),
  mentionId: opt(64).pipe(z.uuid().optional()),
});

/** Add person at an account: team note → mention → create_person (or the matched person) → job, email, phone. */
export async function addOutreachPersonAction(fd: FormData): Promise<AddRecordResult> {
  try {
    const user = await requireUser();
    const p = personSchema.safeParse(Object.fromEntries(["accountId", "name", "title", "email", "linkedin", "phone", "notes", "reason", "mentionId"].map((k) => [k, str(fd, k)])));
    if (!p.success) return { ok: false, error: `Check the form: ${p.error.issues[0]?.path.join(".") ?? "a field"} is missing or not valid.` };
    const d = p.data;
    const db = await createClient();
    const { data: acc } = await db.from("account").select("canonical_name, country_code").eq("id", d.accountId).maybeSingle().throwOnError();
    if (!acc) return { ok: false, error: "Account not found." };

    let mentionId = d.mentionId;
    let personId: string | null = null;
    if (!mentionId) {
      const text = [
        `${d.name}${d.title ? `, ${d.title}` : ""}, at ${acc.canonical_name}.`,
        d.email ? `Work email: ${d.email}` : null,
        d.linkedin ? `LinkedIn: ${d.linkedin}` : null,
        `Added in Outreach › Add person by ${user.email}.`,
      ]
        .filter(Boolean)
        .join("\n");
      const saved = await saveTextSource({ kind: "team_note", text, capturedFrom: "Outreach › Add person", title: `Team note: ${d.name}`, tier: "primary", isPrimaryPublisher: false });
      if (!saved.ok) return { ok: false, error: saved.message };
      const mention = await addMention({ itemId: saved.itemId, kind: "person", rawText: d.name, prefix: "", suffix: "", context: d.email ? { email: d.email } : {} });
      if (!mention.ok) return { ok: false, error: mention.message };
      if (mention.resolution === "dismissed") return { ok: false, error: mention.message };
      mentionId = mention.mentionId;
      if (mention.resolution === "auto_linked") {
        const { data: m } = await db.from("mention").select("resolved_person_id").eq("id", mentionId).maybeSingle().throwOnError();
        personId = m?.resolved_person_id ?? null;
      }
    }
    if (!personId) {
      const { data, error } = await db.rpc("create_person", {
        p_full_name: d.name,
        p_country_code: acc.country_code ?? undefined,
        p_linkedin_url: d.linkedin,
        p_mention_id: mentionId,
        p_reason: d.reason,
      });
      if (error) {
        if (error.hint === "strong_match")
          return {
            ok: false,
            error: "A person with a close name already exists. Give a reason to add this one anyway.",
            strongMatch: { mentionId: mentionId as string, message: plainRpcError(error, "A close name already exists.") },
          };
        return { ok: false, error: plainRpcError(error, "Could not create the person.") };
      }
      personId = data as string;
    }

    const problems: string[] = [];
    const { data: job } = await db.from("employment").select("id").eq("person_id", personId).eq("account_id", d.accountId).is("end_date", null).limit(1).maybeSingle().throwOnError();
    if (!job) {
      const { error } = await db.rpc("add_employment", { p_person_id: personId, p_account_id: d.accountId, p_title: d.title });
      if (error) problems.push("the job");
    }
    if (d.email) {
      const { error } = await db.rpc("add_person_email", { p_person_id: personId, p_email: d.email.toLowerCase() });
      if (error && error.code !== "23505") problems.push("the email");
    }
    if (d.phone || d.notes) {
      const { error } = await db.rpc("outreach_save_contact_details", { p_person_id: personId, p_work_phone: d.phone ?? "", p_notes: d.notes ?? "", p_source: "ui" });
      if (error) problems.push(error.code === "22023" ? "the phone number (digits, spaces and + ( ) . / - only)" : "the phone and notes");
    }
    revalidatePath(`/accounts/${d.accountId}`, "layout");
    revalidatePath("/outreach", "layout");
    return { ok: true, personId, message: problems.length ? `Added ${d.name}, but ${problems.join(" and ")} could not be saved.` : `Added ${d.name}.` };
  } catch (err) {
    unstable_rethrow(err);
    console.error("outreach: add person failed", err);
    return { ok: false, error: "Could not add the person. Try again." };
  }
}
