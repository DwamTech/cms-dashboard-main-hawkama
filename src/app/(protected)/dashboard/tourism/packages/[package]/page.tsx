import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { PackageDetail } from "@/features/tourism/presentation/packages-view";
import { ResourceHistory } from "@/features/tourism/presentation/resource-history";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export default async function Page({ params }: { params: Promise<{ package: string }> }) {
  const actor = await requireDashboardPermission("tourism.packages.view");
  const packageId = (await params).package;
  return <>
    <PackageDetail
      id={packageId}
      canUpdate={hasDashboardPermission(actor, "tourism.packages.update")}
      canDelete={hasDashboardPermission(actor, "tourism.packages.delete")}
    />
    {hasDashboardPermission(actor, "tourism.audit_logs.view") && <ResourceHistory path={`packages/${packageId}/audit-logs`} />}
  </>;
}
