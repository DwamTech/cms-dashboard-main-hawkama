import { readRecord } from "@/features/donations/records/records.server";
import {
  RecordDetails,
  RecordsUnavailable,
} from "@/features/donations/records/records-views";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
export const metadata = { title: "تفاصيل سجل التبرع" };
export default async function RecordPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { actor, result } = await readRecord((await params).id);
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="تفاصيل سجل التبرع" />}
    >
      {result.success ? (
        <RecordDetails
          record={result.data.data}
          canViewDonor={hasDashboardPermission(actor, "donations.donors.view")}
        />
      ) : (
        <RecordsUnavailable />
      )}
    </PageContainer>
  );
}
