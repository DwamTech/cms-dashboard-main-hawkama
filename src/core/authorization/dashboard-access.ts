import type {
  AdminSummary,
  DashboardPermission,
} from "@/features/auth/domain/auth.contracts";

import {
  adminOnlyDashboardModules,
  dashboardRouteAliases,
  dashboardModules,
} from "./dashboard-modules";
import type { DashboardFeatureModule } from "../config/dashboard-module-flags";

export const dashboardRoutePermissions = {
  "/dashboard/governance-documents": "admin",
  ...Object.fromEntries(
    dashboardModules
      .filter((module) => module.route !== undefined)
      .map((module) => [
        module.route,
        module.delegation === "admin-only" ? "admin" : module.permission,
      ]),
  ),
  ...Object.fromEntries(
    adminOnlyDashboardModules.map((module) => [module.route, "admin"]),
  ),
  ...Object.fromEntries(
    dashboardRouteAliases.map((module) => [module.route, module.permission]),
  ),
  "/dashboard/programs": "books.manage",
  "/dashboard/publications": "books.manage",
  "/dashboard/website": "admin",
  // Public facility statistics are managed with the other site settings.
  "/dashboard/facility-stats": "settings.manage",
  "/dashboard/volunteer-resources": "admin",
  "/dashboard/books": "books.manage",
  "/dashboard/activity-sections": "activities.manage",
  "/dashboard/scientific-fatwas/inbox": "fatwas.view",
  "/dashboard/account": null,
  "/dashboard/donations/categories": "donations.categories.view",
  "/dashboard/donations/categories/new": "donations.categories.manage",
  "/dashboard/donations/projects/new": "donations.projects.manage",
  "/dashboard/donations/donors": "donations.donors.view",
  "/dashboard/donations/records": "donations.donations.view",
} as Readonly<Record<string, DashboardPermission | "admin" | null>>;

export function isDashboardAdmin(actor: AdminSummary): boolean {
  return actor.role === "admin";
}

export function hasDashboardPermission(
  actor: AdminSummary,
  permission: DashboardPermission,
): boolean {
  // Laravel CheckDashboardPermission requires a named explicit grant for this
  // high-impact permission, including for ordinary admins. No screen is added.
  if (
    permission === "donations.reconciliation.decide" ||
    permission === "donations.reconciliation.execute"
  )
    return actor.dashboardPermissions.includes(permission);
  if (isDashboardAdmin(actor)) return true;
  if (actor.dashboardPermissions.includes(permission)) return true;

  // The backend treats fatwas.manage as the workflow-wide permission. Mirror
  // that contract centrally so route guards and action capabilities cannot
  // disagree for supervisors who manage the complete fatwa module.
  return (
    permission.startsWith("fatwas.") &&
    actor.dashboardPermissions.includes("fatwas.manage")
  );
}

export function canAccessDashboardRoute(
  actor: AdminSummary,
  pathname: string,
): boolean {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  if (
    /^\/dashboard\/donations\/donors\/[1-9]\d*\/contributions(?:\/[^/]+)?$/.test(
      normalized,
    )
  )
    return (
      hasDashboardPermission(actor, "donations.donors.view") &&
      hasDashboardPermission(actor, "donations.donations.view")
    );
  if (/^\/dashboard\/donations\/projects\/[1-9]\d*\/edit$/.test(normalized))
    return (
      hasDashboardPermission(actor, "donations.projects.view") &&
      hasDashboardPermission(actor, "donations.projects.manage")
    );
  if (/^\/dashboard\/donations\/categories\/[1-9]\d*\/edit$/.test(normalized))
    return (
      hasDashboardPermission(actor, "donations.categories.view") &&
      hasDashboardPermission(actor, "donations.categories.manage")
    );
  const registeredRoute = Object.keys(dashboardRoutePermissions)
    .sort((left, right) => right.length - left.length)
    .find(
      (route) =>
        normalized === route ||
        (route !== "/dashboard" && normalized.startsWith(`${route}/`)),
    );
  const permission =
    registeredRoute === undefined
      ? undefined
      : dashboardRoutePermissions[registeredRoute];
  if (permission === undefined) return isDashboardAdmin(actor);
  if (permission === null) return true;
  if (permission === "admin") return isDashboardAdmin(actor);
  return hasDashboardPermission(actor, permission);
}

export function resolveDashboardLandingRoute(
  actor: AdminSummary,
  requestedPath?: string,
): string {
  if (requestedPath !== undefined) {
    try {
      const url = new URL(requestedPath, "https://dashboard.local");
      const normalized = url.pathname.replace(/\/+$/, "") || "/";
      if (
        url.origin === "https://dashboard.local" &&
        ["/dashboard", "/dashboard/account", "/dashboard/no-access"].includes(
          normalized,
        ) &&
        (normalized === "/dashboard/no-access" ||
          canAccessDashboardRoute(actor, normalized))
      ) {
        return `${normalized}${url.search}`;
      }
    } catch {
      // Unsafe callbacks use the deterministic fallback below.
    }
  }
  if (canAccessDashboardRoute(actor, "/dashboard")) return "/dashboard";
  return "/dashboard/no-access";
}

/**
 * Where to send an account that cannot open the dashboard home but can open
 * other pages: the first page of its modules (in menu order), so a supervisor
 * is never left on a «no access» screen while owning a module. Null when the
 * account owns no available page at all.
 */
export function firstAccessibleDashboardRoute(
  actor: AdminSummary,
  isFlagEnabled: (flag: DashboardFeatureModule) => boolean,
): string | null {
  const candidates = [
    ...dashboardModules
      .filter(
        (module) =>
          module.route !== undefined &&
          module.integration === "available" &&
          module.delegation === "delegated" &&
          module.group !== "base" &&
          module.navigationLabel !== undefined,
      )
      .map((module) => ({
        route: module.route as string,
        order: module.navigationOrder ?? Number.MAX_SAFE_INTEGER,
        flag: module.featureFlag,
      })),
    ...dashboardRouteAliases.map((alias) => ({
      route: alias.route,
      order: alias.navigationOrder,
      flag: alias.featureFlag,
    })),
  ].sort((left, right) => left.order - right.order);
  const found = candidates.find(
    (candidate) =>
      (candidate.flag === undefined || isFlagEnabled(candidate.flag)) &&
      canAccessDashboardRoute(actor, candidate.route),
  );
  return found?.route ?? null;
}
