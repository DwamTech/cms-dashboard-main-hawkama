import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ArticleFormLoader } from "@/features/articles/components/article-form-loader";
import { newsArticleChannel } from "@/features/articles/article-channel";
import { canCreateArticle } from "@/features/articles/articles.permissions";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { HeroSection } from "@/shared/components/ui";
import { dashboardCopy } from "@/core/config/dashboard-copy";
import { PageContainer } from "@/shared/components/layout/page-container";
import { touristMeccaEnabled } from "@/features/website/deployment";

export const metadata: Metadata = {
  title: dashboardCopy.modules.articles.pages.create,
};

export default async function NewArticlePage({
  searchParams,
}: {
  searchParams: Promise<{ news_placement?: string }>;
}) {
  const placement = (await searchParams).news_placement === "slider" ? "slider" : "news";
  const actor = await requireDashboardPermission("articles.manage");
  if (!canCreateArticle(actor)) redirect("/dashboard/no-access");
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow={dashboardCopy.modules.articles.navigation}
          title={dashboardCopy.modules.articles.pages.create}
          description="استوديو تحرير متكامل لكتابة محتوى عربي وإنجليزي، تنسيقه، وإثرائه بالوسائط قبل النشر."
        />
      }
    >
      <ArticleFormLoader actor={actor} channel={newsArticleChannel}
        {...(touristMeccaEnabled ? { defaultPlacement: placement } : {})} />
    </PageContainer>
  );
}
