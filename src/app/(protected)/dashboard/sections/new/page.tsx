import type { Metadata } from "next";
import { dashboardCopy } from "@/core/config/dashboard-copy";

import { SectionForm } from "@/features/sections/components/section-form";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";

export const metadata: Metadata = {
  title: dashboardCopy.modules.sections.pages.create,
};

export default async function NewSectionPage({ searchParams }: { searchParams: Promise<{ module?: string }> }) {
  await requireDashboardModuleEnabled("sections");
  await requireDashboardPermission("sections.manage");
  const { module } = await searchParams;
  return <SectionForm mode="create" initialModule={module === "activities" ? "activities" : "articles"} />;
}
