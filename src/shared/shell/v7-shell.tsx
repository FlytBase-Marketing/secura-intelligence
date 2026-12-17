import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { unstable_rethrow } from "next/navigation";
import { requireUser } from "@/shared/auth/session";
import { getNavCounts } from "@/shared/nav-counts";
import { getReviewCounts, reviewBadge, reviewCountLines } from "@/shared/review-counts";
import { REVIEW_COUNT_WORDS as RW } from "@/shared/ui/words-review-counts";
import { AssistantPanelProvider } from "@/shared/ui/assistant-panel";
import { LinkPending, NavPendingBar, NavPendingProvider, NavPendingRegion, Popover, ToastProvider, formatDay, kitStyles } from "@/shared/kit";
import { V7_SIGNAL_WORDS } from "@/shared/ui/words";
import { getUnreadNotifications } from "./notifications";
import { MarkAllReadButton } from "./notifications-client";
import { getScopeCountry, listScopeCountries } from "./scope";
import {
  ContentColumn,
  MenuButton,
  MobileNavProvider,
  ScopeMenu,
  SectionCrumb,
  TopbarBareMark,
  SidebarFooterNav,
  SidebarFooterNavStatic,
  SidebarFrame,
  SidebarNav,
  SidebarNavStatic,
} from "./shell-client";
import { eventsDbEnv } from "@/shared/events-db-env";
import type { NavFeature } from "./nav-v7";
import s from "./shell.module.css";

/** Sidebar items that need a feature to be set up (nav-v7 `needs`). */
const NAV_FEATURES: NavFeature[] = eventsDbEnv ? ["eventsDb"] : [];

/**
 * V7 app frame (owner decision 18; V7 sitemap and every V7 board): sidebar
 * (Scope menu, Work / CRM / Market / Enablement, Review queue, Settings, user),
 * top bar (breadcrumb, Ask, Add page, notifications) and the page.
 */
export function V7Shell({ children, assistant }: { children: ReactNode; assistant?: ReactNode }) {
  return (
    <AssistantPanelProvider>
      <ToastProvider>
        <NavPendingProvider>
          <MobileNavProvider>
            <div className={s.frame}>
              <SidebarFrame>
                <Link href="/dashboard" className={s.brand}>
                  <Image className={s.brandMark} src="/brand/secura-wordmark-charcoal.svg" alt="Secura" width={315} height={78} priority unoptimized />
                  <span className={s.brandName}>Marketing Intelligence</span>
                  <LinkPending />
                </Link>
                <Suspense fallback={<ScopeMenu current={null} countries={[]} />}>
                  <Scope />
                </Suspense>
                <Suspense fallback={<SidebarNavStatic features={NAV_FEATURES} />}>
                  <SidebarNav features={NAV_FEATURES} />
                </Suspense>
                <div className={s.footer}>
                  <Suspense fallback={<SidebarFooterNavStatic />}>
                    <FooterWithCounts />
                  </Suspense>
                  <Suspense fallback={null}>
                    <UserBlock />
                  </Suspense>
                </div>
              </SidebarFrame>
              <ContentColumn>
                <NavPendingBar />
                <header className={s.topbar}>
                  <Suspense fallback={null}>
                    <TopbarBareMark />
                  </Suspense>
                  <MenuButton />
                  <Suspense fallback={<span className={s.crumb} />}>
                    <SectionCrumb />
                  </Suspense>
                  {/* No separate "Ask" box (owner, 18 Nov 2026): it opened the same panel as the Researcher button. */}
                  <Link href="/add-page" className={kitStyles.btn}>
                    Add page
                  </Link>
                  <Suspense fallback={null}>
                    <Notifications />
                  </Suspense>
                  {assistant}
                </header>
                <main className={s.content} id="main">
                  <NavPendingRegion>{children}</NavPendingRegion>
                </main>
              </ContentColumn>
            </div>
          </MobileNavProvider>
        </NavPendingProvider>
      </ToastProvider>
    </AssistantPanelProvider>
  );
}

