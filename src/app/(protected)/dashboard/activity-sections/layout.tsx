import type { ReactNode } from "react";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
export default async function ActivitySectionsLayout({ children }: { children: ReactNode }) {
  await requireDashboardModuleEnabled("activities");
  await requireDashboardPermission("activities.manage");
  return children;
}
