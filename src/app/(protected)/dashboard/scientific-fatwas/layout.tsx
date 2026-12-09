import type { ReactNode } from "react";

import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

export default async function ScientificFatwasDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireDashboardModuleEnabled("scientificFatwas");
  return children;
}
