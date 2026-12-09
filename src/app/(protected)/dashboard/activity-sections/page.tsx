import type { Metadata } from "next";
import { SectionsListView } from "@/features/sections/components/sections-list-view";
export const metadata: Metadata = { title: "إدارة أقسام الأنشطة والفعاليات" };
export default function ActivitySectionsPage() {
  return <SectionsListView fixedModule="activities" dashboardBasePath="/dashboard/activity-sections" apiBasePath="/api/activity-sections" />;
}
