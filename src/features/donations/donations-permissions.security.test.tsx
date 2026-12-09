import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  runtime: vi.fn(),
  cookie: vi.fn(),
  projects: vi.fn(),
  summary: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/core/api/server-api-client", () => ({ serverApiClient: {} }));
vi.mock("@/server/auth-bff/runtime", () => ({
  getAuthBffRuntime: mocks.runtime,
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: mocks.cookie }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@/features/donations/application/donations.service", () => ({
  donationsReadService: { projects: mocks.projects, summary: mocks.summary },
}));

import { createServerApiClient } from "@/core/api/server-api-client.core";
import { apiSuccess } from "@/core/api/api-response";
import {
  hasDashboardPermission,
  canAccessDashboardRoute,
} from "@/core/authorization/dashboard-access";
import { dashboardModuleByPermission } from "@/core/authorization/dashboard-modules";
import {
  type AdminRole,
  type DashboardPermission,
} from "@/features/auth/domain/auth.contracts";
import {
  donationsPermissionLabels,
  donationsAdditionalPermissions,
} from "@/features/auth/domain/donations-permissions";
import { BackendAuthRepository } from "@/features/auth/infrastructure/backend-auth.repository";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";
import { loadServerAuthState } from "@/server/dal/server-auth-state.core";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import {
  editSupervisorSchema,
  normalizePermissions,
  supervisorSchema,
} from "@/features/supervisors/supervisors.contracts";
import { SupervisorModulePicker } from "@/features/supervisors/components/supervisor-module-picker";
import { grantModule, supervisorModules } from "@/features/supervisors/supervisor-modules";
import { allModulesOn } from "@/core/config/dashboard-module-keys";
import OverviewPage from "@/app/(protected)/dashboard/donations/page";
import ProjectsPage from "@/app/(protected)/dashboard/donations/projects/page";

const backendActor = {
  id: "23",
  name: "Dashboard actor",
  email: "actor@example.test",
  role: "editor",
  is_active: true,
  dashboard_permissions: [] as string[],
};
const allGrants = Object.keys(
  donationsPermissionLabels,
) as DashboardPermission[];
function repositoryFor(actor: unknown = backendActor, status = 200) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async () =>
    Response.json(
      {
        actor,
        message: "Synthetic",
        token: "synthetic-session",
        token_type: "Bearer",
      },
      { status },
    ),
  );
  const repository = new BackendAuthRepository(
    createServerApiClient({
      baseUrl: () => "https://synthetic.test/api",
      fetch,
      normalizeApiBase: true,
    }),
  );
  mocks.runtime.mockReturnValue({
    ok: true,
    dependencies: { authRepository: repository },
  });
  return { repository, fetch };
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cookie.mockReturnValue({ value: "synthetic-session" });
  mocks.summary.mockResolvedValue(
    apiSuccess({
      data: {
        total: 0,
        lifecycle: {
          draft: 0,
          published: 0,
          paused: 0,
          closed: 0,
          archived: 0,
        },
        campaigns: {
          active: 0,
          funded: 0,
          expired: 0,
          closed: 0,
          upcoming: 0,
          reserved: 0,
          unavailable: 0,
        },
      },
    }),
  );
  mocks.projects.mockResolvedValue(
    apiSuccess({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 1, total: 0 },
    }),
  );
});

