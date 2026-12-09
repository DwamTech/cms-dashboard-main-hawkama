import type { Metadata } from "next";
import { activityArticleChannel } from "@/features/articles/article-channel";
import { ArticleDetailView } from "@/features/articles/components/article-detail-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
export const metadata: Metadata = { title: "تفاصيل مقال النشاط" };
export default async function ActivityArticleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireDashboardPermission("activities.manage");
  const { id } = await params;
  return <ArticleDetailView articleId={id} actor={actor} channel={activityArticleChannel} />;
}
