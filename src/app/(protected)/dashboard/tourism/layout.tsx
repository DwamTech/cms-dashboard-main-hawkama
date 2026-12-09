import type { ReactNode } from "react";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

export default async function TourismLayout({ children }: { children: ReactNode }) {
  await requireDashboardModuleEnabled("tourism");
  return children;
}
