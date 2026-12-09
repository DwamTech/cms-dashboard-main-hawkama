import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { disabledDashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import { getCurrentNavigationItemId } from "./admin-navigation.helpers";
import { AdminSidebarView } from "./admin-sidebar";
import { getDashboardNavigation } from "./dashboard-navigation";

const admin = {
  id: "1",
  name: "Admin",
  email: "admin@example.com",
  role: "admin" as const,
  isActive: true as const,
  dashboardPermissions: [] as const,
};
const navigation = getDashboardNavigation(
  admin,
  disabledDashboardModuleFlags,
  {},
  { individual: true, institutional: true },
);
const supportGroup = navigation.find(
  (item) => item.href === "/dashboard/support-requests",
);
const individual = supportGroup?.children?.find((c) =>
  c.href.endsWith("/individual"),
);
const institutional = supportGroup?.children?.find((c) =>
  c.href.endsWith("/institutional"),
);

const view = (pathname: string) =>
  renderToStaticMarkup(
    <AdminSidebarView
      navigation={navigation}
      pathname={pathname}
      collapsed={false}
      onCollapsedChange={vi.fn()}
      onLogout={vi.fn()}
    />,
  );
/** Every <a ...> sidebar link under the support group, with its href and whether it carries the active class. */
const supportLinks = (markup: string) =>
  [...markup.matchAll(/<a ([^>]*)>/g)]
    .map((m) => m[1] ?? "")
    .filter((attrs) =>
      /href="\/dashboard\/support-requests\/(individual|institutional)"/.test(
        attrs,
      ),
    )
    .map((attrs) => ({
      href: /href="([^"]+)"/.exec(attrs)?.[1],
      active:
        /class="[^"]*\bactive\b/i.test(attrs) ||
        /class="[^"]*_active_/.test(attrs),
      current: attrs.includes('aria-current="page"'),
    }));

describe("sidebar active state for the support list and detail pages", () => {
  it("exposes both children with their own ids", () => {
    expect(individual?.label).toBe("إدارة دعم الأفراد");
    expect(institutional?.label).toBe("إدارة دعم المؤسسات");
    expect(individual?.id).not.toBe(institutional?.id);
  });
  it.each([
    ["/dashboard/support-requests/individual", "individual"],
    ["/dashboard/support-requests/individual/42", "individual"],
    ["/dashboard/support-requests/institutional", "institutional"],
    ["/dashboard/support-requests/institutional/42", "institutional"],
  ] as const)(
    "%s marks only the matching child as the current item",
    (path, which) => {
      const expected = which === "individual" ? individual : institutional;
      const other = which === "individual" ? institutional : individual;
      expect(getCurrentNavigationItemId(navigation, path)).toBe(expected?.id);
      expect(getCurrentNavigationItemId(navigation, path)).not.toBe(other?.id);
      const links = supportLinks(view(path));
      expect(links).toHaveLength(2);
      expect(links.filter((l) => l.active).map((l) => l.href)).toEqual([
        expected?.href,
      ]);
      expect(links.find((l) => l.href === other?.href)?.active).toBe(false);
      expect(links.find((l) => l.href === other?.href)?.current).toBe(false);
    },
  );
  it("the module root is not attributed to the institutional child, and unrelated pages mark neither", () => {
    expect(
      getCurrentNavigationItemId(
        navigation,
        "/dashboard/support-requests/institutional",
      ),
    ).not.toBe(individual?.id);
    for (const path of ["/dashboard/feedback", "/dashboard"]) {
      expect(supportLinks(view(path)).some((l) => l.active)).toBe(false);
    }
  });
  it("only shows the child the administrator is allowed to see (visibility rules unchanged)", () => {
    const onlyInstitutional = getDashboardNavigation(
      admin,
      disabledDashboardModuleFlags,
      {},
      { individual: false, institutional: true },
    );
    const children =
      onlyInstitutional.find((i) => i.href === "/dashboard/support-requests")
        ?.children ?? [];
    expect(children.map((c) => c.href)).toEqual([
      "/dashboard/support-requests/institutional",
    ]);
  });
  it("the visual cue cannot suggest a wrong active item: neutral rail, accent marker only on the active child", () => {
    const css = readFileSync(
      new URL("./admin-sidebar.module.css", import.meta.url),
      "utf8",
    );
    const rail = /\.nestedList::before\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rail).not.toContain("--color-accent"); // no bright accent gradient beside the first child
    expect(rail).not.toContain("linear-gradient");
    expect(css).toMatch(/\.nested\.active::before\s*\{[^}]*--color-accent/);
  });
});
