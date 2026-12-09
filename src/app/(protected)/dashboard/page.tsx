import { getSupportManagement } from "@/features/support-requests/support-management.server";
import { DashboardHomeRequests } from "./_components/dashboard-home-requests";
import { DashboardLandingView } from "./_components/dashboard-landing-view";
import type { DashboardLandingInsights } from "./_components/dashboard-landing-view";
import { buildDashboardInsights } from "./_components/dashboard-insights";
import {
  firstAccessibleDashboardRoute,
  hasDashboardPermission,
  isDashboardAdmin,
} from "@/core/authorization/dashboard-access";
import { refreshDashboardModules } from "@/server/modules/dashboard-modules";
import {
  getDashboardContentViews,
  getEnabledContentViewModuleKeys,
  getModuleReport,
  getReportsOverview,
} from "@/features/reports/application/reports.service";
import type { ContentViewsSummary } from "@/features/reports/domain/content-views.contracts";
import { filterContentViewsSummary } from "@/features/reports/domain/content-views.contracts";
import type { ReportQuery } from "@/features/reports/domain/reports.contracts";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/dal/app-auth-guards";
import { resolveModuleFlags } from "@/server/modules/module-flags";

const dashboardReportQuery: ReportQuery = {
  period: "last_30_days",
  group_by: "day",
  compare: "none",
  timezone: "Africa/Cairo",
};

export default async function DashboardPage() {
  const actor = await requireAdmin();
  const modules = await refreshDashboardModules();
  if (!hasDashboardPermission(actor, "dashboard.view")) {
    // No home page for this account: open its own first module instead of a dead end.
    const flags = resolveModuleFlags(modules);
    redirect(
      firstAccessibleDashboardRoute(actor, (flag) => flags[flag] === true) ??
        "/dashboard/no-access",
    );
  }
  let insights: DashboardLandingInsights | null = null;
  let contentViews: ContentViewsSummary | null = null;
  const enabledViewModules = getEnabledContentViewModuleKeys();
  const contentViewsRequest =
    enabledViewModules.length > 0
      ? getDashboardContentViews()
      : Promise.resolve(undefined);

  if (hasDashboardPermission(actor, "reports.view")) {
    const [overview, feedback, views] = await Promise.all([
      getReportsOverview(dashboardReportQuery),
      modules.feedback && isDashboardAdmin(actor)
        ? getModuleReport("feedback", dashboardReportQuery)
        : Promise.resolve(undefined),
      contentViewsRequest,
    ]);
    if (overview.success) {
      insights = buildDashboardInsights(
        overview.data,
        feedback?.success ? feedback.data : null,
        { ...modules, feedback: modules.feedback && isDashboardAdmin(actor) },
      );
    }
    if (views?.success && views.data) {
      contentViews = filterContentViewsSummary(views.data, enabledViewModules);
    }
  } else {
    const views = await contentViewsRequest;
    if (views?.success && views.data) {
      contentViews = filterContentViewsSummary(views.data, enabledViewModules);
    }
  }

  const supportManagement = hasDashboardPermission(
    actor,
    "support_requests.manage",
  )
    ? await getSupportManagement()
    : undefined;
  return (
    <>
      <DashboardLandingView
        insights={insights}
        contentViews={contentViews}
        afterQuick={
          <DashboardHomeRequests
            supportReportsAvailable={
              supportManagement?.reports === true &&
              hasDashboardPermission(actor, "support_requests.manage")
            }
          />
        }
      />
    </>
  );
}
