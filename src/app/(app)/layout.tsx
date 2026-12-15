import { Suspense } from "react";
import { ResearcherDock } from "@/modules/researcher/server";
import { V7Shell } from "@/shared/shell/v7-shell";

/** V7 frame for every signed-in page (owner decision 18). The Researcher keeps its panel and ⌘J. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <V7Shell
      assistant={
        <Suspense fallback={null}>
          <ResearcherDock />
        </Suspense>
      }
    >
      {/* Owner, 10 Dec 2026: the "Translate to English" language download box is no longer shown (it was owner decision 29). */}
      {children}
    </V7Shell>
  );
}
