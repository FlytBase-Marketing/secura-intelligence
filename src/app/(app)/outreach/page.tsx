import { Suspense } from "react";
import type { Metadata } from "next";
import { OutreachBoardPanel } from "@/modules/outreach/server";
import { Small } from "@/shared/kit";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Outreach board" };
type SP = Promise<Record<string, string | string[] | undefined>>;

async function Body({ searchParams }: { searchParams: SP }) {
  return <OutreachBoardPanel searchParams={await searchParams} />;
}

/** Outreach › Board (S-local-123): one card per account in outreach, by column. */
export default function OutreachBoardPage({ searchParams }: { searchParams: SP }) {
  return (
    <SectionErrorBoundary label="the outreach board">
      <Suspense fallback={<div aria-busy="true" style={{ padding: "var(--s5) 0" }}><Small>Loading…</Small></div>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
