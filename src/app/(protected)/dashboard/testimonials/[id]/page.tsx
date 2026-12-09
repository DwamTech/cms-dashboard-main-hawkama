import type { Metadata } from "next";

import { testimonialArticleChannel } from "@/features/articles/article-channel";
import { ArticleDetailView } from "@/features/articles/components/article-detail-view";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";

export const metadata: Metadata = { title: "تفاصيل مادة قالوا عنا" };

export default async function TestimonialDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireDashboardPermission("articles.manage");
  const { id } = await params;
  return <ArticleDetailView articleId={id} actor={actor} channel={testimonialArticleChannel} />;
}
