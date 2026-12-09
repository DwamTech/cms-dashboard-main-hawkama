import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { readSubjectIndexId } from "@/features/library-subject-indexes/infrastructure/subject-indexes.query";
import { SubjectIndexItemForm } from "@/features/library-subject-indexes/presentation/subject-index-item-form";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";

export const metadata: Metadata = { title: "إضافة عنصر للفهرس" };

export default async function NewSubjectIndexItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireDashboardPermission("library_subject_indexes.manage");
  const id = readSubjectIndexId((await params).id);
  if (!id) notFound();
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="الفهارس الموضوعية"
          title="إضافة عنوان أو كتاب"
          description="سيُربط العنصر بالفهرس الحالي دون إدخال أو نقل معرّف أب."
        />
      }
    >
      <SubjectIndexItemForm subjectIndexId={id} />
    </PageContainer>
  );
}
