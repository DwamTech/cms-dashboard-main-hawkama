import { InstitutionalSupportRequestsList } from "@/features/support-requests/components/institutional-support-requests-list";
import { requireSupportManagement } from "@/features/support-requests/support-management.server";

export default async function InstitutionalSupportRequestsPage() {
  await requireSupportManagement("institutional");
  return <InstitutionalSupportRequestsList />;
}
