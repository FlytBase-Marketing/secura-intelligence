import { accountsCsv } from "@/modules/accounts/server";

/** Accounts › Export CSV: the selected rows (`?ids=`), or every account the list's own filters select (all pages). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const params: Record<string, string | string[]> = {};
  for (const key of new Set(url.searchParams.keys())) {
    const all = url.searchParams.getAll(key);
    params[key] = all.length > 1 ? all : (all[0] ?? "");
  }
  const csv = await accountsCsv(params, url.origin);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="accounts-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
