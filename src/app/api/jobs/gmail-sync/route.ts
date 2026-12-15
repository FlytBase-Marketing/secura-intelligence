import { NextResponse } from "next/server";
import { runGmailSync } from "@/modules/outreach/server";
import { refuseJobCall } from "@/shared/job-auth";

/**
 * POST /api/jobs/gmail-sync — Gmail sync for every connected mailbox (owner decision 32): linked threads' new
 * messages become activities; auto-pickup links new threads with a contact. Needs `Authorization: Bearer
 * $JOB_SECRET`. Kill switch `gmail_sync`. The radar worker's `gmail` lane runs the same function every 10 minutes.
 */
export const maxDuration = 300;

export async function POST(request: Request) {
  const refused = refuseJobCall(request);
  if (refused) return refused;
  const r = await runGmailSync();
  return NextResponse.json(r, { status: r.outcome === "failed" ? 500 : r.outcome === "succeeded" ? 200 : 202 });
}
