import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import type { DashboardFeatureModule } from "@/core/config/dashboard-module-flags";
import { isModuleOn, refreshDashboardModules } from "@/server/modules/dashboard-modules";

const loadDashboardModules = cache(() => refreshDashboardModules(true));

export async function requireDashboardModuleEnabled(
  module: DashboardFeatureModule,
): Promise<void> {
  const modules = await loadDashboardModules();
  if (!modules[module]) redirect("/dashboard/no-access");
}

export function isDashboardModuleEnabled(
  module: DashboardFeatureModule,
): boolean {
  return isModuleOn(module);
}
