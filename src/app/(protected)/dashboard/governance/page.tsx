import type { Metadata } from "next";
import { LibraryAreaListPage } from "@/features/books/presentation/library-area-pages";
import { GovernanceManager } from "@/features/governance/manager";
import { governancePagesAvailable } from "@/features/governance/dynamic.server";
import { PageContainer } from "@/shared/components/layout/page-container";
export const metadata: Metadata = { title: "إدارة الحوكمة" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (await governancePagesAvailable()) ? (
    <PageContainer>
      <GovernanceManager />
    </PageContainer>
  ) : (
    <LibraryAreaListPage area="governance" searchParams={searchParams} />
  );
}
