import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsPageTitle } from "@/modules/admin/server";
import { EmailSettingsPanel } from "@/modules/outreach/server";
import { LoadingBlock } from "@/shared/ui/loading";
import { SectionErrorBoundary } from "@/shared/ui/section-error";

export const metadata: Metadata = { title: "Email · Settings" };
type SP = Promise<Record<string, string | string[] | undefined>>;

async function Body({ searchParams }: { searchParams: SP }) {
  return <EmailSettingsPanel searchParams={await searchParams} />;
}

/** Settings › Email (owner decision 32): your own Gmail connection for Outreach. */
export default function EmailSettingsPage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <SettingsPageTitle title="Email" description="Your Gmail for Outreach: link threads, read them and send hand-typed email." />
      <SectionErrorBoundary label="your email connection">
        <Suspense fallback={<LoadingBlock />}>
          <Body searchParams={searchParams} />
        </Suspense>
      </SectionErrorBoundary>
    </>
  );
}
