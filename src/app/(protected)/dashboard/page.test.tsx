import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import { allModulesOn } from "@/core/config/dashboard-module-keys";
import { DashboardLandingView } from "./_components/dashboard-landing-view";
import { DashboardHomeRequests } from "./_components/dashboard-home-requests";
import DashboardPage from "./page";

const fixture = vi.hoisted(() => ({
  actor: undefined as AdminSummary | undefined,
  modules: {} as typeof allModulesOn,
  supportReports: false,
  overview: vi.fn(),
  feedback: vi.fn(),
  views: vi.fn(),
  viewModules: ["articles"] as string[],
}));
vi.mock("@/features/support-requests/support-management.server", () => ({
  getSupportManagement: async () => ({ reports: fixture.supportReports }),
}));
vi.mock("@/server/dal/app-auth-guards", () => ({
  requireAdmin: async () => fixture.actor,
}));
vi.mock("@/server/modules/module-flags", () => ({
  resolveModuleFlags: (modules: unknown) => modules,
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));
vi.mock("@/server/modules/dashboard-modules", () => ({
  refreshDashboardModules: async () => fixture.modules,
}));
vi.mock("@/features/reports/application/reports.service", () => ({
  getReportsOverview: fixture.overview,
  getModuleReport: fixture.feedback,
  getDashboardContentViews: fixture.views,
  getEnabledContentViewModuleKeys: () => fixture.viewModules,
}));

beforeEach(() => {
  fixture.actor = {
    id: "1",
    name: "Synthetic",
    email: "synthetic@example.test",
    role: "admin",
    isActive: true,
    dashboardPermissions: [],
  };
  fixture.modules = { ...allModulesOn };
  fixture.supportReports = false;
  fixture.viewModules = ["articles"];
  for (const fn of [fixture.overview, fixture.feedback, fixture.views])
    fn.mockReset().mockResolvedValue({ success: false });
});

async function page() {
  const root = await DashboardPage();
  return (
    root.props as {
      children: ReactElement<{
        insights: unknown;
        contentViews: unknown;
        afterQuick: ReactElement<{ supportReportsAvailable: boolean }>;
      }>;
    }
  ).children;
}

describe("shared homepage server orchestration", () => {
  it.each([false, true])(
    "composes the shared home with Backend report capability %s",
    async (reports) => {
      fixture.supportReports = reports;
      const result = await page();
      expect(result.type).toBe(DashboardLandingView);
      expect(result.props.afterQuick.type).toBe(DashboardHomeRequests);
      expect(result.props.afterQuick.props.supportReportsAvailable).toBe(
        reports,
      );
    },
  );

  it("does not fetch disabled module data", async () => {
    fixture.modules = { ...allModulesOn, feedback: false };
    fixture.viewModules = [];
    await page();
    expect(fixture.feedback).not.toHaveBeenCalled();
    expect(fixture.views).not.toHaveBeenCalled();
  });

  it("honors report and feedback permissions for delegated roles", async () => {
    fixture.actor = {
      ...fixture.actor!,
      role: "editor",
      dashboardPermissions: ["dashboard.view", "support_requests.manage"],
    };
    const result = await page();
    expect(fixture.overview).not.toHaveBeenCalled();
    expect(fixture.feedback).not.toHaveBeenCalled();
    expect(result.props.insights).toBeNull();
    fixture.actor.dashboardPermissions = ["dashboard.view", "reports.view"];
    await page();
    expect(fixture.overview).toHaveBeenCalledOnce();
    expect(fixture.feedback).not.toHaveBeenCalled();
  });

  it("keeps unavailable analytics absent while preserving the shared home", async () => {
    const result = await page();
    expect(result.props.insights).toBeNull();
    expect(result.props.contentViews).toBeNull();
    expect(result.props.afterQuick.type).toBe(DashboardHomeRequests);
    expect(result.props.afterQuick.props.supportReportsAvailable).toBe(false);
  });
});

describe("an account without the dashboard home permission", () => {
  const supervisor = (permissions: AdminSummary["dashboardPermissions"]) => ({
    id: "9",
    name: "Supervisor",
    email: "supervisor@example.test",
    role: "editor" as const,
    isActive: true as const,
    dashboardPermissions: permissions,
  });

  it("is sent to its own first module instead of a dead end", async () => {
    fixture.actor = supervisor(["articles.manage"]);
    await expect(DashboardPage()).rejects.toThrow(
      "REDIRECT:/dashboard/articles",
    );
  });

  it("follows the menu order and skips modules that are switched off", async () => {
    fixture.actor = supervisor(["articles.manage", "gallery.manage"]);
    fixture.modules = { ...allModulesOn, articles: false };
    await expect(DashboardPage()).rejects.toThrow(
      "REDIRECT:/dashboard/gallery-media",
    );
  });

  it("only shows «no access» when it owns no available page at all", async () => {
    fixture.actor = supervisor([]);
    await expect(DashboardPage()).rejects.toThrow(
      "REDIRECT:/dashboard/no-access",
    );
    fixture.actor = supervisor(["comments.manage"]);
    fixture.modules = { ...allModulesOn, comments: false };
    await expect(DashboardPage()).rejects.toThrow(
      "REDIRECT:/dashboard/no-access",
    );
  });

  it("with the home permission it renders the home as before", async () => {
    fixture.actor = supervisor(["dashboard.view", "articles.manage"]);
    await expect(page()).resolves.toBeTruthy();
  });
});
