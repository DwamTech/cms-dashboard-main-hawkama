import type { ReactNode } from "react";

import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

export default async function LibraryAlphaIndexesDashboardLayout({ children }: { children: ReactNode }) {
  await requireDashboardModuleEnabled("libraryAlphaIndexes");
  await requireDashboardPermission("library_subject_indexes.manage");
  return children;
}
