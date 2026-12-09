import type { NavigationItem } from "@/shared/components/layout/admin-shell";
import type { GovernancePage } from "./contracts";

export function withGovernancePages(
  items: NavigationItem[],
  pages: GovernancePage[],
): NavigationItem[] {
  return items.map((item) =>
    item.href === "/dashboard/governance"
      ? {
          ...item,
          children: [
            {
              id: "governance-overview",
              label: "كل الصفحات",
              href: "/dashboard/governance",
            },
            {
              id: "governance-create",
              label: "إنشاء صفحة",
              href: "/dashboard/governance/pages/new",
            },
            ...pages.map((page) => ({
              id: `governance-page-${page.id}`,
              label: `${page.title}${page.is_published ? "" : " (مسودة)"}`,
              href: `/dashboard/governance/pages/${page.id}`,
            })),
          ],
        }
      : {
          ...item,
          ...(item.children
            ? { children: withGovernancePages(item.children, pages) }
            : {}),
        },
  );
}
