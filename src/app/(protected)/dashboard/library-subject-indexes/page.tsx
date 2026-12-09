import type { Metadata } from "next";

import { getSubjectIndexes } from "@/features/library-subject-indexes/application/subject-indexes.service";
import { normalizeSubjectIndexesQuery } from "@/features/library-subject-indexes/infrastructure/subject-indexes.query";
import { SubjectIndexesListView } from "@/features/library-subject-indexes/presentation/subject-indexes-list-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { ErrorState } from "@/shared/components/ui";

export const metadata: Metadata = { title: "إدارة الفهرس الموضوعي" };

export default async function SubjectIndexesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardPermission("library_subject_indexes.manage");
  const raw = await searchParams;
  const result = await getSubjectIndexes(normalizeSubjectIndexesQuery(raw));
  return (
    <PageContainer>
      {!result.success ? (
        <ErrorState
          title="تعذر تحميل الفهارس الموضوعية"
          description="تحقق من الصلاحية أو اتصال الخدمة ثم حاول مرة أخرى."
        />
      ) : (
        <SubjectIndexesListView
          paginator={result.data}
          query={normalizeSubjectIndexesQuery(raw)}
          notice={raw.notice === "deleted" ? "deleted" : undefined}
        />
      )}
    </PageContainer>
  );
}
