"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ErrorState, Skeleton } from "@/shared/components/ui";
import type { SupportRequestQuery } from "../support-requests.contracts";
import { SupportDashboardOverview } from "./support-dashboard-overview";
import { SupportKpiGrid } from "./support-list-parts";
import { SupportTrendPanel } from "./support-trend-panel";
import layout from "./support-management.module.css";

const summary = z.object({
  total: z.number(),
  by_status: z.record(z.string(), z.number()),
  workflow_counts: z.record(z.string(), z.number()).optional(),
  by_storage: z.record(z.string(), z.number()).optional(),
  undated: z.number(),
  trend: z.array(z.object({ date: z.string(), count: z.number() })),
});
const schema = z.object({
  individual: summary,
  institutional: summary,
  interval: z.enum(["day", "month"]),
  timezone: z.string(),
});
export type SupportStats = z.infer<typeof schema>;

export type SupportStatsState = {
  /** Present only when it is safe to show: fresh, or the previous result while a new one loads (`stale`). */
  data?: SupportStats;
  error: string;
  loading: boolean;
  /** `data` belongs to an earlier search/period; never present it as the numbers of the current filters. */
  stale: boolean;
  retry?: () => void;
};

type StatsSnapshot = { data?: SupportStats; key?: string; error: string };

/**
 * V5-UX-07: a failed refresh must not leave the previous filter's numbers on screen as if they were current.
 * - current key failed  → error only, no numbers (KPI, trend and tab counts disappear).
 * - new key still loading → the previous numbers may stay visible, flagged `stale` + `loading`.
 * - current key loaded  → fresh numbers.
 */
export function resolveSupportStats(
  snapshot: StatsSnapshot,
  requestKey: string,
): SupportStatsState {
  if (snapshot.key === requestKey) {
    if (snapshot.error)
      return { error: snapshot.error, loading: false, stale: false };
    return {
      ...(snapshot.data ? { data: snapshot.data } : {}),
      error: "",
      loading: false,
      stale: false,
    };
  }
  return {
    ...(snapshot.data ? { data: snapshot.data } : {}),
    error: "",
    loading: true,
    stale: Boolean(snapshot.data),
  };
}

/**
 * One statistics request shared by the KPI cards, the trend panel and the
 * status tabs of a list page. `status` is deliberately not sent: the cards and
 * tab badges show every status for the current search and period.
 */
