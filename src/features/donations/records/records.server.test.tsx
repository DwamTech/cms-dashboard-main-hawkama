import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiFailure, apiSuccess } from "@/core/api/api-response";
const mocks = vi.hoisted(() => ({
  guard: vi.fn(),
  cookie: vi.fn(),
  request: vi.fn(),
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
vi.mock("@/server/dal/app-auth-guards", () => ({
  requireDashboardPermission: mocks.guard,
}));
vi.mock("@/core/api/server-api-client", () => ({
  serverApiClient: { request: mocks.request },
}));
import { readRecords, readRecord, readScopedRecord } from "./records.server";
import RecordsPage from "@/app/(protected)/dashboard/donations/records/page";
import RecordPage from "@/app/(protected)/dashboard/donations/records/[id]/page";
import ScopedRecordPage from "@/app/(protected)/dashboard/donations/donors/[id]/contributions/[recordId]/page";
const record = {
  id: "9007199254740993",
  donor_id: "42",
  reference: "DON-TEST",
  amount_minor: "12345",
  currency: "KWD",
  status: "initiated",
  reservation_state: "none",
  created_at: null,
  project: null,
  is_general: true,
  is_public_anonymous: false,
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cookie.mockReturnValue({ value: "synthetic-token" });
  mocks.guard.mockResolvedValue({
    role: "reviewer",
    dashboardPermissions: ["donations.donations.view"],
  });
  mocks.request.mockResolvedValue(apiSuccess({ data: record }));
});
describe("Guarded records server reads", () => {
  it("guards global records before authenticated no-store fixed GET", async () => {
    await readRecords({ donor_id: record.id });
    expect(mocks.guard).toHaveBeenCalledWith("donations.donations.view");
    expect(mocks.request).toHaveBeenCalledWith(
      "/admin/donations",
      expect.objectContaining({
        method: "GET",
        query: { donor_id: record.id },
        authorization: "Bearer synthetic-token",
        cache: "no-store",
      }),
    );
  });
  it.each(["list", "detail", "scoped"])(
    "guard denial prevents all %s reads",
    async (operation) => {
      mocks.guard.mockRejectedValue(new Error("denied"));
      await expect(
        operation === "list"
          ? readRecords({})
          : operation === "detail"
            ? readRecord(record.id)
            : readScopedRecord("42", record.id),
      ).rejects.toThrow("denied");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it.each(["donations.donors.view", "donations.donations.view"])(
    "both scoped grants precede any request: %s",
    async (missing) => {
      mocks.guard.mockImplementation(async (grant) => {
        if (grant === missing) throw new Error("denied");
        return {};
      });
      await expect(readScopedRecord("42", record.id)).rejects.toThrow("denied");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it("invalid/conflicting/unsupported filters produce guidance without upstream read", async () => {
    expect(
      (await readRecords({ status: ["initiated", "confirmed"] })).filter
        .invalid,
    ).toBe(true);
    expect(mocks.request).not.toHaveBeenCalled();
    expect(mocks.guard).toHaveBeenCalled();
  });
  it.each(["0", "01", "../1", "10000000000000000000"])(
    "invalid identifier %s causes no API read",
    async (id) => {
      await expect(readRecord(id)).rejects.toThrow("notFound");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it("missing session prevents request and redirects", async () => {
    mocks.cookie.mockReturnValue(undefined);
    await expect(readRecord(record.id)).rejects.toThrow("redirect:/login");
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it.each([
    [401, "/login"],
    [403, "/dashboard/no-access"],
  ] as const)(
    "handles upstream %s without exposing response",
    async (status, path) => {
      mocks.request.mockResolvedValue(apiFailure("UNKNOWN_ERROR", { status }));
      await expect(readRecord(record.id)).rejects.toThrow(`redirect:${path}`);
    },
  );
  it("missing record produces not-found", async () => {
    mocks.request.mockResolvedValue(
      apiFailure("UNKNOWN_ERROR", { status: 404 }),
    );
    await expect(readRecord(record.id)).rejects.toThrow("notFound");
  });
  it.each([422, 503])(
    "unavailable/invalid query status %s remains failure, not empty data",
    async (status) => {
      mocks.request.mockResolvedValue(apiFailure("UNKNOWN_ERROR", { status }));
      expect((await readRecords({})).result).toMatchObject({
        success: false,
        error: { status },
      });
    },
  );
  it("donation-only detail never enriches donor identity", async () => {
    await readRecord(record.id);
    expect(mocks.request.mock.calls.map((call) => call[0])).toEqual([
      `/admin/donations/${record.id}`,
    ]);
    expect(mocks.guard.mock.calls).toEqual([["donations.donations.view"]]);
  });
  it("scoped lookup uses current parent before exact child and retains parent endpoint", async () => {
    mocks.request
      .mockResolvedValueOnce(apiSuccess({ data: { id: 42, name: "Fixture" } }))
      .mockResolvedValueOnce(apiSuccess({ data: record }));
    expect((await readScopedRecord("42", record.id)).result?.success).toBe(
      true,
    );
    expect(mocks.request.mock.calls.map((call) => call[0])).toEqual([
      "/admin/donors/42",
      `/admin/donors/42/contributions/${record.id}`,
    ]);
  });
  it("unavailable donor context prevents scoped contribution request", async () => {
    mocks.request.mockResolvedValue(
      apiFailure("UNKNOWN_ERROR", { status: 503 }),
    );
    expect((await readScopedRecord("42", record.id)).result).toBeUndefined();
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it("cross-donor 404 remains scoped not-found with no global fallback", async () => {
    mocks.request
      .mockResolvedValueOnce(apiSuccess({ data: { id: 42 } }))
      .mockResolvedValueOnce(apiFailure("UNKNOWN_ERROR", { status: 404 }));
    await expect(readScopedRecord("42", record.id)).rejects.toThrow("notFound");
    expect(mocks.request).toHaveBeenCalledTimes(2);
  });
  it("all three server pages compose the guard-backed services", async () => {
    mocks.request.mockResolvedValue(
      apiSuccess({
        data: [],
        meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
      }),
    );
    expect(
      await RecordsPage({ searchParams: Promise.resolve({}) }),
    ).toBeTruthy();
    mocks.request.mockResolvedValue(apiSuccess({ data: record }));
    expect(
      await RecordPage({ params: Promise.resolve({ id: record.id }) }),
    ).toBeTruthy();
    mocks.request
      .mockResolvedValueOnce(apiSuccess({ data: { id: 42, name: "Fixture" } }))
      .mockResolvedValueOnce(apiSuccess({ data: record }));
    expect(
      await ScopedRecordPage({
        params: Promise.resolve({ id: "42", recordId: record.id }),
      }),
    ).toBeTruthy();
  });
});
