import { describe, expect, it } from "vitest";

import { dashboardModuleByPermission } from "@/core/authorization/dashboard-modules";
import { canAccessDashboardRoute } from "@/core/authorization/dashboard-access";
import {
  allModulesOn,
  dashboardModuleKeys,
  type DashboardModuleStates,
} from "@/core/config/dashboard-module-keys";
import type { DashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import {
  dashboardPermissions,
  type AdminSummary,
  type DashboardPermission,
} from "@/features/auth/domain/auth.contracts";
import {
  availableSupervisorModules,
  basePermissions,
  blockedNewGrants,
  dormantModules,
  grantModule,
  moduleGrantState,
  nonDelegablePermissions,
  previewNavigationLabels,
  revokeModule,
  supervisorModules,
  withBaseAccess,
} from "./supervisor-modules";

const off = (...keys: string[]): DashboardModuleStates =>
  ({
    ...allModulesOn,
    ...Object.fromEntries(keys.map((key) => [key, false])),
  }) as DashboardModuleStates;
const noneOn = Object.fromEntries(
  dashboardModuleKeys.map((key) => [key, false]),
) as unknown as DashboardModuleStates;
const flagsOf = (states: DashboardModuleStates) =>
  states as unknown as DashboardModuleFlags;
const moduleById = (id: string) => {
  const found = supervisorModules.find((item) => item.id === id);
  if (!found) throw new Error(`unknown module ${id}`);
  return found;
};
const actor = (permissions: readonly DashboardPermission[]): AdminSummary => ({
  id: "1",
  name: "x",
  email: "x@example.test",
  role: "editor",
  isActive: true,
  dashboardPermissions: permissions,
});

describe("the module catalog covers every permission exactly once", () => {
  const advanced = supervisorModules.flatMap(
    (item) => item.advanced?.map((extra) => extra.permission) ?? [],
  );
  const covered = new Set<DashboardPermission>([
    ...basePermissions,
    ...nonDelegablePermissions,
    ...advanced,
    ...supervisorModules.flatMap((item) => item.permissions),
  ]);

  it("leaves no permission outside a module, the base access or the administrator-only set", () => {
    expect(
      dashboardPermissions.filter((permission) => !covered.has(permission)),
    ).toEqual([]);
  });

  it("never lists the same permission in two modules", () => {
    const seen = new Map<DashboardPermission, string>();
    for (const item of supervisorModules)
      for (const permission of item.permissions) {
        expect(seen.get(permission), permission).toBeUndefined();
        seen.set(permission, item.id);
      }
  });

  it("each module's primary permission is part of its bundle and a real permission", () => {
    for (const item of supervisorModules) {
      expect(item.permissions).toContain(item.primary);
      for (const permission of item.permissions)
        expect(dashboardPermissions).toContain(permission);
    }
  });

  it("never offers administrator-only or deferred permissions", () => {
    expect(nonDelegablePermissions).toEqual(
      expect.arrayContaining(["supervisors.manage", "seo.manage"]),
    );
    for (const item of supervisorModules)
      for (const permission of item.permissions)
        expect(dashboardModuleByPermission[permission].delegation).toBe(
          "delegated",
        );
  });

  it("keeps the explicit reconciliation grants out of the bundle, as separate advanced choices", () => {
    const donations = moduleById("donations");
    expect(donations.permissions).not.toContain(
      "donations.reconciliation.decide",
    );
    expect(donations.advanced?.map((extra) => extra.permission)).toEqual([
      "donations.reconciliation.decide",
      "donations.reconciliation.execute",
    ]);
  });
});

describe("only switched-on modules are offered", () => {
  it("offers a module while any of its developer switches is on", () => {
    expect(
      availableSupervisorModules(off("articles")).map((m) => m.id),
    ).not.toContain("articles");
    expect(availableSupervisorModules(allModulesOn).map((m) => m.id)).toContain(
      "articles",
    );
    // visuals: either «المرئيات» or «الفيديوهات العلمية» is enough
    expect(
      availableSupervisorModules(off("legacyVisuals")).map((m) => m.id),
    ).toContain("visuals");
    expect(
      availableSupervisorModules(off("legacyVisuals", "scientificVideos")).map(
        (m) => m.id,
      ),
    ).not.toContain("visuals");
  });

  it("always offers the core modules, and nothing else when everything is off", () => {
    expect(
      availableSupervisorModules(noneOn)
        .map((m) => m.id)
        .sort(),
    ).toEqual(["reports", "settings", "support"].sort());
  });

  it("names a shared module after what is actually enabled", () => {
    const books = moduleById("books");
    expect(books.label(allModulesOn)).toContain("الحوكمة");
    expect(books.label(off("governance", "programs"))).not.toContain("الحوكمة");
    expect(books.label(off("governance", "programs"))).not.toContain("البرامج");
  });
});

describe("granting and revoking", () => {
  it("granting sets the whole bundle, revoking removes it, other grants stay", () => {
    const pages = moduleById("pages");
    const granted = grantModule(["articles.manage"], pages);
    expect(moduleGrantState(pages, granted)).toBe("full");
    expect(granted).toContain("articles.manage");
    expect(moduleGrantState(pages, revokeModule(granted, pages))).toBe("none");
    expect(revokeModule(granted, pages)).toEqual(["articles.manage"]);
  });

  it("reports partial grants of older accounts and completes them on grant", () => {
    const pages = moduleById("pages");
    expect(moduleGrantState(pages, ["pages.view"])).toBe("partial");
    expect(moduleGrantState(pages, grantModule(["pages.view"], pages))).toBe(
      "full",
    );
  });

  it("revoking a module also removes its advanced grants", () => {
    const donations = moduleById("donations");
    const withExtra = [
      ...grantModule([], donations),
      "donations.reconciliation.decide" as const,
    ];
    expect(revokeModule(withExtra, donations)).toEqual([]);
  });

  it("every account keeps the base access", () => {
    expect(withBaseAccess([])).toEqual(["dashboard.view"]);
    expect(withBaseAccess(["articles.manage", "dashboard.view"])).toEqual([
      "dashboard.view",
      "articles.manage",
    ]);
  });
});

describe("dormant grants and the server rule", () => {
  it("lists modules the account still holds although they were switched off", () => {
    const permissions = grantModule(
      grantModule([], moduleById("articles")),
      moduleById("comments"),
    );
    expect(dormantModules(permissions, allModulesOn)).toEqual([]);
    expect(
      dormantModules(permissions, off("comments")).map((m) => m.id),
    ).toEqual(["comments"]);
  });

  it("rejects new grants of a switched-off module but never touches stored ones", () => {
    const states = off("comments");
    expect(
      blockedNewGrants(["dashboard.view", "comments.manage"], [], states),
    ).toEqual(["comments.manage"]);
    expect(
      blockedNewGrants(
        ["dashboard.view", "comments.manage"],
        ["comments.manage"],
        states,
      ),
    ).toEqual([]);
    expect(
      blockedNewGrants(["dashboard.view", "articles.manage"], [], states),
    ).toEqual([]);
  });
});

describe("what the supervisor will see is computed by the real navigation", () => {
  it("shows only the home page with the base access alone", () => {
    const labels = previewNavigationLabels(
      "editor",
      withBaseAccess([]),
      flagsOf(allModulesOn),
      allModulesOn,
    );
    expect(labels).toHaveLength(1);
  });

  // «الأقسام» has no sidebar entry by design: it opens from the home quick links.
  const quickLinkOnly = new Set(["sections"]);

  it("granting any available module adds a page, and the page is reachable", () => {
    for (const item of availableSupervisorModules(allModulesOn)) {
      const permissions = withBaseAccess(grantModule([], item));
      const labels = previewNavigationLabels(
        "editor",
        permissions,
        flagsOf(allModulesOn),
        allModulesOn,
      );
      if (!quickLinkOnly.has(item.id))
        expect(labels.length, item.id).toBeGreaterThan(1);
      const route = dashboardModuleByPermission[item.primary].route;
      if (route)
        expect(
          canAccessDashboardRoute(actor(permissions), route),
          item.id,
        ).toBe(true);
    }
  });

  it("a switched-off module adds no page even when the grant is stored", () => {
    const permissions = withBaseAccess(grantModule([], moduleById("comments")));
    const states = off("comments");
    expect(
      previewNavigationLabels("editor", permissions, flagsOf(states), states),
    ).toHaveLength(1);
  });

  it("modules do not leak each other's pages", () => {
    const articles = previewNavigationLabels(
      "editor",
      withBaseAccess(grantModule([], moduleById("articles"))),
      flagsOf(allModulesOn),
      allModulesOn,
    );
    const comments = previewNavigationLabels(
      "editor",
      withBaseAccess(grantModule([], moduleById("comments"))),
      flagsOf(allModulesOn),
      allModulesOn,
    );
    expect(articles.filter((label) => comments.includes(label)).length).toBe(1); // only the home page
  });
});
