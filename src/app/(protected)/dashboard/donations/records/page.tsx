import { readRecords } from "@/features/donations/records/records.server";
import type { RawRecordQuery } from "@/features/donations/records/records.contracts";
import {
  RecordFilters,
  RecordsList,
  RecordsUnavailable,
} from "@/features/donations/records/records-views";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
export const metadata = { title: "سجلات التبرعات" };
export default async function RecordsPage({
  searchParams,
}: {
  searchParams: Promise<RawRecordQuery>;
}) {
  const { filter, result } = await readRecords(await searchParams);
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="سجلات التبرعات" />}
    >
      <RecordFilters values={filter.values} invalid={filter.invalid} />
      {!filter.invalid &&
        (result?.success ? (
          <RecordsList page={result.data} query={filter.query} />
        ) : (
          <RecordsUnavailable rejected={result?.error.status === 422} />
        ))}
    </PageContainer>
  );
}
