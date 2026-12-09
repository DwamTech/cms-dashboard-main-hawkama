import { TourismGuideDetailView } from "@/features/tourism/presentation/tourism-admin-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export default async function TourismGuidePage({ params }: { params: Promise<{ guide: string }> }) { await requireDashboardPermission("tourism.guides.manage"); return <TourismGuideDetailView guideId={(await params).guide} />; }
