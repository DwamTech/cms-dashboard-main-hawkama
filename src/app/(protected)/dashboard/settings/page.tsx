import type { Metadata } from "next";

import { isDashboardAdmin } from "@/core/authorization/dashboard-access";
import { dashboardCopy } from "@/core/config/dashboard-copy";
import { SettingsPageView } from "@/features/settings/components/settings-page-view";
import { normalizeSettingsTab } from "@/features/settings/settings.contracts";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { refreshDashboardModules } from "@/server/modules/dashboard-modules";
import { readJoinNavigation } from "@/server/modules/join-navigation";

export const metadata: Metadata = {
  title: dashboardCopy.modules.settings.pages.list,
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const actor = await requireDashboardPermission("settings.manage");
  const isAdmin = isDashboardAdmin(actor);
  const isDeveloper = actor.isDeveloper === true;
  const tab = normalizeSettingsTab((await searchParams).tab, isAdmin, isDeveloper);

  return (
    <SettingsPageView
      initialTab={tab}
      isAdmin={isAdmin}
      isDeveloper={isDeveloper}
      emailManagementEnabled={(await refreshDashboardModules()).emailManagement}
      joinNavigation={tab === "modules" ? await readJoinNavigation() : {}}
    />
  );
}
