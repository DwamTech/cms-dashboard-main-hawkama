import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { TourismTourDetailView } from "@/features/tourism/presentation/tourism-admin-view";
import { ResourceHistory } from "@/features/tourism/presentation/resource-history";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export default async function TourismTourPage({ params }: { params: Promise<{ tour: string }> }) {
  const actor = await requireDashboardPermission("tourism.guides.manage");
  const tour = (await params).tour;
  return <><TourismTourDetailView tourId={tour} />{hasDashboardPermission(actor, "tourism.audit_logs.view") && <ResourceHistory path={`tours/${tour}/pricing-logs`} title="سجل التسعير" />}</>;
}
