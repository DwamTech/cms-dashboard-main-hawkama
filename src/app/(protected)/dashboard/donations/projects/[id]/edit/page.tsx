import {
  configuredProjectCurrency,
  readProject,
  projectFormCategories,
} from "@/features/donations/projects/projects.server";
import { ProjectForm } from "@/features/donations/projects/projects-form";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection, ErrorState } from "@/shared/components/ui";
export const metadata = { title: "تعديل مشروع تبرعات" };
export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { actor, result } = await readProject((await params).id, true);
  const catalog = result.success
    ? await projectFormCategories(actor)
    : { allowed: false, available: false, items: [] };
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="تعديل مشروع تبرعات" />}
    >
      {result.success ? (
        <ProjectForm
          initial={result.data.data}
          currency={configuredProjectCurrency}
          catalog={catalog}
          canView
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
