import { notFound } from "next/navigation";

import { getSubjectIndex } from "@/features/library-subject-indexes/application/subject-indexes.service";
import { alphaIndexRouteContext } from "@/features/library-subject-indexes/domain/subject-index-route-context";
import { readSubjectIndexId } from "@/features/library-subject-indexes/infrastructure/subject-indexes.query";
import { SubjectIndexForm } from "@/features/library-subject-indexes/presentation/subject-index-form";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { ErrorState, HeroSection } from "@/shared/components/ui";

export default async function EditAlphaIndexPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireDashboardPermission("library_subject_indexes.manage");
  const id = readSubjectIndexId((await params).id);
  if (!id) notFound();
  const result = await getSubjectIndex(id, "alpha_index");
  if (!result.success && result.error.status === 404) notFound();
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="الفهارس الألف بائية"
          title="تعديل الفهرس"
          description="يمكن تعديل جميع بيانات الفهرس، بما فيها الرقم."
        />
      }
    >
      {!result.success ? (
        <ErrorState
          title="تعذر تجهيز التعديل"
          description="حاول مرة أخرى لاحقاً."
        />
      ) : (
        <SubjectIndexForm
          initial={result.data}
          routeContext={alphaIndexRouteContext}
        />
      )}
    </PageContainer>
  );
}
