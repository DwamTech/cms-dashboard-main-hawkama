import type { Metadata } from "next";

import { getSubjectIndexes } from "@/features/library-subject-indexes/application/subject-indexes.service";
import { normalizeSubjectIndexesQuery } from "@/features/library-subject-indexes/infrastructure/subject-indexes.query";
import { SubjectIndexesListView } from "@/features/library-subject-indexes/presentation/subject-indexes-list-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { ErrorState } from "@/shared/components/ui";

export const metadata: Metadata = { title: "إدارة الفهرس الألف بائي" };

export default async function AlphaIndexesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardPermission("library_subject_indexes.manage");
  const query = {
    ...normalizeSubjectIndexesQuery(await searchParams),
    type: "alpha_index" as const,
  };
  const result = await getSubjectIndexes(query);
  return (
    <PageContainer>
      {!result.success ? (
        <ErrorState
          title="تعذر تحميل الفهارس"
          description="حاول مرة أخرى لاحقاً."
        />
      ) : (
        <SubjectIndexesListView paginator={result.data} query={query} />
      )}
    </PageContainer>
  );
}
