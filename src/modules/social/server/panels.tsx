import "server-only";
import { SocialView } from "../ui/social-view";
import { getSocialBoard } from "./queries";
import type { SocialPageView } from "./types";

/** `/social` (S-local-124): the ideas by content pillar, or the calendar. Render inside <Suspense>. */
export async function SocialCalendarPanel({ view, month }: { view: SocialPageView; month?: string | null }) {
  return <SocialView view={view} data={await getSocialBoard({ month })} />;
}
