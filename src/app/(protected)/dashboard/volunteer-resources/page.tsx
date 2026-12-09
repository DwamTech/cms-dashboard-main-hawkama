import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
import { requireTouristMecca } from "@/features/website/deployment";
import { requireDashboardAdmin } from "@/server/dal/app-auth-guards";
import { VolunteerResourcesManager } from "@/features/volunteer-resources/manager";

export default async function Page() {
  requireTouristMecca();
  await requireDashboardAdmin();
  await requireDashboardModuleEnabled("applications");
  return <VolunteerResourcesManager />;
}
