import type { Metadata } from "next";
import { activityArticleChannel } from "@/features/articles/article-channel";
import { ArticlesListView } from "@/features/articles/components/articles-list-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
export const metadata: Metadata = { title: "إدارة مقالات الأنشطة والفعاليات" };
export default async function ActivityArticlesPage() {
  const actor = await requireDashboardPermission("activities.manage");
  return <ArticlesListView actor={actor} channel={activityArticleChannel} />;
}
