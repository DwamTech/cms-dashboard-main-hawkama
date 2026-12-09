import type { Metadata } from "next";

import { SubjectIndexForm } from "@/features/library-subject-indexes/presentation/subject-index-form";
import { alphaIndexRouteContext } from "@/features/library-subject-indexes/domain/subject-index-route-context";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";

export const metadata: Metadata = { title: "إنشاء فهرس ألف بائي" };

export default async function NewAlphaIndexPage() {
  await requireDashboardPermission("library_subject_indexes.manage");
  return <PageContainer header={<HeroSection eyebrow="الفهارس الألف بائية" title="إنشاء فهرس ألف بائي" description="أدخل بيانات الفهرس دون اختيار نوعه يدوياً." />}><SubjectIndexForm routeContext={alphaIndexRouteContext} /></PageContainer>;
}
