import type { Metadata } from "next";

import { SubjectIndexForm } from "@/features/library-subject-indexes/presentation/subject-index-form";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";

export const metadata: Metadata = { title: "إنشاء فهرس موضوعي" };

export default async function NewSubjectIndexPage() {
  await requireDashboardPermission("library_subject_indexes.manage");
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="الفهارس الموضوعية"
          title="إنشاء فهرس موضوعي"
          description="أدخل الرقم والرمز والموضوع والإحصاءات اليدوية."
        />
      }
    >
      <SubjectIndexForm />
    </PageContainer>
  );
}
