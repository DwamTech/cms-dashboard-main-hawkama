import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { PackagesView } from "@/features/tourism/presentation/packages-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export default async function Page() {
  const actor = await requireDashboardPermission("tourism.packages.view");
  return (
    <PackagesView
      canCreate={hasDashboardPermission(actor, "tourism.packages.create")}
    />
  );
}
