import { readScopedRecord } from "@/features/donations/records/records.server";
import {
  RecordDetails,
  RecordsUnavailable,
} from "@/features/donations/records/records-views";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
export const metadata = { title: "تفاصيل مساهمة المتبرع" };
export default async function ScopedRecordPage({
  params,
}: {
  params: Promise<{ id: string; recordId: string }>;
}) {
  const { id, recordId } = await params;
  const { donor, result } = await readScopedRecord(id, recordId);
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="تفاصيل مساهمة المتبرع" />}
    >
      {donor.success && result?.success ? (
        <RecordDetails
          record={result.data.data}
          canViewDonor
          scopedDonor={{ id, name: donor.data.data.name }}
        />
      ) : (
        <RecordsUnavailable />
      )}
    </PageContainer>
  );
}
