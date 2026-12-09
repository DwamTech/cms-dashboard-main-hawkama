import { notFound } from "next/navigation";

import { SupportRequestDetailView } from "@/features/support-requests/components/support-request-detail";
import { requireSupportManagement } from "@/features/support-requests/support-management.server";
import { PageContainer } from "@/shared/components/layout/page-container";

export default async function IndividualSupportRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSupportManagement("individual");
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  return <PageContainer><SupportRequestDetailView id={id} backHref="/dashboard/support-requests/individual" /></PageContainer>;
}
