"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAssistantPanel } from "@/shared/ui/assistant-panel";
import { V7_FOOTER, V7_NAV, isActive, isEventPage, sectionFor, type NavFeature, type V7NavItem } from "./nav-v7";
import { setScopeCountry } from "./scope-actions";
import { Chevron, Icon } from "./icons";
import { CountBadge, LinkPending, kitStyles, useReportPending } from "@/shared/kit";
import s from "./shell.module.css";

const MobileNav = createContext<{ open: boolean; setOpen: (v: boolean) => void }>({ open: false, setOpen: () => undefined });

export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <MobileNav.Provider value={{ open, setOpen }}>{children}</MobileNav.Provider>;
}

/** Sidebar; on phones a drawer that closes when a link inside it is followed. */
export function SidebarFrame({ children }: { children: ReactNode }) {
  const { open, setOpen } = useContext(MobileNav);
  return (
    <aside
      className={s.sidebar}
      aria-label="Main navigation"
      data-open={open ? "true" : undefined}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) setOpen(false);
      }}
    >
      {children}
    </aside>
  );
}

/**
 * Owner, 10 Dec 2026: event pages show no top bar on wide screens (the page has its own breadcrumb). This marks the
 * bar; `.topbar:has(.bareMark)` hides it there. Phones keep it, because it holds the Menu button.
 */
export function TopbarBareMark() {
  return isEventPage(usePathname() ?? "") ? <span className={s.bareMark} hidden /> : null;
}

export function MenuButton() {
  const { open, setOpen } = useContext(MobileNav);
  return (
    <button type="button" className={`${s.menuButton} ${s.scope}`} style={{ width: "auto", alignItems: "center" }} aria-expanded={open} onClick={() => setOpen(!open)}>
      Menu
    </button>
  );
}

/** A sidebar count: a number, or a number / "error" with what it counts (Review queue, S-local-80; label follows the number). */
export type NavCount = number | { value: number | "error"; label: string };

function NavCountBadge({ count, warn }: { count?: NavCount; warn: boolean }) {
  if (count === undefined) return null;
  if (typeof count === "number") return count > 0 ? <CountBadge value={count} tone={warn ? "warn" : "neutral"} /> : null;
  if (count.value === "error")
    return (
      <span className={kitStyles.badge} data-tone="warn" role="img" aria-label={count.label} title={count.label}>
        !
      </span>
    );
  return count.value > 0 ? (
    <span title={`${count.value.toLocaleString("en-GB")} ${count.label}`}>
      <CountBadge value={count.value} tone={warn ? "warn" : "neutral"} label={count.label} />
    </span>
  ) : null;
}

function NavLink({ item, pathname, count }: { item: V7NavItem; pathname: string; count?: NavCount }) {
  if (item.children?.length) return <NavTree item={item} pathname={pathname} count={typeof count === "number" ? count : undefined} />;
  return (
    <Link href={item.href} className={s.navLink} aria-current={isActive(pathname, item) ? "page" : undefined}>
      {item.icon ? <Icon name={item.icon} /> : null}
      <span className={s.navLabel}>{item.label}</span>
      <NavCountBadge count={count} warn={item.href === "/review"} />
      <LinkPending />
    </Link>
  );
}

