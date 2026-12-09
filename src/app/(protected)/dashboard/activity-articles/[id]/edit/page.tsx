import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { activityArticleChannel } from "@/features/articles/article-channel";
import { ArticleFormLoader } from "@/features/articles/components/article-form-loader";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { HeroSection } from "@/shared/components/ui";
import { PageContainer } from "@/shared/components/layout/page-container";
export const metadata: Metadata = { title: "تعديل مقال النشاط" };
export default async function EditActivityArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireDashboardPermission("activities.manage");
  if (actor.role !== "admin" && actor.role !== "author") redirect("/dashboard/no-access");
  const { id } = await params;
  return <PageContainer header={<HeroSection eyebrow="الأنشطة والفعاليات" title="تعديل المقال" description="حدّث محتوى المقال والقسم والوسائط." />}><ArticleFormLoader actor={actor} articleId={id} channel={activityArticleChannel} /></PageContainer>;
}
