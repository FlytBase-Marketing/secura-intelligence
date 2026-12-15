import { gmailConnect } from "@/modules/outreach/server";

/** GET /api/outreach/gmail/connect: send the signed-in person to Google to connect their Gmail (decision 32). */
export async function GET(request: Request) {
  return gmailConnect(request);
}
