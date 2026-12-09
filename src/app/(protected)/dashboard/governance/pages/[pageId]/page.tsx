import { GovernanceManager } from "@/features/governance/manager";
import { PageContainer } from "@/shared/components/layout/page-container";
import { governancePagesAvailable } from "@/features/governance/dynamic.server";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ pageId: string }>;
}) {
  if (!(await governancePagesAvailable())) notFound();
  const { pageId } = await params;
  if (pageId !== "new" && !/^[1-9]\d*$/.test(pageId)) notFound();
  return (
    <PageContainer>
      <GovernanceManager key={pageId} id={pageId} />
    </PageContainer>
  );
}
