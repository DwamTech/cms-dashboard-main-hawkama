import { requireSectionPages } from "@/features/governance/dynamic.server";
import type { ReactNode } from "react";
import { PageSectionProvider } from "@/features/governance/client";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
export default async function Layout({ children }: { children: ReactNode }) {
  await requireSectionPages("publications");
  await requireDashboardModuleEnabled("library");
  await requireDashboardPermission("books.manage");
  return (
    <PageSectionProvider section="publications">{children}</PageSectionProvider>
  );
}
