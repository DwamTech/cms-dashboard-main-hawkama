import "server-only";
import { serverEnv } from "@/core/env/server";
import { notFound } from "next/navigation";
import { dashboardModuleMetadata, refreshDashboardModules } from "@/server/modules/dashboard-modules";
export const dynamicGovernanceEnabled =
  (serverEnv.BINQASIM_SUPPORT_DEPLOYMENT === "binqasim" &&
    serverEnv.BINQASIM_GOVERNANCE_PAGES_ENABLED) ||
  (serverEnv.TOURISTMECCA_ENABLED && serverEnv.BINQASIM_SUPPORT_DEPLOYMENT !== "binqasim");

export async function governancePagesAvailable(): Promise<boolean> {
  const modules = await refreshDashboardModules();
  return dashboardModuleMetadata().runtime_managed
    ? modules.governance
    : dynamicGovernanceEnabled;
}

export async function sectionPagesAvailable(section: string): Promise<boolean> {
  if (section !== "programs" && section !== "publications") return false;

  const modules = await refreshDashboardModules();
  return dashboardModuleMetadata().runtime_managed
    ? modules[section === "programs" ? "programs" : "library"]
    : serverEnv.TOURISTMECCA_ENABLED && serverEnv.BINQASIM_SUPPORT_DEPLOYMENT !== "binqasim";
}

export async function requireSectionPages(section: "programs" | "publications"): Promise<void> {
  if (!(await sectionPagesAvailable(section))) notFound();
}
