import type { ReactNode } from "react";

import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

export default async function LibrarySubjectIndexesDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireDashboardModuleEnabled("librarySubjectIndexes");
  await requireDashboardPermission("library_subject_indexes.manage");
  return children;
}
