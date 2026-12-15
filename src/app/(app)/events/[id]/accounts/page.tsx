import { Suspense } from "react";
import type { Metadata } from "next";
import { EventsLoading } from "@/modules/events";
import { EditionRecordPanel } from "@/modules/events/server";

export const metadata: Metadata = { title: "Accounts" };

export default function EditionAccountsPage({ params }: PageProps<"/events/[id]/accounts">) {
  return (
    <Suspense fallback={<EventsLoading />}>
      <EditionRecordPanel params={params} tab="accounts" />
    </Suspense>
  );
}
