import "server-only";
import { SocialView } from "../ui/social-view";
import { getSocialBoard } from "./queries";

/** `/social` (S-local-124): the calendar and the ideas by content pillar. Render inside <Suspense>. */
export async function SocialCalendarPanel({ month }: { month?: string | null }) {
  return <SocialView data={await getSocialBoard({ month })} />;
}
