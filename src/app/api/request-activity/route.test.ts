import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import type { ServerAuthState } from "@/server/dal/server-auth-state.core";
import { GET } from "./route";
import { GET as supportReport } from "../support-reports/[...path]/route";

const fixture = vi.hoisted(() => ({
  token: "synthetic-token" as string | undefined,
  auth: { status: "unauthenticated", reason: "missing" } as ServerAuthState,
  modules: { feedback: false },
  request: vi.fn(),
  reports: {
    BINQASIM_SUPPORT_DEPLOYMENT: undefined as string | undefined,
    BACKEND_API_URL: "http://127.0.0.1:9",
  },
}));
vi.mock("@/core/env/server", () => ({ serverEnv: fixture.reports }));
vi.mock("@/core/api/server-api-client", () => ({
  serverApiClient: { request: fixture.request },
}));
vi.mock("@/server/auth-bff/route-context", () => ({
  createAuthBffRequestContext: () => ({ token: fixture.token }),
}));
vi.mock("@/server/dal/app-auth-guards", () => ({
  getServerAuthState: async () => fixture.auth,
}));
vi.mock("@/server/modules/dashboard-modules", () => ({
  refreshDashboardModules: async () => fixture.modules,
}));

const admin: AdminSummary = {
  id: "1",
  name: "Synthetic",
  email: "synthetic@example.test",
  role: "admin",
  isActive: true,
  dashboardPermissions: [],
};
const request = () =>
  new Request(
    "http://localhost/api/request-activity?categories=individual,institutional,complaint,suggestion,unknown",
  );

beforeEach(() => {
  fixture.token = "synthetic-token";
  fixture.auth = { status: "authenticated", admin };
  fixture.modules = { feedback: false };
  fixture.request
    .mockReset()
    .mockResolvedValue({ success: true, data: { total: 4, data: [] } });
});

describe("shared activity BFF authorization", () => {
  it("preserves the Backend capability denial for support reports", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", fetcher);
    const response = await supportReport(
      new Request("http://localhost/api/support-reports/stats"),
      { params: Promise.resolve({ path: ["stats"] }) },
    );
    expect(response.status).toBe(404);
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(
      new URL("http://127.0.0.1:9/api/admin/support-reports/stats"),
      expect.objectContaining({
        headers: expect.objectContaining({ authorization: "Bearer synthetic-token" }),
        redirect: "manual",
      }),
    );
    expect(response.headers.get("cache-control")).toContain("no-store");
    vi.unstubAllGlobals();
  });
  it.each([undefined, "binqasim"])(
    "uses only existing generic authorized list APIs (profile=%s)",
    async (profile) => {
      vi.stubEnv("BINQASIM_SUPPORT_DEPLOYMENT", profile);
      const response = await GET(request());
      expect(response.status).toBe(200);
      expect(Object.keys((await response.json()).categories)).toEqual([
        "individual",
        "institutional",
      ]);
      expect(fixture.request.mock.calls.map(([path]) => path)).toEqual(
        expect.arrayContaining([
          "/admin/support-requests/individual",
          "/admin/support/institutional/requests",
        ]),
      );
      expect(
        fixture.request.mock.calls.every(
          ([path]) => !String(path).includes("support-reports"),
        ),
      ).toBe(true);
      expect(response.headers.get("cache-control")).toContain("no-store");
      expect(response.headers.get("vary")).toBe("Cookie");
      vi.unstubAllEnvs();
    },
  );

  it("does not call disabled feedback APIs even for administrators", async () => {
    await GET(request());
    expect(
      fixture.request.mock.calls.some(
        ([path]) => path === "/admin/feedback-submissions",
      ),
    ).toBe(false);
    fixture.modules.feedback = true;
    fixture.request.mockClear();
    const response = await GET(request());
    expect(Object.keys((await response.json()).categories)).toHaveLength(4);
  });

  it("enforces delegated support and admin-only feedback on the server", async () => {
    fixture.modules.feedback = true;
    fixture.auth = {
      status: "authenticated",
      admin: {
        ...admin,
        role: "editor",
        dashboardPermissions: ["support_requests.manage"],
      },
    };
    const response = await GET(request());
    expect(Object.keys((await response.json()).categories)).toEqual([
      "individual",
      "institutional",
    ]);
    fixture.request.mockClear();
    fixture.auth = {
      status: "authenticated",
      admin: { ...admin, role: "author", dashboardPermissions: [] },
    };
    expect((await (await GET(request())).json()).categories).toEqual({});
    expect(fixture.request).not.toHaveBeenCalled();
  });

  it.each(["missing", "invalid", "unavailable"])(
    "fails closed when authentication is %s",
    async (state) => {
      if (state === "missing") fixture.token = undefined;
      else if (state === "invalid")
        fixture.auth = { status: "unauthenticated", reason: "invalid" };
      else
        fixture.auth = { status: "unavailable", reason: "admin_unavailable" };
      expect((await GET(request())).status).toBe(
        state === "unavailable" ? 503 : 401,
      );
      expect(fixture.request).not.toHaveBeenCalled();
    },
  );

  it("distinguishes missing shared APIs from empty data and strips forbidden queues", async () => {
    fixture.request.mockResolvedValue({
      success: false,
      error: { status: 404 },
    });
    const result = await (await GET(request())).json();
    expect(result.categories).toEqual({});
    expect(result.failed.sort()).toEqual(["individual", "institutional"]);
    fixture.request.mockResolvedValue({
      success: false,
      error: { status: 403 },
    });
    expect((await (await GET(request())).json()).failed).toEqual([]);
  });
});
