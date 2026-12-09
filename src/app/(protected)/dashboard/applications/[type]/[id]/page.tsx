import { requireDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
import { notFound } from "next/navigation";
import { JoinApplicationDetailView } from "@/features/join-applications/components/join-application-detail-view";
import {
  isJoinApplicationType,
  joinApplicationTypeLabels,
} from "@/features/join-applications/join-applications.contracts";
import { requireDashboardAdmin } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  await requireDashboardAdmin();
  await requireDashboardModuleEnabled("applications");
  const { type, id } = await params;
  if (!isJoinApplicationType(type) || !/^[1-9]\d*$/.test(id)) notFound();
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow={joinApplicationTypeLabels[type]}
          title="تفاصيل الطلب"
          description="راجع بيانات مقدم الطلب والمرفقات وحدّث مسار المعالجة."
        />
      }
    >
      <JoinApplicationDetailView type={type} id={id} />
    </PageContainer>
  );
}
