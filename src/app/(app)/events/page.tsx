import { Suspense } from "react";
import type { Metadata } from "next";
import { EventsLoading } from "@/modules/events";
import { EventsV9Panel } from "@/modules/events/server";

export const metadata: Metadata = { title: "Industry Events" };

export default function EventsPage({ searchParams }: PageProps<"/events">) {
  return (
    <Suspense fallback={<EventsLoading />}>
      <EventsV9Panel searchParams={searchParams} />
    </Suspense>
  );
}
