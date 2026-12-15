import { NextResponse } from "next/server";
import { runAiTextJob } from "@/modules/extraction/server";
import { refuseJobCall } from "@/shared/job-auth";

/**
 * POST /api/jobs/ai-text — the AI text fields job (V7-10, S-local-43):
 * rebuilds Account Briefs, signal, contact, country and event texts whose
 * accepted facts changed. Needs
 * `Authorization: Bearer $JOB_SECRET`. Kill switch `ai_text`, AI switches,
 * budgets and the per-run call cap live in the job.
 */
export const maxDuration = 600;

export async function POST(request: Request) {
  const refused = refuseJobCall(request);
  if (refused) return refused;
  const result = await runAiTextJob({ trigger: "job" });
  return NextResponse.json(result, { status: result.outcome === "failed" ? 500 : result.outcome === "succeeded" ? 200 : 202 });
}
