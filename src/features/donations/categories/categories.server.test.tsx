import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiFailure, apiSuccess } from "@/core/api/api-response";
const mocks = vi.hoisted(() => ({
  guard: vi.fn(),
  request: vi.fn(),
  cookie: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: mocks.cookie }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
  notFound: () => {
    throw new Error("notFound");
  },
}));
vi.mock("@/core/api/server-api-client", () => ({
  serverApiClient: { request: mocks.request },
}));
vi.mock("@/server/dal/app-auth-guards", () => ({
  requireDashboardPermission: mocks.guard,
}));
vi.mock("@/server/auth-bff/runtime", () => ({
  getAuthBffRuntime: () => ({ ok: false }),
}));
import {
  readCategories,
  readCategoryForEdit,
  categoryReadRedirect,
} from "./categories.server";
import NewCategoryPage from "@/app/(protected)/dashboard/donations/categories/new/page";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cookie.mockReturnValue({ value: "synthetic-token" });
  mocks.request.mockResolvedValue(apiSuccess({}));
  mocks.guard.mockResolvedValue({
    role: "editor",
    dashboardPermissions: ["donations.categories.manage"],
  });
});
describe("Category server reads and guarded creation page", () => {
  it("guards list before an authenticated Admin read", async () => {
    await readCategories({ page: 2, per_page: 25 });
    expect(mocks.guard).toHaveBeenCalledWith("donations.categories.view");
    expect(mocks.request).toHaveBeenCalledWith(
      "/admin/donation-project-categories",
      expect.objectContaining({
        method: "GET",
        query: { page: 2, per_page: 25 },
        authorization: "Bearer synthetic-token",
        cache: "no-store",
      }),
    );
  });
  it.each(["donations.categories.view", "donations.categories.manage"])(
    "edit denies missing %s before detail GET",
    async (missing) => {
      mocks.guard.mockImplementation(async (permission) => {
        if (permission === missing) throw new Error("denied");
        return {};
      });
      await expect(readCategoryForEdit("1")).rejects.toThrow("denied");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it("loads real edit detail only after both permissions", async () => {
    await readCategoryForEdit("1");
    expect(mocks.guard.mock.calls).toEqual([
      ["donations.categories.manage"],
      ["donations.categories.view"],
    ]);
    expect(mocks.request).toHaveBeenCalledWith(
      "/admin/donation-project-categories/1",
      expect.objectContaining({
        method: "GET",
        authorization: "Bearer synthetic-token",
      }),
    );
  });
  it("view denial makes no list read", async () => {
    mocks.guard.mockRejectedValue(new Error("denied"));
    await expect(readCategories({})).rejects.toThrow("denied");
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("invalid edit ids do not read arbitrary backend URLs", async () => {
    await expect(readCategoryForEdit("../projects")).rejects.toThrow(
      "notFound",
    );
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("missing cookie redirects without any category call", async () => {
    mocks.cookie.mockReturnValue(undefined);
    await expect(readCategories({})).rejects.toThrow("redirect:/login");
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("manage-only creation requires no category read", async () => {
    expect(await NewCategoryPage()).toBeTruthy();
    expect(mocks.guard.mock.calls).toEqual([["donations.categories.manage"]]);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("denied creation never renders a form", async () => {
    mocks.guard.mockRejectedValue(new Error("denied"));
    await expect(NewCategoryPage()).rejects.toThrow("denied");
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it.each([
    [401, "redirect:/login"],
    [403, "redirect:/dashboard/no-access"],
    [404, "notFound"],
  ] as const)("handles read status %i", (status, expected) =>
    expect(() =>
      categoryReadRedirect(apiFailure("UNKNOWN_ERROR", { status })),
    ).toThrow(expected),
  );
  it("unavailable reads stay available to render the error state", () =>
    expect(() =>
      categoryReadRedirect(apiFailure("BACKEND_UNAVAILABLE", { status: 503 })),
    ).not.toThrow());
});
