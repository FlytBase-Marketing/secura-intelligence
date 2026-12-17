import { Suspense } from "react";
import type { Metadata } from "next";
import { EventResearchHome } from "@/modules/event-research/server";
import { Small } from "@/shared/kit";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Event research" };
type SP = Promise<Record<string, string | string[] | undefined>>;

async function Body({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  return <EventResearchHome sp={{ tab: one("tab"), object: one("object"), view: one("view"), q: one("q"), sort: one("sort"), dir: one("dir"), page: one("page"), rel: one("rel"), show: one("show"), pri: one("pri"), dk: one("dk") }} />;
}

/** Event research: the 2027 events data on its own database (events-work-2026-12-17/db): Priority events, Calendar, Table. */
export default function EventResearchPage({ searchParams }: { searchParams: SP }) {
  return (
    <SectionErrorBoundary label="event research">
      <Suspense fallback={<div aria-busy="true" style={{ padding: "var(--s5) 0" }}><Small>Loading…</Small></div>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
