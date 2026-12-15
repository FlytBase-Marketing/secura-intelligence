import { SETTINGS_WORDS as S } from "@/shared/ui/words";

/** Icon names per item (Blade icons, resolved in settings-nav.tsx so this file stays free of React). */
export type SettingsIconName = "profile" | "members" | "sources" | "imports" | "dataSources" | "scoring" | "rankLists" | "ai" | "logs" | "prompts" | "skills" | "monitoring" | "integrations" | "audit" | "jobs" | "rules" | "otherPages" | "compliance";

/** Settings sub-navigation (ux-audit § 3.12): groups in order, one page per item. */
export const SETTINGS_NAV = [
  { group: S.groups.account, items: [{ href: "/settings/profile", icon: "profile" as SettingsIconName, label: S.profile.title }] },
  { group: S.groups.workspace, items: [{ href: "/settings/members", icon: "members" as SettingsIconName, label: S.members.title }] },
  {
    group: S.groups.data,
    items: [
      { href: "/settings/sources", icon: "sources" as SettingsIconName, label: "Research sources" }, // V7-7 (board V7_SetSources)
      { href: "/settings/imports", icon: "imports" as SettingsIconName, label: S.imports.title },
      { href: "/settings/data-sources", icon: "dataSources" as SettingsIconName, label: S.dataSources.title },
      { href: "/settings/scoring", icon: "scoring" as SettingsIconName, label: S.scoring.title },
      { href: "/settings/rank-lists", icon: "rankLists" as SettingsIconName, label: S.rankLists.title },
    ],
  },
  {
    group: S.groups.ai,
    items: [
      { href: "/settings/ai", icon: "ai" as SettingsIconName, label: "AI agent" }, // V7-7 (board V7_Settings)
      { href: "/settings/ai/features", icon: "ai" as SettingsIconName, label: S.ai.title },
      { href: "/settings/ai/logs", icon: "logs" as SettingsIconName, label: S.logs.title },
      { href: "/settings/ai/prompts", icon: "prompts" as SettingsIconName, label: S.prompts.title },
      { href: "/settings/ai/skills", icon: "skills" as SettingsIconName, label: S.skills.title },
      { href: "/settings/ai/monitoring", icon: "monitoring" as SettingsIconName, label: S.monitoring.title },
    ],
  },
  {
    group: S.groups.integrations,
    items: [
      { href: "/settings/integrations", icon: "integrations" as SettingsIconName, label: S.integrations.title },
      { href: "/settings/api-keys", icon: "integrations" as SettingsIconName, label: S.apiKeys.title }, // S-local-111: MCP server keys
      { href: "/settings/email", icon: "integrations" as SettingsIconName, label: "Email" }, // decision 32: each person's Gmail
    ],
  },
  {
    group: S.groups.admin,
    items: [
      { href: "/settings/audit", icon: "audit" as SettingsIconName, label: S.auditLog.title },
      { href: "/settings/jobs", icon: "jobs" as SettingsIconName, label: S.jobs.title },
      { href: "/settings/rules", icon: "rules" as SettingsIconName, label: S.ruleVersions.title },
      { href: "/settings/compliance", icon: "compliance" as SettingsIconName, label: "GDPR sign-off" },
      { href: "/settings/other-pages", icon: "otherPages" as SettingsIconName, label: "Other pages" },
    ],
  },
] as const;

const ALL = SETTINGS_NAV.flatMap((g) => g.items.map((i) => i.href));

/** The nav item for a path: the longest href the path starts with (so /settings/ai/logs is Logs, not AI features). */
export function activeSettingsHref(pathname: string | null): string | null {
  if (!pathname) return null;
  return ALL.filter((h) => pathname === h || pathname.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0] ?? null;
}
