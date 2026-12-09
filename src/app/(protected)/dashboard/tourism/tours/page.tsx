import { TourismToursView } from "@/features/tourism/presentation/tourism-admin-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export default async function TourismToursPage() { await requireDashboardPermission("tourism.guides.manage"); return <TourismToursView />; }
