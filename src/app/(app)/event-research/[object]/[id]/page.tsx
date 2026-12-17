import { Suspense } from "react";
import type { Metadata } from "next";
import { EventResearchEventPanel, EventResearchRecordPanel } from "@/modules/event-research/server";
import { Small } from "@/shared/kit";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Event research" };
type P = Promise<{ object: string; id: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

async function Body({ params, searchParams }: { params: P; searchParams: SP }) {
  const [{ object, id }, sp] = await Promise.all([params, searchParams]);
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  // An event opens on its own page; every other list, and "All fields and activity", on the generic record page.
  if (object === "event") return <EventResearchEventPanel id={id} sp={{ ed: one("ed"), type: one("type"), dock: one("dock"), sig: one("sig"), fields: one("fields") }} />;
  return <EventResearchRecordPanel object={object} id={id} />;
}

/** One record of the events database: its fields, related lists and activity. */
export default function EventResearchRecordPage({ params, searchParams }: { params: P; searchParams: SP }) {
  return (
    <SectionErrorBoundary label="this record">
      <Suspense fallback={<div aria-busy="true" style={{ padding: "var(--s5) 0" }}><Small>Loading…</Small></div>}>
        <Body params={params} searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
