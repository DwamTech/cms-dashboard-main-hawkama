import type { Metadata } from "next";

import { FacilityStatsView } from "@/features/facility-stats/components/facility-stats-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export const metadata: Metadata = { title: "إحصائيات المنشأة" };

export default async function FacilityStatsPage() {
  await requireDashboardPermission("settings.manage");
  return <FacilityStatsView />;
}
