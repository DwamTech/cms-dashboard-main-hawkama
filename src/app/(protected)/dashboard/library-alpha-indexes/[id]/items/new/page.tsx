import { notFound } from "next/navigation";

import { alphaIndexRouteContext } from "@/features/library-subject-indexes/domain/subject-index-route-context";
import { getSubjectIndex } from "@/features/library-subject-indexes/application/subject-indexes.service";
import { readSubjectIndexId } from "@/features/library-subject-indexes/infrastructure/subject-indexes.query";
import { SubjectIndexItemForm } from "@/features/library-subject-indexes/presentation/subject-index-item-form";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";

export default async function NewAlphaIndexItemPage({ params }: { params: Promise<{ id: string }> }) {
  await requireDashboardPermission("library_subject_indexes.manage");
  const id = readSubjectIndexId((await params).id);
  if (!id) notFound();
  const parent = await getSubjectIndex(id, "alpha_index");
  if (!parent.success) notFound();
  return <PageContainer header={<HeroSection eyebrow="الفهارس الألف بائية" title="إضافة عنوان أو كتاب" description="يرتبط العنصر بالفهرس الألف بائي الحالي فقط." />}><SubjectIndexItemForm subjectIndexId={id} routeContext={alphaIndexRouteContext} /></PageContainer>;
}
