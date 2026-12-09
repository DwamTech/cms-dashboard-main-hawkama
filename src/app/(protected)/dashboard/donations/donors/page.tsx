import { readDonors } from "@/features/donations/donors/donors.server";
import {
  donorQuery,
  type SearchParameters,
} from "@/features/donations/donors/donors.contracts";
import {
  DonorDirectory,
  DonorUnavailable,
} from "@/features/donations/donors/donors-views";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
export const metadata = { title: "المتبرعون" };
export default async function DonorsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParameters>;
}) {
  const query = donorQuery(await searchParams),
    result = await readDonors(query);
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="المتبرعون" />}
    >
      {result.success ? (
        <DonorDirectory page={result.data} query={query} />
      ) : (
        <DonorUnavailable />
      )}
    </PageContainer>
  );
}
