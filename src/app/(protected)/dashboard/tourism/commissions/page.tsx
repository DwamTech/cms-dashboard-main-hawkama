import { TourismCommissionsView } from "@/features/tourism/presentation/tourism-admin-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export default async function TourismCommissionsPage() { await requireDashboardPermission("tourism.commissions.manage"); return <TourismCommissionsView />; }
