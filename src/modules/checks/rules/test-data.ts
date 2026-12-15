/**
 * Markers of rows left by DB tests and e2e scripts (one definition): pages on `https://test-run-<id>.secura.invalid/…`
 * (tests/db/helpers.ts), accounts in country ZZ or named "E2E …" (scripts/e2e/ai-off.ts). Read by the nightly
 * "Test data present" check (S-local-65, LIKE patterns) and by scripts/dev/remove-test-data.ts (dev clean-up).
 */
export const TEST_DATA_MARKERS = {
  /** SQL LIKE pattern on source_item.normalized_url. */
  urlLike: "https://test-run-%.secura.invalid%",
  countryCode: "ZZ",
  /** SQL LIKE pattern on account.canonical_name. */
  accountNameLike: "E2E %",
  /** SQL LIKE patterns on feed.name: register feeds made by tests/db/p9c-tenders-bids.test.ts (`Test register <token>`,
   *  `EU tenders (TED): test <token>`). Its cleanup is skipped when a run is interrupted, so they were left behind
   *  (27 Nov 2026). Read by scripts/dev/remove-test-data.ts only. */
  feedNameLikes: ["Test register %", "EU tenders (TED): test %"] as string[],
} as const;
