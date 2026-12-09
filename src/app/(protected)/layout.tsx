import { unavailableSupportManagement } from "@/features/support-requests/support-management.contracts";
import { getSupportManagement } from "@/features/support-requests/support-management.server";
import { SupportManagementProvider } from "@/features/support-requests/support-management.context";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { ModuleAvailabilityProvider } from "@/features/settings/module-availability-context";
import type { ReactNode } from "react";
import { cookies } from "next/headers";

import { requireAdmin } from "@/server/dal/app-auth-guards";
import { serverEnv } from "@/core/env/server";
import { getDashboardPendingReviewCounts } from "@/features/dashboard-notifications/application/pending-review-counts.service";
import { serverApiClient } from "@/core/api/server-api-client";
import {
  siteContactSchema,
  supportSettingsSchema,
} from "@/features/settings/settings.contracts";
import { sessionCookieName } from "@/server/cookies/session-cookie";

import { governancePagesAvailable } from "@/features/governance/dynamic.server";
import { resolveModuleFlags } from "@/server/modules/module-flags";
import { resolveSupportManagementVisibility } from "@/core/authorization/support-management-visibility";
import {
  BinqasimSupportProvider,
  TouristMeccaProvider,
} from "@/features/website/deployment-context";
import { touristMeccaEnabled } from "@/features/website/deployment";
import { dashboardModuleMetadata, refreshDashboardModules } from "@/server/modules/dashboard-modules";
import { readJoinNavigation } from "@/server/modules/join-navigation";
import { ProtectedAdminShell } from "./_components/protected-admin-shell";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdmin();
  // Module switches come from the backend (developer account), not env files.
  const modules = await refreshDashboardModules();
  const moduleFlags = resolveModuleFlags(modules);
  const pendingReviewCounts = await getDashboardPendingReviewCounts(
    admin,
    moduleFlags,
  );
  const token = (await cookies()).get(sessionCookieName)?.value;
  const supportSettings = token
    ? await serverApiClient.request("/admin/support/settings/update-all", {
        headers: { authorization: `Bearer ${token}` },
        responseSchema: supportSettingsSchema,
        cache: "no-store",
      })
    : undefined;
  const supportManagement = hasDashboardPermission(
    admin,
    "support_requests.manage",
  )
    ? await getSupportManagement()
    : undefined;
  const supportVisibility = resolveSupportManagementVisibility(
    admin,
    serverEnv.BINQASIM_SUPPORT_DEPLOYMENT,
    supportSettings?.success
      ? {
          individual: supportSettings.data.individual_support_enabled,
          institutional: supportSettings.data.institutional_support_enabled,
        }
      : undefined,
    supportManagement,
  );

  // The webmail link comes from contact settings (shown only while the module is on).
  let mailUrl: string | null = null;
  if (modules.emailManagement && token) {
    const contact = await serverApiClient.request("/admin/site-contact", {
      headers: { authorization: `Bearer ${token}` },
      responseSchema: siteContactSchema,
      cache: "no-store",
    });
    const value = contact.success
      ? contact.data.business_details.mail_url
      : null;
    mailUrl = value && /^https:\/\//i.test(value) ? value : null;
  }

  return (
    <SupportManagementProvider
      value={supportManagement ?? unavailableSupportManagement}
    >
      <TouristMeccaProvider enabled={touristMeccaEnabled}>
        <BinqasimSupportProvider
          enabled={serverEnv.BINQASIM_SUPPORT_DEPLOYMENT === "binqasim"}
        >
          <ModuleAvailabilityProvider flags={moduleFlags}>
            <ProtectedAdminShell
              admin={admin}
              dynamicGovernance={await governancePagesAvailable()}
              sectionPages={touristMeccaEnabled || dashboardModuleMetadata().runtime_managed}
              touristMecca={touristMeccaEnabled}
              testimonialsEnabled={modules.testimonials}
              emailManagementEnabled={modules.emailManagement}
              facilityStatsVisible={modules.facilityStats}
              mailUrl={mailUrl}
              donationsEnabled={modules.donations}
              moduleFlags={moduleFlags}
              pendingReviewCounts={pendingReviewCounts}
              {...(modules.applications ? { joinNavigation: await readJoinNavigation() } : {})}
              {...(supportVisibility ? { supportVisibility } : {})}
            >
              {children}
            </ProtectedAdminShell>
          </ModuleAvailabilityProvider>
        </BinqasimSupportProvider>
      </TouristMeccaProvider>
    </SupportManagementProvider>
  );
}
