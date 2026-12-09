import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { PastTripDetail } from "@/features/tourism/presentation/past-trip-view";
import { ResourceHistory } from "@/features/tourism/presentation/resource-history";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export default async function Page({ params }: { params: Promise<{ trip: string }> }) {
  const actor = await requireDashboardPermission("tourism.past_trips.manage");
  const trip = (await params).trip;
  return <><PastTripDetail id={trip} />{hasDashboardPermission(actor, "tourism.audit_logs.view") && <ResourceHistory path={`past-trips/${trip}/audit-logs`} />}</>;
}
