import { readDonor } from "@/features/donations/donors/donors.server";
import {
  DonorDetails,
  DonorUnavailable,
} from "@/features/donations/donors/donors-views";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
export const metadata = { title: "بيانات المتبرع" };
export default async function DonorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { result, actor } = await readDonor((await params).id);
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="بيانات المتبرع" />}
    >
      {result.success ? (
        <DonorDetails
          donor={result.data.data}
          canViewContributions={hasDashboardPermission(
            actor,
            "donations.donations.view",
          )}
        />
      ) : (
        <DonorUnavailable />
      )}
    </PageContainer>
  );
}
