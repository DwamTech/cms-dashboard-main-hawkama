import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { donationsReadService } from "@/features/donations/application/donations.service";
import {
  DonationsFailure,
  DonationsProjects,
} from "@/features/donations/presentation/donations-views";
import { readProjectQuery } from "@/features/donations/infrastructure/donations.query";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";

export const metadata: Metadata = { title: "مشاريع التبرعات" };
export default async function DonationProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireDashboardPermission("donations.projects.view");
  const query = readProjectQuery(await searchParams);
  const result = await donationsReadService.projects(query);
  if (
    !result.success &&
    (result.error.status === 401 || result.error.authenticationInvalid)
  )
    redirect("/login");
  if (!result.success && result.error.status === 403)
    redirect("/dashboard/no-access");
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="التبرعات"
          title="المشاريع"
          description="استعراض المشاريع وحالة التمويل وفترة قبول التبرعات."
        />
      }
    >
      {result.success ? (
        <DonationsProjects
          paginator={result.data}
          query={query}
          canManage={hasDashboardPermission(actor, "donations.projects.manage")}
        />
      ) : (
        <DonationsFailure result={result} />
      )}
    </PageContainer>
  );
}
