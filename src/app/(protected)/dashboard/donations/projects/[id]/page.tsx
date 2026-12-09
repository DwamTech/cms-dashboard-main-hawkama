import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import {
  readProject,
  publicProjectMedia,
} from "@/features/donations/projects/projects.server";
import { ProjectDetailView } from "@/features/donations/projects/projects-detail";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection, ErrorState } from "@/shared/components/ui";
export const metadata = { title: "تفاصيل مشروع تبرعات" };
export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { actor, result } = await readProject((await params).id);
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="التبرعات"
          title={result.success ? result.data.data.title : "تفاصيل المشروع"}
        />
      }
    >
      {result.success ? (
        <ProjectDetailView
          key={result.data.data.id}
          initial={result.data.data}
          canManage={hasDashboardPermission(actor, "donations.projects.manage")}
          media={publicProjectMedia(result.data.data)}
        />
      ) : (
        <ErrorState
          title="تعذر تحميل المشروع"
          description="الخدمة غير متاحة حالياً."
        />
      )}
    </PageContainer>
  );
}
