import { gmailCallback } from "@/modules/outreach/server";

/** GET /api/outreach/gmail/callback: Google sends the person back here; the code becomes their stored connection. */
export async function GET(request: Request) {
  return gmailCallback(request);
}