async function Scope() {
  let current: string | null = null;
  let countries: Array<{ code: string; name: string }> = [];
  try {
    [current, countries] = await Promise.all([getScopeCountry(), listScopeCountries()]);
  } catch (err) {
    unstable_rethrow(err);
    console.error("Scope menu could not load countries", err);
  }
  return <ScopeMenu current={current} countries={countries} />;
}

async function FooterWithCounts() {
  // S-local-80: the sum of the Review queue tabs for the Scope country (each tab in its own unit); "!" when it could not be counted.
  const c = await getReviewCounts(await getScopeCountry());
  return <SidebarFooterNav counts={{ "/review": reviewBadge(c) }} />;
}

async function UserBlock() {
  const user = await requireUser();
  const name = (user.email ?? "").split("@")[0] ?? "";
  const first = name.split(/[.\-_]/)[0] ?? name;
  const display = first ? first.charAt(0).toUpperCase() + first.slice(1) : "Signed in";
  return (
    <Link href="/settings/profile" className={s.user} style={{ textDecoration: "none", color: "var(--ink)" }}>
      <span className={s.avatar} aria-hidden="true">
        {display.charAt(0)}
      </span>
      <span>{display}</span>
    </Link>
  );
}

/**
 * The bell (S-local-36): the person's newest unread notifications (watched
 * accounts' changes, new DJI docks, opened dock tenders, the daily review
 * backlog, written by the nightly detect_changes job) plus the live review,
 * came-back and tender counts. "Mark all as read" marks the notifications.
 */
async function Notifications() {
  const W = V7_SIGNAL_WORDS.bell;
  const scope = await getScopeCountry();
  const [c, review, own] = await Promise.all([
    getNavCounts(),
    getReviewCounts(scope),
    getUnreadNotifications(10).catch((err: unknown) => {
      unstable_rethrow(err);
      console.error("Notifications could not load", err);
      return { items: [], unread: 0 };
    }),
  ]);
  // The nightly backlog notification is replaced by the live Review queue lines below (S-local-80), so the bell
  // never shows a second, older review number.
  const shown = own.items.filter((n) => n.kind !== "review_backlog");
  const items: Array<{ href: string; title: string; note: string }> = shown.map((n) => ({
    href: n.ref,
    title: n.title,
    note: n.kind === "account_change" ? `${W.accounts}, ${formatDay(n.createdAt)}` : `${W.signals}, ${formatDay(n.createdAt)}`,
  }));
  // What is pending review, one line per tab in its own unit: the same numbers as the badge and the tabs.
  if (review.ok) for (const l of reviewCountLines(review.tabs)) items.push({ href: l.href, title: l.text, note: W.reviewQueue });
  else items.push({ href: "/review", title: RW.couldNotCount, note: W.reviewQueue });
  if (c.tenders > 0) items.push({ href: "/signals?view=money", title: W.tendersClosing(c.tenders), note: W.signals });
  const backlogUnread = own.items.length - shown.length;
  const total = own.unread - backlogUnread + items.length - shown.length;
  return (
    <Popover
      label="Notifications"
      button={
        <span className={s.bell}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
          {total > 0 ? <span className={s.count}>{total}</span> : null}
        </span>
      }
    >
      {items.length === 0 ? (
        <p style={{ padding: "var(--s3)", color: "var(--muted)" }}>{W.nothingNew}</p>
      ) : (
        <>
          {items.map((i, n) => (
            <Link key={`${i.href}-${n}`} href={i.href} className={s.notifItem}>
              <span>{i.title}</span>
              <span style={{ fontSize: "var(--fs-small)", color: "var(--muted)" }}>{i.note}</span>
            </Link>
          ))}
          {own.unread > 0 ? (
            <div style={{ padding: "var(--s2) var(--s3) 0" }}>
              <MarkAllReadButton />
            </div>
          ) : null}
        </>
      )}
    </Popover>
  );
}
