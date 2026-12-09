import { redirect } from "next/navigation";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export default async function TourismPage() {
  await requireDashboardPermission("tourism.guides.manage");
  redirect("/dashboard/tourism/guides");
}
