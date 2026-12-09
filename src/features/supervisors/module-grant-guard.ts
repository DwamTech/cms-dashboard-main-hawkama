import "server-only";
import { serverEnv } from "@/core/env/server";
import {
  disabledDashboardModuleFlags,
  type DashboardFeatureModule,
  type DashboardModuleFlags,
} from "@/core/config/dashboard-module-flags";
import { isDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
import { serverApiClient } from "@/core/api/server-api-client";
import { dashboardModuleMetadata, refreshDashboardModules } from "@/server/modules/dashboard-modules";
import {
  verifyContentGrants,
  verifyModuleGrants,
} from "./module-grant-guard.core";
export async function guardContentGrants(
  request: Request,
  token?: string,
  supervisorId?: string,
) {
  // Every deployment: no new grant for a module the developer switched off.
  const moduleFailure = await verifyModuleGrants(
    request,
    serverApiClient,
    token,
    await refreshDashboardModules(),
    supervisorId,
  );
  if (moduleFailure) return moduleFailure;
  if (dashboardModuleMetadata().runtime_managed || serverEnv.BINQASIM_SUPPORT_DEPLOYMENT !== "binqasim") return;
  const flags = Object.fromEntries(
    Object.keys(disabledDashboardModuleFlags).map((key) => [
      key,
      isDashboardModuleEnabled(key as DashboardFeatureModule),
    ]),
  ) as DashboardModuleFlags;
  return verifyContentGrants(
    request,
    serverApiClient,
    token,
    flags,
    supervisorId,
  );
}
