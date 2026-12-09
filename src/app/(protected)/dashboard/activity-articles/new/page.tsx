import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { activityArticleChannel } from "@/features/articles/article-channel";
import { canCreateArticle } from "@/features/articles/articles.permissions";
import { ArticleFormLoader } from "@/features/articles/components/article-form-loader";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { HeroSection } from "@/shared/components/ui";
import { PageContainer } from "@/shared/components/layout/page-container";
export const metadata: Metadata = { title: "إضافة مقال نشاط أو فعالية" };
export default async function NewActivityArticlePage() {
  const actor = await requireDashboardPermission("activities.manage");
  if (!canCreateArticle(actor)) redirect("/dashboard/no-access");
  return <PageContainer header={<HeroSection eyebrow="إدارة الفعاليات والأنشطة" title="إضافة مقال" description="اختر قسم النشاط أو الفعالية، ثم أضف المقال ووسائطه." />}><ArticleFormLoader actor={actor} channel={activityArticleChannel} /></PageContainer>;
}
