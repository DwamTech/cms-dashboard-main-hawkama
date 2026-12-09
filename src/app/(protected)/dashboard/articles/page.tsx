import { ArticlesListView } from "@/features/articles/components/articles-list-view";
import { newsArticleChannel } from "@/features/articles/article-channel";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export const metadata: Metadata = {
  title: dashboardCopy.modules.articles.pages.list,
};

export default async function ArticlesPage() {
  const actor = await requireDashboardPermission("articles.manage");
  return <ArticlesListView actor={actor} channel={newsArticleChannel} />;
}
import type { Metadata } from "next";
import { dashboardCopy } from "@/core/config/dashboard-copy";
