import { notFound } from "next/navigation";

import { InstitutionalSupportRequestDetailView } from "@/features/support-requests/components/institutional-support-request-detail";
import { requireSupportManagement } from "@/features/support-requests/support-management.server";
import { PageContainer } from "@/shared/components/layout/page-container";

export default async function InstitutionalSupportRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSupportManagement("institutional");
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  return <PageContainer><InstitutionalSupportRequestDetailView id={id} /></PageContainer>;
}
