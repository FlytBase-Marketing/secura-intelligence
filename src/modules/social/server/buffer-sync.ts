import "server-only";
import { withJob } from "@/shared/jobs";
import { createAdminClient } from "@/shared/supabase/admin";
import { bufferConfigured, bufferPostStatus } from "./buffer";

/**
 * Buffer status check (S-local-126): for every post sent to Buffer that is not sent or removed yet, read its status
 * and record it (sent = Posted via Buffer, with the LinkedIn link). Job `buffer_sync`; runs from
 * /api/jobs/buffer-sync when someone calls it (nothing schedules it yet). Reads only; never posts.
 */
export const BUFFER_SYNC_JOB = "buffer_sync";

export async function runBufferSync() {
  if (!bufferConfigured()) return { outcome: "disabled" as const, message: "Buffer is not set up (BUFFER_ACCESS_TOKEN)." };
  const db = createAdminClient();
  return withJob(
    db,
    BUFFER_SYNC_JOB,
    async () => {
      const { data, error } = await db.from("social_post").select("id, buffer_post_id").in("buffer_status", ["draft", "scheduled", "error"]).is("archived_at", null).order("id").limit(500);
      if (error) throw new Error(`posts: ${error.message}`);
      let checked = 0;
      let sent = 0;
      const errors: string[] = [];
      for (const p of data ?? []) {
        try {
          const s = await bufferPostStatus(p.buffer_post_id as string);
          const { error: re } = await db.rpc("record_social_buffer_status", { p_id: p.id, p_status: s.status, p_error: s.error ?? undefined, p_linkedin_url: s.link ?? undefined });
          if (re) throw new Error(re.message);
          checked++;
          if (s.status === "sent") sent++;
        } catch (e) {
          errors.push(e instanceof Error ? e.message : String(e));
        }
      }
      return { checked, sent, errors };
    },
    { staleMinutes: 15, summary: (r) => ({ rowsIn: r.checked, rowsOut: r.sent, note: `${r.checked} checked, ${r.sent} posted${r.errors.length ? `; errors: ${r.errors.slice(0, 3).join("; ")}` : ""}`, failed: r.checked === 0 && r.errors.length > 0 }) },
  );
}
