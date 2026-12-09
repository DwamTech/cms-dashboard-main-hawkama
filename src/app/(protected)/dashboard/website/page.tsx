import { requireTouristMecca } from "@/features/website/deployment";
import { requireDashboardAdmin } from "@/server/dal/app-auth-guards";
import { WebsiteEditor } from "@/features/website/website-editor";
export default async function WebsitePage() {
  requireTouristMecca(); await requireDashboardAdmin(); return <WebsiteEditor />; }
