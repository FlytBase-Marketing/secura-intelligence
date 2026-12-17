/**
 * V7 sidebar (owner decision 18, 10 Nov 2026; V7 sitemap board). Labels are
 * copied from the V7 boards. Hidden pages keep their routes and are listed in
 * Settings › Other pages.
 */
import type { NavIcon } from "./icons";

/** `children` render as a nested sub-menu with a guide line (card UI, 12 Nov 2026). */
export type V7NavItem = {
  href: string;
  label: string;
  match?: string[];
  icon?: NavIcon;
  children?: V7NavItem[];
  /** Shown only when the shell says this feature is set up (e.g. the events database keys are in the env). */
  needs?: NavFeature;
};
export type NavFeature = "eventsDb";
export type V7NavGroup = { label: string; items: V7NavItem[] };

export const V7_NAV: V7NavGroup[] = [
  {
    label: "Work",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
      { href: "/signals", label: "Signals", icon: "signals" },
      { href: "/researcher", label: "Ask", icon: "ask" },
    ],
  },
  {
    label: "CRM",
    items: [
      { href: "/leads", label: "Leads", icon: "leads" },
      { href: "/accounts", label: "Accounts", icon: "accounts" },
      { href: "/partners", label: "Partners", icon: "accounts" },
      { href: "/contacts", label: "Contacts", match: ["/people"], icon: "contacts" },
      { href: "/events", label: "Industry Events", icon: "events" },
      // Event research: the 2027 events work on its own database (events-work-2026-12-17/db). Kanchi's words for it.
      { href: "/event-research", label: "Event research", icon: "events", needs: "eventsDb" },
    ],
  },
  { label: "Market", items: [{ href: "/markets", label: "Markets", match: ["/countries"], icon: "markets" }] },
  {
    label: "Enablement",
    items: [
      {
        href: "/outreach",
        label: "Outreach",
        match: ["/outreach"],
        icon: "outreach",
        children: [
          { href: "/outreach", label: "Board" },
          { href: "/outreach/tasks", label: "Tasks" },
          { href: "/outreach/accounts", label: "Accounts" },
          { href: "/outreach/activity", label: "Activity" },
          { href: "/outreach/map", label: "Map" },
        ],
      },
      // Social Calendar (S-local-124, owner 15 Dec 2026: sidebar word "Social").
      { href: "/social", label: "Social", icon: "social" },
    ],
  },
];

export const V7_FOOTER: V7NavItem[] = [
  { href: "/review", label: "Review queue", icon: "review" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

/** Pages not in V7: still working at their addresses, linked from Settings › Other pages. */
export const HIDDEN_PAGES: Array<{ href: string; label: string; description: string }> = [
  { href: "/inbox", label: "Inbox", description: "Accounts with AI suggestions pending review (before V7)." },
  { href: "/todo", label: "To do", description: "Read new pages, match names, check facts, page by page." },
  { href: "/champions", label: "Champions", description: "Every candidate and champion (before Contacts)." },
  { href: "/briefs", label: "Briefs", description: "Champion briefs by status." },
  { href: "/tenders", label: "Tenders", description: "Tender notices with Bid/No-Bid and win/loss." },
  { href: "/waivers", label: "Waivers", description: "Flight waivers issued to public-safety operators." },
  { href: "/pages", label: "Saved pages", description: "Every saved page, newest first." },
  { href: "/imports/universe", label: "Imports", description: "CSV imports of agencies and research rows." },
  { href: "/reports", label: "Reports", description: "Weekly output, claim quality, AI and collectors." },
  { href: "/blocked", label: "Blocked", description: "Everything blocked (Block or Never)." },
  { href: "/research", label: "Research", description: "Feeds, watches, runs and Ask plans." },
  { href: "/researcher", label: "Researcher", description: "The Researcher chat with its conversations." },
  { href: "/events/communities", label: "Communities", description: "Communities where champions, leads and customers are members (before V7)." },
];

/** Section label for the top-bar breadcrumb, from the first path segment. */
export function sectionFor(pathname: string): { label: string; href: string } | null {
  const all = [...V7_NAV.flatMap((g) => g.items), ...V7_FOOTER];
  for (const item of all) {
    const prefixes = [item.href, ...(item.match ?? [])];
    if (prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return { label: item.label, href: item.href };
  }
  const hidden = HIDDEN_PAGES.find((h) => pathname === h.href || pathname.startsWith(`${h.href}/`));
  if (hidden) return { label: hidden.label, href: hidden.href };
  if (pathname.startsWith("/add-page")) return { label: "Add page", href: "/add-page" };
  if (pathname.startsWith("/pending-review")) return { label: "Pending review", href: "/pending-review" };
  if (pathname.startsWith("/claims") || pathname.startsWith("/pages")) return { label: "Saved pages", href: "/pages" };
  return null;
}

export function isActive(pathname: string, item: V7NavItem): boolean {
  return [item.href, ...(item.match ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** An event's own page and its tabs (`/events/<id>`, `/accounts`, `/exhibitors`, `/notes`…), not the series or communities pages. */
export function isEventPage(pathname: string): boolean {
  const m = /^\/events\/([^/]+)/.exec(pathname);
  return !!m && m[1] !== "series" && m[1] !== "communities";
}
