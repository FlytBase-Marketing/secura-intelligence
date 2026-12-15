import { Suspense } from "react";
import type { Metadata } from "next";
import { OutreachActivityPanel } from "@/modules/outreach/server";
import { Small } from "@/shared/kit";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Outreach activity" };
type SP = Promise<Record<string, string | string[] | undefined>>;

async function Body({ searchParams }: { searchParams: SP }) {
  return <OutreachActivityPanel searchParams={await searchParams} />;
}

/** Outreach › Activity (owner decision 32): measures, channels and every activity in a period. */
export default function OutreachActivityPage({ searchParams }: { searchParams: SP }) {
  return (
    <SectionErrorBoundary label="outreach activity">
      <Suspense fallback={<div aria-busy="true" style={{ padding: "var(--s5) 0" }}><Small>Loading…</Small></div>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
