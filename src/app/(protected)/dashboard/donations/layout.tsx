import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { refreshDashboardModules } from "@/server/modules/dashboard-modules";
export default async function DonationsLayout({ children }: { children: ReactNode }) {
  if (!(await refreshDashboardModules()).donations) notFound();
  return children;
}
