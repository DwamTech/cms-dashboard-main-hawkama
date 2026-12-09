import type { Metadata } from "next";
import { SectionDetailView } from "@/features/sections/components/section-detail-view";
export const metadata: Metadata = { title: "تفاصيل قسم النشاط" };
export default async function ActivitySectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SectionDetailView sectionId={id} dashboardBasePath="/dashboard/activity-sections" apiBasePath="/api/activity-sections" />;
}
