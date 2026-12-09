import { SupportRequestsList } from "@/features/support-requests/components/support-requests-list";
import { requireSupportManagement } from "@/features/support-requests/support-management.server";

export default async function IndividualSupportRequestsPage() {
  await requireSupportManagement("individual");
  return <SupportRequestsList detailBasePath="/dashboard/support-requests/individual" />;
}
