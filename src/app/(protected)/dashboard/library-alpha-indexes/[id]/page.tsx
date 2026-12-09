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
import { alphaIndexRouteContext } from "@/features/library-subject-indexes/domain/subject-index-route-context";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { ErrorState } from "@/shared/components/ui";

export default async function AlphaIndexPage({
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
  const itemQuery = {
    ...normalizeSubjectIndexItemsQuery({
      search: raw.item_search,
      page: raw.item_page,
      per_page: raw.item_per_page,
    }),
    type: "alpha_index" as const,
  };
  const [index, items] = await Promise.all([
    getSubjectIndex(id, "alpha_index"),
    getSubjectIndexItems(id, itemQuery),
  ]);
  if (!index.success && index.error.status === 404) notFound();
  return (
    <PageContainer>
      {!index.success || !items.success ? (
        <ErrorState
          title="تعذر تحميل الفهرس"
          description="حاول مرة أخرى لاحقاً."
        />
      ) : (
        <SubjectIndexDetailView
          subjectIndex={index.data}
          items={items.data}
          itemQuery={itemQuery}
          routeContext={alphaIndexRouteContext}
        />
      )}
    </PageContainer>
  );
}
