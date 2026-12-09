import type { Metadata } from "next";
import { SectionForm } from "@/features/sections/components/section-form";
export const metadata: Metadata = { title: "تعديل قسم النشاط" };
export default async function EditActivitySectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SectionForm mode="edit" sectionId={id} initialModule="activities" dashboardBasePath="/dashboard/activity-sections" apiBasePath="/api/activity-sections" />;
}
