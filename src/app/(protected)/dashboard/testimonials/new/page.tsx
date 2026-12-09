import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { testimonialArticleChannel } from "@/features/articles/article-channel";
import { canCreateArticle } from "@/features/articles/articles.permissions";
import { ArticleFormLoader } from "@/features/articles/components/article-form-loader";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { HeroSection } from "@/shared/components/ui";
import { PageContainer } from "@/shared/components/layout/page-container";

export const metadata: Metadata = { title: "إضافة مادة في قالوا عنا" };

export default async function NewTestimonialPage() {
  const actor = await requireDashboardPermission("articles.manage");
  if (!canCreateArticle(actor)) redirect("/dashboard/no-access");
  return <PageContainer header={<HeroSection eyebrow="إدارة المحتوى" title="إضافة مادة في قالوا عنا" description="أضف المادة ومحتواها ووسائطها ثم اختر حالة النشر." />}><ArticleFormLoader actor={actor} channel={testimonialArticleChannel} /></PageContainer>;
}
