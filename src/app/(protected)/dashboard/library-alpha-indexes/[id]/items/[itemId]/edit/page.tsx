import { notFound } from "next/navigation";

import { getSubjectIndexItem } from "@/features/library-subject-indexes/application/subject-indexes.service";
import { alphaIndexRouteContext } from "@/features/library-subject-indexes/domain/subject-index-route-context";
import { readSubjectIndexId } from "@/features/library-subject-indexes/infrastructure/subject-indexes.query";
import { SubjectIndexItemForm } from "@/features/library-subject-indexes/presentation/subject-index-item-form";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { ErrorState, HeroSection } from "@/shared/components/ui";

export default async function EditAlphaIndexItemPage({ params }: { params: Promise<{ id: string; itemId: string }> }) {
  await requireDashboardPermission("library_subject_indexes.manage");
  const { id: rawId, itemId: rawItemId } = await params;
  const id = readSubjectIndexId(rawId);
  const itemId = readSubjectIndexId(rawItemId);
  if (!id || !itemId) notFound();
  const result = await getSubjectIndexItem(id, itemId, "alpha_index");
  if (!result.success && result.error.status === 404) notFound();
  return <PageContainer header={<HeroSection eyebrow="الفهارس الألف بائية" title="تعديل عنصر الفهرس" description="لا يمكن نقل العنصر إلى فهرس آخر." />}>
    {!result.success ? <ErrorState title="تعذر تحميل العنصر" description="حاول مرة أخرى لاحقاً." /> : <SubjectIndexItemForm subjectIndexId={id} initial={result.data} routeContext={alphaIndexRouteContext} />}
  </PageContainer>;
}
