import { describe, expect, it, vi, beforeEach } from "vitest";
const mocks = vi.hoisted(() => ({
  guard: vi.fn(),
  projects: vi.fn(),
  summary: vi.fn(),
}));
vi.mock("@/server/dal/app-auth-guards", () => ({
  requireDashboardPermission: mocks.guard,
}));
vi.mock("@/features/donations/application/donations.service", () => ({
  donationsReadService: { projects: mocks.projects, summary: mocks.summary },
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
import OverviewPage from "@/app/(protected)/dashboard/donations/page";
import ProjectsPage from "@/app/(protected)/dashboard/donations/projects/page";
import { apiFailure, apiSuccess } from "@/core/api/api-response";
const success = apiSuccess({
  data: [],
  meta: { current_page: 1, last_page: 1, per_page: 1, total: 0 },
});
beforeEach(() => {
  vi.resetAllMocks();
  mocks.guard.mockResolvedValue({ role: "editor", dashboardPermissions: [] });
  mocks.projects.mockResolvedValue(success);
  mocks.summary.mockResolvedValue(
    apiFailure("BACKEND_UNAVAILABLE", { status: 503 }),
  );
});
const routes = [
  () => OverviewPage(),
  () => ProjectsPage({ searchParams: Promise.resolve({}) }),
];
describe("Donations server routes", () => {
  it.each(routes)("guards before any data requests", async (route) => {
    mocks.guard.mockRejectedValue(new Error("redirect:/dashboard/no-access"));
    await expect(route()).rejects.toThrow("redirect:/dashboard/no-access");
    expect(mocks.guard).toHaveBeenCalledWith("donations.projects.view");
    expect(mocks.projects).not.toHaveBeenCalled();
  });
  it.each(routes)(
    "uses the existing unauthenticated login behavior",
    async (route) => {
      mocks.guard.mockRejectedValue(new Error("redirect:/login"));
      await expect(route()).rejects.toThrow("redirect:/login");
      expect(mocks.projects).not.toHaveBeenCalled();
    },
  );
  for (const route of routes) {
    it.each([
      [401, "/login"],
      [403, "/dashboard/no-access"],
    ])("handles upstream %i", async (status, destination) => {
      mocks.projects.mockResolvedValue(
        apiFailure("UNKNOWN_ERROR", { status: Number(status) }),
      );
      await expect(route()).rejects.toThrow(`redirect:${destination}`);
    });
    it("renders upstream unavailability without redirect or fake data", async () => {
      mocks.projects.mockResolvedValue(
        apiFailure("BACKEND_UNAVAILABLE", { status: 503 }),
      );
      expect(await route()).toBeTruthy();
    });
  }
  it("requests unfiltered and published totals independently", async () => {
    await OverviewPage();
    expect(mocks.projects.mock.calls).toEqual([
      [{ per_page: 1 }],
      [{ per_page: 1, status: "published" }],
    ]);
  });
  it("passes sanitized server-side filters and page to the service", async () => {
    await ProjectsPage({
      searchParams: Promise.resolve({
        page: "2",
        status: "draft",
        search: "unsupported",
      }),
    });
    expect(mocks.projects).toHaveBeenCalledWith({ page: 2, status: "draft" });
  });
});
