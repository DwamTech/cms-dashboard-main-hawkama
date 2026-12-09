import { AdminSupportCreate } from "@/features/support-requests/components/admin-support-create";
import { requireSupportManagement } from "@/features/support-requests/support-management.server";

export default async function NewSupportRequestPage() {
  await requireSupportManagement("institutional");
  return <AdminSupportCreate kind="institutional" />;
}
