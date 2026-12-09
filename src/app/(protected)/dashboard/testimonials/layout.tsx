import type { ReactNode } from "react";

import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
import { notFound } from "next/navigation";
import { refreshDashboardModules } from "@/server/modules/dashboard-modules";

export default async function TestimonialsLayout({ children }: { children: ReactNode }) {
  if (!(await refreshDashboardModules()).testimonials) notFound();
  await requireDashboardModuleEnabled("articles");
  await requireDashboardPermission("articles.manage");
  return children;
}
