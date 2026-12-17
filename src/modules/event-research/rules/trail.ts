/**
 * The breadcrumb trail of Event research (owner, 17 Dec 2026): "the breadcrumbs should help me remember where I have
 * come from". A view (List view, Venn diagram, Master sheet) starts the trail; each page opened from it is added;
 * opening a page already on the trail cuts the trail back to it. Kept in the tab's sessionStorage.
 */
export type Crumb = { label: string; href: string };

const MAX = 6;
const pathOf = (href: string) => href.split(/[?#]/)[0] ?? href;

export function nextTrail(prev: readonly Crumb[], here: Crumb, kind: "view" | "page", fallbackView: Crumb): Crumb[] {
  if (kind === "view") return [here];
  const base = prev.length > 0 ? [...prev] : [fallbackView];
  const at = base.findIndex((c, i) => i > 0 && pathOf(c.href) === pathOf(here.href));
  const trail = at > 0 ? [...base.slice(0, at), here] : [...base, here];
  return trail.length > MAX ? [trail[0] as Crumb, ...trail.slice(trail.length - (MAX - 1))] : trail;
}

/** Reads a stored trail, keeping only well-formed crumbs on this section's paths. */
export function readTrail(raw: string | null, base: string): Crumb[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter(
      (c): c is Crumb => typeof c === "object" && c !== null && typeof (c as Crumb).label === "string" && typeof (c as Crumb).href === "string" && (c as Crumb).href.startsWith(base),
    );
  } catch {
    return [];
  }
}
