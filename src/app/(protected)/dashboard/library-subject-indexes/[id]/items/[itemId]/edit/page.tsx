import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getSubjectIndexItem } from "@/features/library-subject-indexes/application/subject-indexes.service";
import { readSubjectIndexId } from "@/features/library-subject-indexes/infrastructure/subject-indexes.query";
import { SubjectIndexItemForm } from "@/features/library-subject-indexes/presentation/subject-index-item-form";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { ErrorState, HeroSection } from "@/shared/components/ui";

export const metadata: Metadata = { title: "تعديل عنصر الفهرس" };

export default async function EditSubjectIndexItemPage({
  params,
}: {
  params: Promise<{ id: string; itemId: string }>;
}) {
  await requireDashboardPermission("library_subject_indexes.manage");
  const { id: rawId, itemId: rawItemId } = await params;
  const id = readSubjectIndexId(rawId);
  const itemId = readSubjectIndexId(rawItemId);
  if (!id || !itemId) notFound();
  const result = await getSubjectIndexItem(id, itemId);
  if (!result.success && result.error.status === 404) notFound();
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="الفهارس الموضوعية"
          title="تعديل عنصر الفهرس"
          description="تُحدّث بيانات العنصر دون نقله إلى فهرس آخر."
        />
      }
    >
      {!result.success ? (
        <ErrorState
          title="تعذر تحميل العنصر"
          description="حاول مرة أخرى لاحقاً."
        />
      ) : (
        <SubjectIndexItemForm subjectIndexId={id} initial={result.data} />
      )}
    </PageContainer>
  );
}
