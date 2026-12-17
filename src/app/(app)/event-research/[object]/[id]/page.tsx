import { Suspense } from "react";
import type { Metadata } from "next";
import { EventResearchRecordPanel } from "@/modules/event-research/server";
import { Small } from "@/shared/kit";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Event research" };
type P = Promise<{ object: string; id: string }>;

async function Body({ params }: { params: P }) {
  const { object, id } = await params;
  return <EventResearchRecordPanel object={object} id={id} />;
}

/** One record of the events database: its fields, related lists and activity. */
export default function EventResearchRecordPage({ params }: { params: P }) {
  return (
    <SectionErrorBoundary label="this record">
      <Suspense fallback={<div aria-busy="true" style={{ padding: "var(--s5) 0" }}><Small>Loading…</Small></div>}>
        <Body params={params} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
