"use client";

import { useEffect, useState, type ReactNode } from "react";
import { governanceApi } from "@/features/governance/client";
import { withGovernancePages } from "@/features/governance/navigation";
import { withSectionPages } from "@/features/governance/section-navigation";
import type { GovernancePage } from "@/features/governance/contracts";

import { createBffLogoutHandler, navigateToLogin } from "./logout-bff.client";
import { SessionValidator } from "./session-validator.client";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";
import { AdminShell } from "@/shared/components/layout/admin-shell";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import type { DashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import { disabledDashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import type { DashboardPendingReviewCounts } from "@/features/dashboard-notifications/domain/pending-review-counts.contracts";
import type { JoinNavigationVisibility } from "@/server/modules/join-navigation";

export function ProtectedAdminShell({
  admin,
  dynamicGovernance = false,
  touristMecca = false,
  sectionPages = touristMecca,
  testimonialsEnabled = true,
  emailManagementEnabled = true,
  facilityStatsVisible = true,
  mailUrl,
  donationsEnabled = true,
  moduleFlags = disabledDashboardModuleFlags,
  pendingReviewCounts = {},
  supportVisibility,
  joinNavigation,
  children,
}: {
  admin: AdminSummary;
  dynamicGovernance?: boolean;
  touristMecca?: boolean;
  sectionPages?: boolean;
  testimonialsEnabled?: boolean;
  emailManagementEnabled?: boolean;
  /** Hides only the sidebar link; page and API permissions are unchanged. */
  facilityStatsVisible?: boolean;
  /** Webmail address from contact settings; the menu item needs it. */
  mailUrl?: string | null;
  donationsEnabled?: boolean;
  moduleFlags?: DashboardModuleFlags;
  pendingReviewCounts?: DashboardPendingReviewCounts;
  supportVisibility?: { individual: boolean; institutional: boolean };
  joinNavigation?: JoinNavigationVisibility;
  children: ReactNode;
}) {
  const navigation = getDashboardNavigation(
    admin,
    moduleFlags,
    pendingReviewCounts,
    supportVisibility,
    { facilityStats: facilityStatsVisible, ...(joinNavigation ? { joinNavigation } : {}) },
  ).filter(
    (item) => (donationsEnabled || !item.href.startsWith("/dashboard/donations"))
      && (testimonialsEnabled || !item.href.startsWith("/dashboard/testimonials"))
      && (emailManagementEnabled || item.id !== "email-management"),
  ).flatMap((item) =>
    item.id !== "email-management"
      ? [item]
      : mailUrl
        ? [{ ...item, href: mailUrl }]
        : [],
  );
  if (touristMecca && admin.role === "admin") {
    navigation.push(
      { id: "touristmecca-website", label: "إدارة الموقع", href: "/dashboard/website" },
      { id: "touristmecca-volunteer-resources", label: "موارد التطوع", href: "/dashboard/volunteer-resources" },
    );
  }
  if (dynamicGovernance || sectionPages)
    return (
      <DynamicGovernanceShell
        admin={admin}
        navigation={navigation}
        sectionPages={sectionPages}
        touristMecca={touristMecca}
        canManageSections={(moduleFlags.programs || moduleFlags.library) && (admin.role === "admin" || admin.dashboardPermissions.includes("books.manage"))}
        canManage={
          dynamicGovernance && moduleFlags.governance &&
          (admin.role === "admin" ||
            admin.dashboardPermissions.includes("books.manage"))
        }
      >
        {children}
      </DynamicGovernanceShell>
    );
  return (
    <AdminShell
      admin={admin}
      navigation={navigation}
      onLogout={createBffLogoutHandler(navigateToLogin)}
    >
      <SessionValidator onInvalid={navigateToLogin} />
      {children}
    </AdminShell>
  );
}

function DynamicGovernanceShell({
  admin,
  navigation,
  canManage,
  canManageSections,
  sectionPages,
  touristMecca,
  children,
}: {
  admin: AdminSummary;
  navigation: ReturnType<typeof getDashboardNavigation>;
  canManage: boolean;
  canManageSections: boolean;
  sectionPages: boolean;
  touristMecca: boolean;
  children: ReactNode;
}) {
  const [pages, setPages] = useState<GovernancePage[]>([]);
  const [sections, setSections] = useState<{programs: GovernancePage[]; publications: GovernancePage[]}>({ programs: [], publications: [] });
  useEffect(() => {
    if (!canManage && !canManageSections) return;
    let active = true;
    const refresh = () => {
      if (sectionPages && canManageSections) {
        for (const section of ["programs", "publications"] as const) {
          void governanceApi<GovernancePage[]>("", undefined, section).then((data) => {
            if (active) setSections((current) => ({ ...current, [section]: data }));
          }).catch(() => {});
        }
      }
      if (canManage) void governanceApi<GovernancePage[]>()
        .then((data) => {
          if (active) setPages(data);
        })
        .catch(() => {});
    };
    refresh();
    window.addEventListener("governance-pages-changed", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("governance-pages-changed", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [canManage, canManageSections, sectionPages]);
  return (
    <AdminShell
      admin={admin}
      navigation={sectionPages ? withSectionPages(withGovernancePages(navigation, pages), sections, touristMecca) : withGovernancePages(navigation, pages)}
      onLogout={createBffLogoutHandler(navigateToLogin)}
    >
      <SessionValidator onInvalid={navigateToLogin} />
      {children}
    </AdminShell>
  );
}
