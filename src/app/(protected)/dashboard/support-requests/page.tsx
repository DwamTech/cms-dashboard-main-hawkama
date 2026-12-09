import { redirect } from "next/navigation";
import { requireSupportManagement } from "@/features/support-requests/support-management.server";

export default async function SupportRequestsPage() {
  const { types } = await requireSupportManagement();
  const kind = types.includes("individual") ? "individual" : "institutional";
  redirect("/dashboard/support-requests/" + kind);
}
