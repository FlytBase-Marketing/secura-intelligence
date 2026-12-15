import { Suspense } from "react";
import type { Metadata } from "next";
import { OutreachMapPanel } from "@/modules/outreach/server";
import { Small } from "@/shared/kit";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Outreach map" };

/** Outreach › Map (owner decision 32): accounts in outreach by country. */
export default function OutreachMapPage() {
  return (
    <SectionErrorBoundary label="the outreach map">
      <Suspense fallback={<div aria-busy="true" style={{ padding: "var(--s5) 0" }}><Small>Loading…</Small></div>}>
        <OutreachMapPanel />
      </Suspense>
    </SectionErrorBoundary>
  );
}
