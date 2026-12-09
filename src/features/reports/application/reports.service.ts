import "server-only";

import { cookies } from "next/headers";

import { isModuleOn } from "@/server/modules/dashboard-modules";
import { sessionCookieName } from "@/server/cookies/session-cookie";

import type { ContentViewModuleKey } from "../domain/content-views.contracts";
import { contentViewModuleKeys } from "../domain/content-views.contracts";
import type { ReportModuleKey, ReportQuery } from "../domain/reports.contracts";
import { reportModules } from "../domain/reports.contracts";
import { DashboardSummaryRepository } from "../infrastructure/dashboard-summary.repository";
import { ReportsRepository } from "../infrastructure/reports.repository";

const repository = new ReportsRepository();
const dashboardSummaryRepository = new DashboardSummaryRepository();

async function token(): Promise<string | undefined> {
  return (await cookies()).get(sessionCookieName)?.value;
}

export async function getReportsOverview(query: ReportQuery) {
  return repository.get("/admin/reports/overview", query, await token());
}

export async function getDashboardContentViews() {
  return dashboardSummaryRepository.getContentViews(await token());
}

export function getEnabledContentViewModuleKeys(): ContentViewModuleKey[] {
  const flags: Record<ContentViewModuleKey, boolean> = {
    articles: isModuleOn("articles"),
    scientific_library: isModuleOn("library"),
    dissertations: isModuleOn("dissertations"),
    listening: isModuleOn("listening"),
    scientific_fatwas: isModuleOn("scientificFatwas"),
    scientific_videos: isModuleOn("scientificVideos"),
    hadith_cards: isModuleOn("hadithCards"),
  };

  return contentViewModuleKeys.filter((key) => flags[key]);
}

export async function getModuleReport(
  module: ReportModuleKey,
  query: ReportQuery,
) {
  return repository.get(reportModules[module].endpoint, query, await token());
}
