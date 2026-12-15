import { Suspense } from "react";
import type { Metadata } from "next";
import { OutreachTasksPanel } from "@/modules/outreach/server";
import { Small } from "@/shared/kit";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Tasks" };

/** Outreach › Tasks (owner decision 32): replies, follow-ups due, first touches. */
export default function OutreachTasksPage() {
  return (
    <SectionErrorBoundary label="outreach tasks">
      <Suspense fallback={<div aria-busy="true" style={{ padding: "var(--s5) 0" }}><Small>Loading…</Small></div>}>
        <OutreachTasksPanel />
      </Suspense>
    </SectionErrorBoundary>
  );
}
