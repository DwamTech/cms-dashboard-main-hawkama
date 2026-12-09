import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { testimonialArticleChannel } from "@/features/articles/article-channel";
import { ArticleFormLoader } from "@/features/articles/components/article-form-loader";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { HeroSection } from "@/shared/components/ui";
import { PageContainer } from "@/shared/components/layout/page-container";

export const metadata: Metadata = { title: "تعديل مادة قالوا عنا" };

export default async function EditTestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireDashboardPermission("articles.manage");
  if (actor.role !== "admin" && actor.role !== "author") redirect("/dashboard/no-access");
  const { id } = await params;
  return <PageContainer header={<HeroSection eyebrow="قالوا عنا" title="تعديل المادة" description="حدّث المحتوى أو الوسائط دون تغيير نوع المادة." />}><ArticleFormLoader actor={actor} articleId={id} channel={testimonialArticleChannel} /></PageContainer>;
}
