import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { BookingView } from "@/features/tourism/presentation/bookings-view";
import { ResourceHistory } from "@/features/tourism/presentation/resource-history";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export default async function Page({ params }: { params: Promise<{ booking: string }> }) {
  const actor = await requireDashboardPermission("tourism.bookings.view");
  const booking = (await params).booking;
  return <><BookingView id={booking} canManage={hasDashboardPermission(actor, "tourism.bookings.manage")} />{hasDashboardPermission(actor, "tourism.audit_logs.view") && <ResourceHistory path={`bookings/${booking}/audit-logs`} />}</>;
}
