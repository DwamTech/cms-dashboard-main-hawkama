import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { donationsReadService } from "@/features/donations/application/donations.service";
import { DonationsOverview } from "@/features/donations/presentation/donations-views";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";

export const metadata: Metadata = { title: "التبرعات — نظرة عامة" };
export default async function DonationsPage() {
  await requireDashboardPermission("donations.projects.view");
  const [total, published, summary] = await Promise.all([
    donationsReadService.projects({ per_page: 1 }),
    donationsReadService.projects({ per_page: 1, status: "published" }),
    donationsReadService.summary(),
  ]);
  for (const result of [total, published, summary]) {
    if (
      !result.success &&
      (result.error.status === 401 || result.error.authenticationInvalid)
    )
      redirect("/login");
    if (!result.success && result.error.status === 403)
      redirect("/dashboard/no-access");
  }
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="التبرعات"
          title="نظرة عامة"
          description="حالة النشر، استقبال التبرعات، ونتائج التمويل في مكان واحد."
        />
      }
    >
      <DonationsOverview total={total} published={published} summary={summary} />
    </PageContainer>
  );
}