describe("Source-defined Donations permission recognition", () => {
  it.each(allGrants)(
    "retains known grant %s in login and session metadata",
    async (permission) => {
      const { repository } = repositoryFor({
        ...backendActor,
        dashboard_permissions: [permission],
      });
      const login = await repository.login({
        identity: backendActor.email,
        password: "synthetic",
      });
      const session = await repository.getCurrentAdmin("synthetic-session");
      expect(login.admin.dashboardPermissions).toEqual([permission]);
      expect(session).toEqual(login.admin);
      expect(login.admin).not.toHaveProperty("token");
    },
  );
  it.each(["editor", "author", "reviewer"] as const)(
    "keeps mixed grants explicit for %s",
    async (role) => {
      const { repository } = repositoryFor({
        ...backendActor,
        role,
        dashboard_permissions: allGrants,
      });
      const actor = await repository.getCurrentAdmin("synthetic-session");
      expect(actor.dashboardPermissions).toEqual(allGrants);
      expect(getDashboardNavigation(actor).map((item) => item.id)).toEqual([
        "donations",
      ]);
      expect(canAccessDashboardRoute(actor, "/dashboard/supervisors")).toBe(
        false,
      );
    },
  );
  it.each([
    "donations.reports.view",
    "donations.reconciliation.resolve",
    "donations.*",
    "unknown.manage",
  ])("discards unrecognized %s without granting access", async (permission) => {
    const { repository } = repositoryFor({
      ...backendActor,
      dashboard_permissions: [permission],
    });
    const actor = await repository.getCurrentAdmin("synthetic");
    const login = await repository.login({
      identity: backendActor.email,
      password: "synthetic",
    });
    expect(actor.dashboardPermissions).toEqual([]);
    expect(login.admin.dashboardPermissions).toEqual([]);
    expect(canAccessDashboardRoute(actor, "/dashboard/donations/records")).toBe(
      false,
    );
    expect(
      canAccessDashboardRoute(actor, "/dashboard/donations/projects"),
    ).toBe(false);
    expect(
      getDashboardNavigation(actor).some((item) => item.id === "donations"),
    ).toBe(false);
  });
  it("marks unimplemented grants backend-only with no route or navigation label", () => {
    for (const permission of donationsAdditionalPermissions.filter(
      (permission) =>
        !permission.startsWith("donations.categories.") &&
        permission !== "donations.projects.manage" &&
        permission !== "donations.donors.view" &&
        permission !== "donations.donations.view",
    )) {
      expect(dashboardModuleByPermission[permission]).toMatchObject({
        integration: "backend-only",
        delegation: "delegated",
      });
      expect(dashboardModuleByPermission[permission].route).toBeUndefined();
      expect(
        dashboardModuleByPermission[permission].navigationLabel,
      ).toBeUndefined();
    }
  });
});

describe("Real auth adapter, DAL guard and Donations route composition", () => {
  const cases: Array<{
    name: string;
    grants: DashboardPermission[];
    allowed: boolean;
  }> = [
    {
      name: "project viewer",
      grants: ["donations.projects.view"],
      allowed: true,
    },
    {
      name: "category viewer",
      grants: ["donations.categories.view"],
      allowed: false,
    },
    {
      name: "project manager without view",
      grants: ["donations.projects.manage"],
      allowed: false,
    },
    {
      name: "category manager without view",
      grants: ["donations.categories.manage"],
      allowed: false,
    },
    {
      name: "all backend-only grants",
      grants: donationsAdditionalPermissions.filter(
        (permission) =>
          !permission.startsWith("donations.categories.") &&
          permission !== "donations.projects.manage" &&
          permission !== "donations.donors.view" &&
          permission !== "donations.donations.view",
      ),
      allowed: false,
    },
    {
      name: "mixed valid grants with project view",
      grants: allGrants,
      allowed: true,
    },
    { name: "no Donations grants", grants: ["dashboard.view"], allowed: false },
  ];
  it.each(cases)(
    "parses $name while preserving menu, route and data-read authority",
    async ({ grants, allowed }) => {
      const { repository } = repositoryFor({
        ...backendActor,
        dashboard_permissions: grants,
      });
      const actor = await repository.getCurrentAdmin("synthetic-session");
      expect(canAccessDashboardRoute(actor, "/dashboard/donations")).toBe(
        allowed,
      );
      expect(
        canAccessDashboardRoute(actor, "/dashboard/donations/projects"),
      ).toBe(allowed);
      expect(
        getDashboardNavigation(actor).some((item) => item.id === "donations"),
      ).toBe(allowed || grants.includes("donations.categories.view"));
      for (const route of [
        () => OverviewPage(),
        () => ProjectsPage({ searchParams: Promise.resolve({}) }),
      ]) {
        mocks.projects.mockClear();
        if (allowed) {
          expect(await route()).toBeTruthy();
          expect(mocks.projects).toHaveBeenCalled();
        } else {
          await expect(route()).rejects.toThrow(
            "redirect:/dashboard/no-access",
          );
          expect(mocks.projects).not.toHaveBeenCalled();
        }
      }
      expect(hasDashboardPermission(actor, "donations.categories.view")).toBe(
        grants.includes("donations.categories.view"),
      );
      expect(hasDashboardPermission(actor, "donations.projects.view")).toBe(
        grants.includes("donations.projects.view"),
      );
    },
  );
  it("preserves ordinary active admin access and existing navigation without synthesizing grants", async () => {
    const { repository } = repositoryFor({ ...backendActor, role: "admin" });
    const actor = await repository.getCurrentAdmin("synthetic");
    expect(actor.dashboardPermissions).toEqual([]);
    expect(await requireDashboardPermission("donations.projects.view")).toEqual(
      actor,
    );
    const navigation = getDashboardNavigation(actor);
    for (const id of ["donations", "articles", "reports", "supervisors"])
      expect(navigation.some((item) => item.id === id)).toBe(true);
    expect(
      hasDashboardPermission(actor, "donations.reconciliation.decide"),
    ).toBe(false);
    expect(
      hasDashboardPermission(
        { ...actor, dashboardPermissions: ["donations.reconciliation.decide"] },
        "donations.reconciliation.decide",
      ),
    ).toBe(true);
  });
  it.each([
    { is_active: false },
    { role: "super_admin" },
    { role: "donor" },
    { role: "manager" },
  ])("fails closed for invalid actor %j", async (override) => {
    const { repository } = repositoryFor({
      ...backendActor,
      ...override,
      dashboard_permissions: allGrants,
    });
    await expect(
      repository.login({ identity: backendActor.email, password: "synthetic" }),
    ).rejects.toMatchObject({ code: "INVALID_BACKEND_RESPONSE" });
    for (const route of [
      () => OverviewPage(),
      () => ProjectsPage({ searchParams: Promise.resolve({}) }),
    ])
      await expect(route()).rejects.toThrow(
        "Authentication is temporarily unavailable.",
      );
    expect(mocks.projects).not.toHaveBeenCalled();
  });
  it("does not look up an absent session or read Donations data", async () => {
    const { fetch, repository } = repositoryFor();
    mocks.cookie.mockReturnValue(undefined);
    expect(await loadServerAuthState(undefined, repository)).toMatchObject({
      status: "unauthenticated",
      reason: "missing",
    });
    await expect(OverviewPage()).rejects.toThrow("redirect:/login");
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.projects).not.toHaveBeenCalled();
  });
  it.each([401, 403])(
    "uses the established invalid-session flow for /me status %i",
    async (status) => {
      const { repository } = repositoryFor(backendActor, status);
      expect(await loadServerAuthState("expired", repository)).toMatchObject({
        status: "unauthenticated",
        reason: status === 401 ? "invalid" : "forbidden",
      });
      await expect(OverviewPage()).rejects.toThrow("redirect:/login");
      expect(mocks.projects).not.toHaveBeenCalled();
    },
  );
});

