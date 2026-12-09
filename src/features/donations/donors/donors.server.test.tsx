import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiSuccess, apiFailure } from "@/core/api/api-response";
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
import { readDonors, readDonor, readDonorContributions } from "./donors.server";
import DonorsPage from "@/app/(protected)/dashboard/donations/donors/page";
import DonorPage from "@/app/(protected)/dashboard/donations/donors/[id]/page";
import HistoryPage from "@/app/(protected)/dashboard/donations/donors/[id]/contributions/page";
const donor = {
  id: 1,
  uuid: "synthetic",
  name: "Fixture",
  email: null,
  phone: null,
  locale: null,
  privacy_state: "active",
  email_verified_at: null,
  phone_verified_at: null,
  preferences: null,
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cookie.mockReturnValue({ value: "synthetic-token" });
  mocks.guard.mockResolvedValue({
    id: "42",
    role: "reviewer",
    isActive: true,
    dashboardPermissions: ["donations.donors.view"],
  });
  mocks.request.mockResolvedValue(apiSuccess({ data: donor }));
});
describe("Donor server read authorization", () => {
  it("guards directory before authenticated fixed Admin read", async () => {
    await readDonors({ search: "اسم", per_page: 25 });
    expect(mocks.guard).toHaveBeenCalledWith("donations.donors.view");
    expect(mocks.request).toHaveBeenCalledWith(
      "/admin/donors",
      expect.objectContaining({
        method: "GET",
        cache: "no-store",
        authorization: "Bearer synthetic-token",
        query: { search: "اسم", per_page: 25 },
      }),
    );
  });
  it.each(["list", "detail", "history"])(
    "denial prevents all %s reads",
    async (operation) => {
      mocks.guard.mockRejectedValue(new Error("denied"));
      await expect(
        operation === "list"
          ? readDonors({})
          : operation === "detail"
            ? readDonor("1")
            : readDonorContributions("1", {}),
      ).rejects.toThrow("denied");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it.each(["donations.donors.view", "donations.donations.view"])(
    "history requires %s before any identity or history fetch",
    async (missing) => {
      mocks.guard.mockImplementation(async (permission) => {
        if (permission === missing) throw new Error("denied");
        return {};
      });
      await expect(readDonorContributions("1", {})).rejects.toThrow("denied");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it("reads history only after both grants and confirmed donor context", async () => {
    mocks.request
      .mockResolvedValueOnce(apiSuccess({ data: donor }))
      .mockResolvedValueOnce(
        apiSuccess({
          data: [],
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
        }),
      );
    const result = await readDonorContributions("1", { page: 2 });
    expect(mocks.guard.mock.calls).toEqual([
      ["donations.donors.view"],
      ["donations.donations.view"],
    ]);
    expect(mocks.request.mock.calls.map((call) => call[0])).toEqual([
      "/admin/donors/1",
      "/admin/donors/1/contributions",
    ]);
    expect(result.history?.success).toBe(true);
  });
  it("donor-only detail never reads history", async () => {
    const result = await readDonor("1");
    expect(result.result.success).toBe(true);
    expect(mocks.guard.mock.calls).toEqual([["donations.donors.view"]]);
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it.each(["../1", "0", "9007199254740993"])(
    "rejects invalid donor %s before API access",
    async (id) => {
      await expect(readDonorContributions(id, {})).rejects.toThrow("notFound");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it("missing session redirects without donor fetch", async () => {
    mocks.cookie.mockReturnValue(undefined);
    await expect(readDonors({})).rejects.toThrow("redirect:/login");
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it.each([
    [401, "redirect:/login"],
    [403, "redirect:/dashboard/no-access"],
    [404, "notFound"],
  ] as const)(
    "upstream donor %i prevents history fetch",
    async (status, expected) => {
      mocks.request.mockResolvedValue(apiFailure("UNKNOWN_ERROR", { status }));
      await expect(readDonorContributions("1", {})).rejects.toThrow(expected);
      expect(mocks.request).toHaveBeenCalledTimes(1);
    },
  );
  it("unavailable donor context never falls through to contribution fetch", async () => {
    mocks.request.mockResolvedValue(
      apiFailure("BACKEND_UNAVAILABLE", { status: 503 }),
    );
    const result = await readDonorContributions("1", {});
    expect(result.donor.success).toBe(false);
    expect(result.history).toBeUndefined();
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it.each([
    [401, "redirect:/login"],
    [403, "redirect:/dashboard/no-access"],
    [404, "notFound"],
  ] as const)(
    "handles history endpoint %i after permitted donor read",
    async (status, expected) => {
      mocks.request
        .mockResolvedValueOnce(apiSuccess({ data: donor }))
        .mockResolvedValueOnce(apiFailure("UNKNOWN_ERROR", { status }));
      await expect(readDonorContributions("1", {})).rejects.toThrow(expected);
      expect(mocks.request).toHaveBeenCalledTimes(2);
    },
  );
  it("protected pages compose real guard-backed service without extra reads", async () => {
    mocks.request.mockResolvedValue(
      apiSuccess({
        data: [],
        meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
      }),
    );
    expect(
      await DonorsPage({ searchParams: Promise.resolve({}) }),
    ).toBeTruthy();
    mocks.request.mockResolvedValue(apiSuccess({ data: donor }));
    expect(
      await DonorPage({ params: Promise.resolve({ id: "1" }) }),
    ).toBeTruthy();
    mocks.request
      .mockResolvedValueOnce(apiSuccess({ data: donor }))
      .mockResolvedValueOnce(
        apiSuccess({
          data: [],
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
        }),
      );
    expect(
      await HistoryPage({
        params: Promise.resolve({ id: "1" }),
        searchParams: Promise.resolve({}),
      }),
    ).toBeTruthy();
  });
});
