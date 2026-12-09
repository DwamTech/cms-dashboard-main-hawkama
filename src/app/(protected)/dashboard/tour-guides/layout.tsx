import type { ReactNode } from "react";

import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

export default async function TourGuidesDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireDashboardModuleEnabled("tourGuides");
  await requireDashboardPermission("tour_guides.manage");
  return children;
}
