import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  getSubjectIndex,
  getSubjectIndexItems,
} from "@/features/library-subject-indexes/application/subject-indexes.service";
import {
  normalizeSubjectIndexItemsQuery,
  readSubjectIndexId,
} from "@/features/library-subject-indexes/infrastructure/subject-indexes.query";
import { SubjectIndexDetailView } from "@/features/library-subject-indexes/presentation/subject-index-detail-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { ErrorState } from "@/shared/components/ui";

export const metadata: Metadata = { title: "تفاصيل الفهرس الموضوعي" };

export default async function SubjectIndexPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardPermission("library_subject_indexes.manage");
  const id = readSubjectIndexId((await params).id);
  if (!id) notFound();
  const raw = await searchParams;
  const itemQuery = normalizeSubjectIndexItemsQuery({
    search: raw.item_search,
    page: raw.item_page,
    per_page: raw.item_per_page,
  });
  const [subjectIndex, items] = await Promise.all([
    getSubjectIndex(id),
    getSubjectIndexItems(id, itemQuery),
  ]);
  if (!subjectIndex.success && subjectIndex.error.status === 404) notFound();
  return (
    <PageContainer>
      {!subjectIndex.success || !items.success ? (
        <ErrorState
          title="تعذر تحميل بيانات الفهرس"
          description="حاول مرة أخرى لاحقاً."
        />
      ) : (
        <SubjectIndexDetailView
          subjectIndex={subjectIndex.data}
          items={items.data}
          itemQuery={itemQuery}
          notice={
            raw.notice === "created" ||
            raw.notice === "updated" ||
            raw.notice === "item-created" ||
            raw.notice === "item-updated"
              ? raw.notice
              : undefined
          }
        />
      )}
    </PageContainer>
  );
}
