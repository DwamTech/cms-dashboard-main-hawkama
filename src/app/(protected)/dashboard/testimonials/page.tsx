import type { Metadata } from "next";

import { testimonialArticleChannel } from "@/features/articles/article-channel";
import { ArticlesListView } from "@/features/articles/components/articles-list-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export const metadata: Metadata = { title: "قالوا عنا" };

export default async function TestimonialsPage() {
  const actor = await requireDashboardPermission("articles.manage");
  return <ArticlesListView actor={actor} channel={testimonialArticleChannel} />;
}
