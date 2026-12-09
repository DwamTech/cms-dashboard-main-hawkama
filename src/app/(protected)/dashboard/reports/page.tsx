import type { Metadata } from "next";

import { dashboardCopy } from "@/core/config/dashboard-copy";
import {
  hasDashboardPermission,
  isDashboardAdmin,
} from "@/core/authorization/dashboard-access";
import {
  InsightsWorkspace,
  type TabKey,
} from "@/features/insights/components/insights-workspace";
import { getInsights } from "@/features/insights/insights.server";
import { normalizeQuery } from "@/features/insights/period";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";

export const metadata: Metadata = {
  title: dashboardCopy.modules.reports.navigation,
};

const tabs: TabKey[] = [
  "overview",
  "support",
  "feedback",
  "satisfaction",
  "governance",
  "content",
];

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireDashboardPermission("reports.view");
  const params = await searchParams;
  const query = normalizeQuery(params);
  const rawTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab = tabs.find((key) => key === rawTab) ?? "overview";
  const result = await getInsights(query);

  return (
    <PageContainer>
      {result.ok ? (
        <InsightsWorkspace
          // Re-mount on a new period so local editors start from fresh data.
          key={`${query.from}:${query.to}:${query.compare}`}
          data={result.data}
          query={query}
          tab={tab}
          isAdmin={isDashboardAdmin(actor)}
          canEditGovernance={hasDashboardPermission(actor, "books.manage")}
        />
      ) : (
        <section className="ui-state" role="alert">
          <h2>تعذر تحميل التقارير</h2>
          <p>
            {result.status === 403
              ? "ليست لديك صلاحية عرض التقارير."
              : "الخادم غير متاح الآن. أعد تحميل الصفحة بعد قليل."}
          </p>
        </section>
      )}
    </PageContainer>
  );
}