export function useSupportStats(
  query: SupportRequestQuery,
  reloadKey = 0,
  enabled = true,
): SupportStatsState {
  const [state, setState] = useState<StatsSnapshot>({ error: "" });
  const [attempt, setAttempt] = useState(0);
  const params = new URLSearchParams();
  for (const key of ["search", "date_from", "date_to"] as const)
    if (query[key]) params.set(key, String(query[key]));
  const serialized = params.toString();
  const requestKey = `${serialized}#${reloadKey}#${attempt}`;
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void fetch(`/api/support-reports/stats?${serialized}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("تعذر تحميل إحصائيات الدعم.");
        return schema.parse(await response.json());
      })
      .then((result) => {
        if (!controller.signal.aborted)
          setState({ data: result, key: requestKey, error: "" });
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setState((previous) => ({
            ...previous,
            key: requestKey,
            error:
              // Our own messages are Arabic; network/parse errors ("Failed to fetch") are not shown raw.
              reason instanceof Error && /[\u0600-\u06FF]/.test(reason.message)
                ? reason.message
                : "تعذر الاتصال بالخادم لتحميل إحصائيات الدعم.",
          }));
      });
    return () => controller.abort();
  }, [enabled, requestKey, serialized]);
  return {
    ...resolveSupportStats(state, requestKey),
    retry: () => setAttempt((value) => value + 1),
  };
}

export function SupportInsights({
  query = {},
  kind,
  dashboard = false,
  stats,
}: {
  query?: SupportRequestQuery;
  kind?: "individual" | "institutional";
  dashboard?: boolean;
  /** Pre-loaded statistics from `useSupportStats` (list pages). */
  stats?: SupportStatsState;
}) {
  if (stats && kind) return <SupportListInsights kind={kind} stats={stats} />;
  return (
    <SupportInsightsLoader
      query={query}
      dashboard={dashboard}
      {...(kind ? { kind } : {})}
    />
  );
}

/** KPI cards + analytics trend for one list page. */
function SupportListInsights({
  kind,
  stats,
}: {
  kind: "individual" | "institutional";
  stats: SupportStatsState;
}) {
  if (stats.error)
    return (
      <ErrorState
        title="تعذر تحديث إحصائيات الدعم"
        description={`${stats.error} لا تُعرض أرقام قديمة حتى لا تُقرأ كنتائج الفلاتر الحالية.`}
        {...(stats.retry ? { onRetry: stats.retry } : {})}
        retryLabel="إعادة المحاولة"
      />
    );
  if (!stats.data)
    return (
      <div className={layout.kpiSkeleton} aria-busy="true">
        <Skeleton style={{ minBlockSize: "5.6rem" }} />
        <Skeleton style={{ minBlockSize: "5.6rem" }} />
      </div>
    );
  const data = stats.data[kind];
  const heading = kind === "individual" ? "طلبات الأفراد" : "طلبات المؤسسات";
  return (
    <div
      className={`${layout.kpiBlock} ${stats.stale ? layout.kpiStale : ""}`}
      aria-busy={stats.loading || undefined}
    >
      {stats.stale && (
        <p className={layout.kpiStaleNote} role="status">
          جارٍ تحديث الإحصاءات للفلاتر الحالية…
        </p>
      )}
      <SupportKpiGrid
        heading={heading}
        total={data.total}
        byStatus={data.workflow_counts ?? data.by_status}
        byStorage={data.by_storage}
      />
      {/* The chart is useful but tall; it opens on demand so the table stays near the top. */}
      <details className={layout.trendFold}>
        <summary>
          <span>اتجاه الطلبات عبر الزمن</span>
          <small>عرض الرسم البياني</small>
        </summary>
        <SupportTrendPanel
          heading={heading}
          points={data.trend}
          interval={stats.data.interval}
          undated={data.undated}
        />
      </details>
    </div>
  );
}

function SupportInsightsLoader({
  query = {},
  kind,
  dashboard = false,
}: {
  query?: SupportRequestQuery;
  kind?: "individual" | "institutional";
  dashboard?: boolean;
}) {
  const [data, setData] = useState<SupportStats>();
  const [loadedQuery, setLoadedQuery] = useState<string>();
  const [error, setError] = useState("");
  const params = new URLSearchParams();
  for (const key of [
    "search",
    "status",
    "storage_state",
    "date_from",
    "date_to",
  ] as const)
    if (query[key]) params.set(key, String(query[key]));
  const serialized = params.toString();
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/support-reports/stats?${serialized}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("تعذر تحميل إحصائيات الدعم.");
        return schema.parse(await response.json());
      })
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
          setLoadedQuery(serialized);
          setError("");
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(
            reason instanceof Error ? reason.message : "تعذر تحميل الإحصائيات.",
          );
      });
    return () => controller.abort();
  }, [serialized]);
  if (error) return <ErrorState title="إحصائيات الدعم" description={error} />;
  if (!data || loadedQuery !== serialized)
    return (
      <div className={layout.kpiSkeleton} aria-busy="true">
        <Skeleton style={{ minBlockSize: "5.6rem" }} />
        <Skeleton style={{ minBlockSize: "5.6rem" }} />
      </div>
    );
  if (dashboard) return <SupportDashboardOverview data={data} query={query} />;
  const kinds = kind ? [kind] : (["individual", "institutional"] as const);
  return (
    <>
      {kinds.map((type) => {
        const heading =
          type === "individual" ? "طلبات الأفراد" : "طلبات المؤسسات";
        return (
          <div key={type} className={layout.kpiBlock}>
            <SupportKpiGrid
              heading={heading}
              total={data[type].total}
              byStatus={data[type].workflow_counts ?? data[type].by_status}
              byStorage={data[type].by_storage}
            />
            <details className={layout.trendDetails}>
              <summary>
                اتجاه الطلبات {data.interval === "day" ? "يوميًا" : "شهريًا"}
              </summary>
              {data[type].trend.length ? (
                <div
                  className={`${layout.trendScroll} ui-responsive-table-wrap`}
                >
                  <table className="ui-responsive-table">
                    <thead>
                      <tr>
                        <th>الفترة</th>
                        <th>عدد الطلبات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data[type].trend.map((point) => (
                        <tr key={point.date}>
                          <td data-label="الفترة">{point.date}</td>
                          <td data-label="عدد الطلبات">{point.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className={layout.kpiNotes}>
                  لا توجد طلبات مؤرخة في الفترة.
                </p>
              )}
              {data[type].undated > 0 && (
                <p className={layout.kpiNotes}>
                  {data[type].undated} طلب بلا تاريخ، مشمول في الإجمالي دون
                  الاتجاه الزمني.
                </p>
              )}
            </details>
          </div>
        );
      })}
    </>
  );
}
