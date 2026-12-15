import { NextResponse } from "next/server";
import { runBufferSync } from "@/modules/social/server";
import { refuseJobCall } from "@/shared/job-auth";

/**
 * POST /api/jobs/buffer-sync — reads the Buffer status of every Social Calendar post sent to Buffer as a draft and
 * records it (S-local-126). Read only: never schedules or posts. Needs `Authorization: Bearer $JOB_SECRET`; switch
 * `buffer_sync`. Nothing runs it automatically yet.
 */
export const maxDuration = 120;

export async function POST(request: Request) {
  const refused = refuseJobCall(request);
  if (refused) return refused;
  const r = await runBufferSync();
  return NextResponse.json(r, { status: r.outcome === "failed" ? 500 : r.outcome === "succeeded" ? 200 : 202 });
}
