import type { Metadata } from "next";
import { SectionForm } from "@/features/sections/components/section-form";
export const metadata: Metadata = { title: "إضافة قسم للأنشطة والفعاليات" };
export default function NewActivitySectionPage() {
  return <SectionForm mode="create" initialModule="activities" dashboardBasePath="/dashboard/activity-sections" apiBasePath="/api/activity-sections" />;
}
