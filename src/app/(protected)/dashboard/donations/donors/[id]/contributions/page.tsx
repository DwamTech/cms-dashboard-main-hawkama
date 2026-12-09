import { readDonorContributions } from "@/features/donations/donors/donors.server";
import {
  donorQuery,
  type SearchParameters,
} from "@/features/donations/donors/donors.contracts";
import {
  DonorContributions,
  DonorUnavailable,
} from "@/features/donations/donors/donors-views";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
export const metadata = { title: "مساهمات المتبرع" };
export default async function DonorContributionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParameters>;
}) {
  const query = donorQuery(await searchParams, true),
    result = await readDonorContributions((await params).id, query);
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="مساهمات المتبرع" />}
    >
      {result.donor.success && result.history?.success ? (
        <DonorContributions
          donor={{
            id: result.donor.data.data.id,
            name: result.donor.data.data.name,
          }}
          history={result.history.data}
          query={query}
        />
      ) : (
        <DonorUnavailable />
      )}
    </PageContainer>
  );
}
