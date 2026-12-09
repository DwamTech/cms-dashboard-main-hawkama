import { beforeEach, describe, expect, it, vi } from "vitest";

const moduleGuard = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("@/server/dal/dashboard-module-guards", () => ({
  isDashboardModuleEnabled: moduleGuard,
}));

import { disabledTourismResponse } from "./tourism-admin-bff.route";

describe("Tourism admin BFF module guard", () => {
  beforeEach(() => moduleGuard.mockReset());

  it("fails closed with the established no-store 404 when Tourism is disabled", async () => {
    moduleGuard.mockReturnValue(false);

    const response = disabledTourismResponse();

    expect(moduleGuard).toHaveBeenCalledWith("tourism");
    expect(response?.status).toBe(404);
    expect(response?.headers.get("cache-control")).toBe("no-store");
    await expect(response?.json()).resolves.toEqual({
      success: false,
      error: { code: "AUTH_FORBIDDEN", message: "Module is disabled." },
    });
  });

  it("preserves the BFF flow when Tourism is enabled", () => {
    moduleGuard.mockReturnValue(true);

    expect(disabledTourismResponse()).toBeNull();
    expect(moduleGuard).toHaveBeenCalledWith("tourism");
  });
});
