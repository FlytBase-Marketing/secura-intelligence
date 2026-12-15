import { outreachActivityCsv } from "@/modules/outreach/server";

/** Outreach › Activity › Export CSV: every activity in the period (`?days=`). */
export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams.entries());
  const csv = await outreachActivityCsv(params);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="outreach-activity-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
