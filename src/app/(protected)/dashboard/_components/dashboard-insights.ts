import type { ReportPayload } from "@/features/reports/domain/reports.contracts";
import { dashboardCopy } from "@/core/config/dashboard-copy";
import type { DashboardModuleStates } from "@/core/config/dashboard-module-keys";

import type { DashboardLandingInsights } from "./dashboard-landing-view";

function metricNumber(report: ReportPayload, key: string): number | null {
  const metric = report.sections
    .flatMap((section) => section.metrics)
    .find((item) => item.key === key);
  return metric?.available && typeof metric.value === "number"
    ? metric.value
    : null;
}

export function buildDashboardInsights(
  overview: ReportPayload,
  feedback: ReportPayload | null,
  modules?: DashboardModuleStates,
): DashboardLandingInsights {
  const on = (...keys: Array<keyof DashboardModuleStates>) =>
    !modules || keys.some((key) => modules[key]);
  const contentEnabled: Record<string, boolean> = {
    "content.total_articles": on("articles"),
    "content.total_books": on("library", "programs"),
    "content.total_documents": on("library"),
    "content.total_issues": on("library"),
    "content.total_galleries": on("galleryMedia"),
    "content.total_visuals": on("legacyVisuals", "scientificVideos"),
    "content.total_audios": on("listening"),
  };
  const contentMetrics = [
    [dashboardCopy.modules.articles.plural, "content.total_articles"],
    ["الكتب", "content.total_books"],
    ["المرئيات", "content.total_visuals"],
    ["معرض الوسائط", "content.total_galleries"],
  ] as const;
  const distribution = contentMetrics
    .filter(([, key]) => contentEnabled[key])
    .map(([label, key]) => ({
      label,
      value: metricNumber(overview, key) ?? 0,
    }));
  const totalContentKeys = [
    "content.total_articles",
    "content.total_books",
    "content.total_documents",
    "content.total_issues",
    "content.total_galleries",
    "content.total_visuals",
    "content.total_audios",
  ];

  return {
    generatedAt: overview.generated_at,
    totalContent: totalContentKeys.reduce(
      (total, key) =>
        total + (contentEnabled[key] ? (metricNumber(overview, key) ?? 0) : 0),
      0,
    ),
    publishedArticles: on("articles")
      ? metricNumber(overview, "content.published_articles")
      : null,
    satisfaction:
      on("feedback") && feedback
        ? metricNumber(feedback, "feedback.average_rating")
        : null,
    newUsers: metricNumber(overview, "users.new_in_period"),
    distribution,
    enabledIndicators: {
      content: Object.values(contentEnabled).some(Boolean),
      articles: on("articles"),
      feedback: on("feedback"),
    },
  };
}
