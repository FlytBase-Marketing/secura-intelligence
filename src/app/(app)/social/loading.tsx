import { PageSkeleton } from "@/shared/kit";

/** Shown at once while this page's data loads (route loading.js; owner, 19 Nov 2026: the UI must not feel stuck). */
export default function Loading() {
  return <PageSkeleton variant="list" rows={8} />;
}
