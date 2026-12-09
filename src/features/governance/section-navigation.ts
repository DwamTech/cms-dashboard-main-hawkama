import type { NavigationItem } from "@/shared/components/layout/admin-shell";
import type { GovernancePage } from "./contracts";

export function withSectionPages(
  items: NavigationItem[],
  pages: { programs: GovernancePage[]; publications: GovernancePage[] },
  touristMecca: boolean,
): NavigationItem[] {
  return items.map((item) => {
    const section = item.href === "/dashboard/programs" ? "programs" : item.href === "/dashboard/library" ? "publications" : null;
    if (!section) return item;
    const base = "/dashboard/" + section;
    const list = section === "programs" && !touristMecca ? base + "/pages" : base;
    return {
      ...item,
      children: [
        ...(item.children ?? []),
        { id: section + "-pages", href: list, label: "صفحات " + (section === "programs" ? "البرامج" : "الإصدارات") },
        { id: section + "-create-page", href: base + "/pages/new", label: "إنشاء صفحة" },
        ...(section === "programs" && touristMecca ? [{ id: "programs-materials", href: base + "/materials", label: "صور سلايدر البرامج" }] : []),
        ...pages[section].map((page) => ({ id: section + "-page-" + page.id, href: base + "/pages/" + page.id, label: page.title + (page.is_published ? "" : " (مسودة)") })),
      ],
    };
  });
}
