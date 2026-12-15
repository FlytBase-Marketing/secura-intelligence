import { Suspense } from "react";
import type { Metadata } from "next";
import { SocialCalendarPanel } from "@/modules/social/server";
import { Small } from "@/shared/kit";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Social Calendar" };
type SP = Promise<Record<string, string | string[] | undefined>>;

async function Body({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const month = typeof sp.month === "string" ? sp.month : null;
  return <SocialCalendarPanel month={month} />;
}

/** Social Calendar (S-local-124): which post goes out on which day, and the ideas by content pillar. */
export default function SocialPage({ searchParams }: { searchParams: SP }) {
  return (
    <SectionErrorBoundary label="the social calendar">
      <Suspense fallback={<div aria-busy="true" style={{ padding: "var(--s5) 0" }}><Small>Loading…</Small></div>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