/** An item with a sub-menu: the parent toggles, children hang off a guide line. Open while a child is active. */
function NavTree({ item, pathname, count }: { item: V7NavItem; pathname: string; count?: number }) {
  const active = isActive(pathname, item);
  // Follows the route until the person toggles it; then their choice stands.
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? active;
  const id = `nav-${item.label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div>
      <button type="button" className={s.navLink} data-parent-active={active ? "true" : undefined} aria-expanded={open} aria-controls={id} onClick={() => setChoice(!open)}>
        {item.icon ? <Icon name={item.icon} /> : null}
        <span className={s.navLabel}>{item.label}</span>
        {count && count > 0 ? <CountBadge value={count} /> : null}
        <Chevron open={open} />
      </button>
      {open ? (
        <div id={id} className={s.subnav}>
          {(item.children ?? []).map((c) => (
            <Link key={c.href} href={c.href} className={s.subLink} aria-current={pathname === c.href || pathname.startsWith(`${c.href}/`) ? "page" : undefined}>
              {c.label}
              <LinkPending />
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Reads the path: render inside <Suspense> with <SidebarNavStatic> as fallback. */
export function SidebarNav({ counts, features }: { counts?: Record<string, number>; features?: NavFeature[] }) {
  return <SidebarNavStatic counts={counts} features={features} pathname={usePathname() ?? ""} />;
}

export function SidebarNavStatic({ counts, pathname = "", features = [] }: { counts?: Record<string, number>; pathname?: string; features?: NavFeature[] }) {
  return (
    <>
      {V7_NAV.map((g) => (
        <nav key={g.label} className={s.group} aria-label={g.label}>
          <span className={s.groupLabel}>{g.label}</span>
          {g.items
            .filter((item) => !item.needs || features.includes(item.needs))
            .map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} count={counts?.[item.href]} />
            ))}
        </nav>
      ))}
    </>
  );
}

/** Reads the path: render inside <Suspense> with <SidebarFooterNavStatic> as fallback. */
export function SidebarFooterNav({ counts }: { counts?: Record<string, NavCount> }) {
  return <SidebarFooterNavStatic counts={counts} pathname={usePathname() ?? ""} />;
}

export function SidebarFooterNavStatic({ counts, pathname = "" }: { counts?: Record<string, NavCount>; pathname?: string }) {
  return (
    <>
      {V7_FOOTER.map((item) => (
        <NavLink key={item.href} item={item} pathname={pathname} count={counts?.[item.href]} />
      ))}
    </>
  );
}

/** "Showing All countries / <country>": sets the scope cookie and refreshes. */
export function ScopeMenu({ current, countries }: { current: string | null; countries: Array<{ code: string; name: string }> }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  // The shell's bar and dim while every list reloads for the new country (nav-pending.tsx).
  useReportPending(pending);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const label = current ? (countries.find((c) => c.code === current)?.name ?? current) : "All countries";
  function choose(code: string) {
    setOpen(false);
    start(async () => {
      await setScopeCountry(code);
      router.refresh();
    });
  }
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" className={s.scope} aria-haspopup="menu" aria-expanded={open} aria-busy={pending} onClick={() => setOpen((v) => !v)}>
        <span className={s.groupLabel} style={{ padding: 0 }}>
          Showing
        </span>
        <span>{label}</span>
      </button>
      {open ? (
        <div className={s.menu} role="menu" aria-label="Showing">
          <button type="button" role="menuitemradio" aria-checked={current === null} className={s.menuItem} onClick={() => choose("")}>
            All countries
          </button>
          {countries.map((c) => (
            <button key={c.code} type="button" role="menuitemradio" aria-checked={current === c.code} className={s.menuItem} onClick={() => choose(c.code)}>
              {c.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SectionCrumb() {
  const pathname = usePathname() ?? "";
  const sec = sectionFor(pathname);
  if (!sec) return <span />;
  const atRoot = pathname === sec.href;
  return (
    <nav aria-label="Breadcrumb" className={s.crumb} style={{ color: "var(--muted)" }}>
      {atRoot ? (
        <span aria-current="page" style={{ color: "var(--ink)", fontWeight: 500 }}>
          {sec.label}
        </span>
      ) : (
        <Link href={sec.href} style={{ color: "var(--muted)", textDecoration: "none" }}>
          {sec.label}
          <LinkPending />
        </Link>
      )}
    </nav>
  );
}

/** Content column that moves over while the Researcher panel is docked open (never covers the page). */
export function ContentColumn({ children }: { children: ReactNode }) {
  const panel = useAssistantPanel();
  return (
    <div className={s.main} style={panel.docked && panel.open ? { marginRight: `calc(${panel.width} + 2 * var(--s2))` } : undefined}>
      {children}
    </div>
  );
}

