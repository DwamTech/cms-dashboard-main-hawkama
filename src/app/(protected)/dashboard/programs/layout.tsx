import type { ReactNode } from "react";
import { serverEnv } from "@/core/env/server";
import { PageSectionProvider } from "@/features/governance/client";

import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

export default async function ProgramsDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireDashboardModuleEnabled("programs");
  await requireDashboardPermission("books.manage");
  return serverEnv.TOURISTMECCA_ENABLED && serverEnv.BINQASIM_SUPPORT_DEPLOYMENT !== "binqasim"
    ? <PageSectionProvider section="programs">{children}</PageSectionProvider>
    : children;
}
