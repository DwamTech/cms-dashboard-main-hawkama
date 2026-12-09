import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
import { notFound } from "next/navigation";
import { requireDashboardAdmin } from "@/server/dal/app-auth-guards";
import { governanceDeployment } from "@/features/governance/governance.server";
import { isGovernanceType } from "@/features/governance/governance.contracts";
import { GovernanceManager } from "@/features/governance/governance-manager";
import { PageContainer } from "@/shared/components/layout/page-container";
export default async function Page({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  await requireDashboardAdmin();
  await requireDashboardModuleEnabled("governance");
  const { type } = await params;
  if (!governanceDeployment.documents || !isGovernanceType(type)) notFound();
  return (
    <PageContainer>
      <GovernanceManager key={type} type={type} />
    </PageContainer>
  );
}