describe("Supervisor metadata and preset safety", () => {
  it("retains exact known grants through supervisor reads and edits, including role changes", () => {
    expect(
      supervisorSchema.parse({
        ...backendActor,
        dashboard_permissions: allGrants,
      }).dashboard_permissions,
    ).toEqual(allGrants);
    for (const role of [
      "admin",
      "editor",
      "author",
      "reviewer",
    ] as AdminRole[]) {
      const input = {
        name: backendActor.name,
        email: backendActor.email,
        role,
        is_active: true,
        dashboard_permissions: allGrants,
      };
      expect(editSupervisorSchema.parse(input).dashboard_permissions).toEqual(
        allGrants,
      );
    }
    expect(normalizePermissions([...allGrants, allGrants[0]!])).toEqual(
      allGrants,
    );
  });
  it("keeps the explicit reconciliation grants out of the donations module bundle", () => {
    const donations = supervisorModules.find((item) => item.id === "donations");
    const granted = grantModule([], donations!);
    expect(granted).not.toContain("donations.reconciliation.decide");
    expect(granted).not.toContain("donations.reconciliation.execute");
    expect(granted).toContain("donations.projects.view");
  });
  it("shows the explicit grants as separate, unchecked choices under the chosen donations module", () => {
    const donations = supervisorModules.find((item) => item.id === "donations");
    const html = renderToStaticMarkup(
      <SupervisorModulePicker
        states={allModulesOn}
        value={grantModule([], donations!)}
        onChange={() => {}}
      />,
    );
    expect(html).toContain("منح صريح");
    expect(html).toContain("قرارات مطابقة التبرعات");
    expect(html).toContain("تنفيذ تسوية التبرع");
    const advanced = html.slice(html.indexOf("<fieldset"));
    expect(advanced).not.toContain("checked=");
  });
});
