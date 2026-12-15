import { Suspense } from "react";
import type { Metadata } from "next";
import { EventsLoading } from "@/modules/events";
import { EditionRecordPanel } from "@/modules/events/server";

export const metadata: Metadata = { title: "Notes" };

export default function EditionNotesPage({ params }: PageProps<"/events/[id]/notes">) {
  return (
    <Suspense fallback={<EventsLoading />}>
      <EditionRecordPanel params={params} tab="notes" />
    </Suspense>
  );
}
