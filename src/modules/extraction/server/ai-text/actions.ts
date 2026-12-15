"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/shared/auth/session";
import type { ActionResult } from "@/shared/kit";
import { createClient } from "@/shared/supabase/server";
import { AI_TEXT_STEPS } from "../../rules/ai-text";
import { writeAiText, type WriteTextResult } from "./generate";

/**
 * "Write now" for one AI text field (V7-10). Account, signal, contact,
 * country and event texts: approver or admin (`ai.write`). Runs as the signed-in
 * person through the same RPCs as the job.
 */
const input = z.object({ step: z.enum(AI_TEXT_STEPS), key: z.string().trim().min(2).max(200) });

function words(r: WriteTextResult): ActionResult {
  switch (r.status) {
    case "written":
      return { ok: true, message: r.kept > 0 ? "Written from accepted facts." : "No sentence could cite an accepted fact, so nothing is shown." };
    case "empty":
      return { ok: true, message: "No accepted facts yet: nothing to write." };
    case "unchanged":
      return { ok: true, message: "Already written from the current facts." };
    default:
      return { ok: false, error: r.message };
  }
}

export async function writeAiTextNowAction(raw: z.input<typeof input>): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = input.safeParse(raw);
    if (!parsed.success) return { ok: false, error: "Unknown item." };
    const { step, key } = parsed.data;
    if (user.tokenRole !== "approver" && user.tokenRole !== "admin") {
      return { ok: false, error: "Only an approver or admin can do this." };
    }
    if (step !== "country_summary" && step !== "signal_summary" && !z.uuid().safeParse(key).success) return { ok: false, error: "Unknown item." };
    const db = await createClient();
    const r = await writeAiText(db, step, step === "country_summary" ? key.toUpperCase() : key, { trigger: "ui", force: true });
    revalidatePath("/", "layout");
    return words(r);
  } catch (err) {
    unstable_rethrow(err);
    console.error("extraction: write AI text failed", err);
    return { ok: false, error: "Could not write it. Try again." };
  }
}
