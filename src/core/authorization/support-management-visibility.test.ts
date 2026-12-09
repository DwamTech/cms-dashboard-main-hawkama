import { describe, expect, it } from "vitest";

import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";
import { disabledDashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import { resolveSupportManagementVisibility } from "./support-management-visibility";

const admin: AdminSummary = {
  id: "1",
  name: "Synthetic admin",
  email: "admin@example.test",
  role: "admin",
  isActive: true,
  dashboardPermissions: [],
};
const combinations = [
  { individual: false, institutional: false },
  { individual: true, institutional: false },
  { individual: false, institutional: true },
  { individual: true, institutional: true },
];

function supportLinks(
  actor: AdminSummary,
  deployment: string | undefined,
  intake: (typeof combinations)[number] | undefined,
) {
  const visible = resolveSupportManagementVisibility(actor, deployment, intake);
  return (
    getDashboardNavigation(actor, disabledDashboardModuleFlags, {}, visible)
      .find((item) => item.id === "support-requests")
      ?.children?.map((child) => child.href) ?? []
  );
}

describe("Binqasim support management visibility", () => {
  it.each(combinations)(
    "retains both admin links for intake %j without changing intake",
    (intake) => {
      const frozen = Object.freeze({ ...intake });
      expect(supportLinks(admin, "binqasim", frozen)).toEqual([
        "/dashboard/support-requests/individual",
        "/dashboard/support-requests/institutional",
      ]);
      expect(frozen).toEqual(intake);
    },
  );

  it("keeps management available when the settings request is unavailable", () => {
    expect(
      resolveSupportManagementVisibility(admin, "binqasim", undefined),
    ).toEqual({ individual: true, institutional: true });
  });

  it.each([undefined, "aal", "touristmecca", "future"])(
    "keeps authorized management independent of public intake in %s",
    (deployment) => {
      for (const intake of combinations) {
        expect(
          resolveSupportManagementVisibility(admin, deployment, intake),
        ).toEqual({ individual: true, institutional: true });
        expect(supportLinks(admin, deployment, intake)).toEqual([
          "/dashboard/support-requests/individual",
          "/dashboard/support-requests/institutional",
        ]);
      }
    },
  );
  it("honors Backend-supported kinds and disabled management rather than opening every module", () => {
    expect(
      resolveSupportManagementVisibility(admin, "aal", undefined, {
        available: true,
        types: ["individual"],
      }),
    ).toEqual({ individual: true, institutional: false });
    expect(
      resolveSupportManagementVisibility(admin, "binqasim", undefined, {
        available: false,
        types: ["individual", "institutional"],
      }),
    ).toEqual({ individual: false, institutional: false });
  });

  it.each(["editor", "author", "reviewer"] as const)(
    "does not grant %s additional visibility or permissions",
    (role) => {
      const actor = { ...admin, role };
      for (const intake of combinations) {
        expect(supportLinks(actor, "binqasim", intake)).toEqual([]);
        const permitted = {
          ...actor,
          dashboardPermissions: ["support_requests.manage"] as const,
        };
        expect(supportLinks(permitted, "binqasim", intake)).toEqual(
          supportLinks(permitted, "other-customer", intake),
        );
      }
    },
  );

  it("does not override intake for an inactive actor", () => {
    const intake = { individual: false, institutional: false };
    expect(
      resolveSupportManagementVisibility(
        { role: "admin", isActive: false },
        "binqasim",
        intake,
      ),
    ).toBe(intake);
  });
});
