import { Suspense } from "react";
import type { Metadata } from "next";
import { OutreachAccountsPanel } from "@/modules/outreach/server";
import { Small } from "@/shared/kit";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Accounts in outreach" };
type SP = Promise<Record<string, string | string[] | undefined>>;

async function Body({ searchParams }: { searchParams: SP }) {
  return <OutreachAccountsPanel searchParams={await searchParams} />;
}

/** Outreach › Accounts (owner decision 32): every account in outreach with status and next step. */
export default function OutreachAccountsPage({ searchParams }: { searchParams: SP }) {
  return (
    <SectionErrorBoundary label="accounts in outreach">
      <Suspense fallback={<div aria-busy="true" style={{ padding: "var(--s5) 0" }}><Small>Loading…</Small></div>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
