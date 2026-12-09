import type { ReactNode } from "react";

import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

export default async function ArticlesDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireDashboardModuleEnabled("articles");
  await requireDashboardPermission("articles.manage");
  return children;
}
