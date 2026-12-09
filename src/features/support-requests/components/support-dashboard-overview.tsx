"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";

import Link from "next/link";
import { useId } from "react";
import { Card } from "@/shared/components/ui";
import {
  supportRequestStatusLabels,
  supportRequestStatuses,
  type SupportRequestQuery,
  type SupportRequestStatus,
} from "../support-requests.contracts";
import type { SupportStats } from "./support-insights";
import styles from "./support-requests.module.css";

type Point = { date: string; count: number };
const kinds = ["individual", "institutional"] as const;
const labels = { individual: "الأفراد", institutional: "المؤسسات" };

export function supportOverviewHref(
  kind: (typeof kinds)[number],
  query: SupportRequestQuery,
): string {
  const params = new URLSearchParams();
  for (const key of [
    "date_from",
    "date_to",
    "status",
    "storage_state",
    "search",
  ] as const)
    if (query[key]) params.set(key, String(query[key]));
  return `/dashboard/support-requests/${kind}${params.size ? `?${params}` : ""}`;
}

/** Missing dated periods are zero, while undated records never enter the time axis. */
export function supportTrendSeries(
  points: Point[],
  interval: "day" | "month",
): Point[] {
  if (!points.length) return [];
  const index = (date: string) =>
    interval === "month"
      ? Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1
      : Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
  const sorted = [...points].sort((a, b) => index(a.date) - index(b.date));
  const start = index(sorted[0]!.date),
    end = index(sorted.at(-1)!.date);
  // Preserve the supplied observations on anomalous/extreme timelines without an unbounded loop.
  if (!Number.isFinite(start) || !Number.isFinite(end) || end - start > 2400)
    return sorted;
  const counts = new Map(
    sorted.map((point) => [index(point.date), point.count]),
  );
  return Array.from({ length: end - start + 1 }, (_, offset) => {
    const period = start + offset;
    const date =
      interval === "month"
        ? `${Math.floor(period / 12)}-${String((period % 12) + 1).padStart(2, "0")}`
        : new Date(period * 86400000).toISOString().slice(0, 10);
    return { date, count: counts.get(period) ?? 0 };
  });
}

function TrendChart({
  points,
  interval,
  label,
}: {
  points: Point[];
  interval: "day" | "month";
  label: string;
}) {
  const id = useId();
  const series = supportTrendSeries(points, interval);
  if (!series.length)
    return <p className={styles.chartEmpty}>لا توجد طلبات مؤرخة في الفترة.</p>;
  const maximum = Math.max(1, ...series.map((point) => point.count));
  const x = (i: number) =>
    series.length === 1 ? 216 : 46 + (i * 338) / (series.length - 1);
  const y = (count: number) => 142 - (count * 110) / maximum;
  const line = series.map((point, i) => `${x(i)},${y(point.count)}`).join(" ");
  const ticks = [
    ...new Set([
      0,
      Math.floor((series.length - 1) / 3),
      Math.floor(((series.length - 1) * 2) / 3),
      series.length - 1,
    ]),
  ];
  return (
    <svg
      className={styles.trendChart}
      viewBox="0 0 410 182"
      role="img"
      aria-labelledby={`${id}-title ${id}-description`}
    >
      <title
        id={`${id}-title`}
      >{`اتجاه طلبات ${label} ${interval === "day" ? "يوميًا" : "شهريًا"}`}</title>
      <desc id={`${id}-description`}>
        عدد الطلبات لكل فترة. الفترات الخالية تساوي صفرًا، والطلبات بلا تاريخ
        مستبعدة من الرسم فقط.
      </desc>
      {[0, maximum / 2, maximum].map((value, i) => (
        <g key={i}>
          <line
            x1="46"
            x2="384"
            y1={y(value)}
            y2={y(value)}
            className={styles.chartGrid}
          />
          <text x="36" y={y(value) + 5} textAnchor="end">
            {Number(value.toFixed(1))}
          </text>
        </g>
      ))}
      {series.length > 1 && (
        <polygon
          points={`46,142 ${line} 384,142`}
          className={styles.chartArea}
        />
      )}
      <polyline points={line} className={styles.chartLine} />
      {series.map((point, i) => (
        <circle
          key={point.date}
          cx={x(i)}
          cy={y(point.count)}
          r="3"
          className={styles.chartPoint}
        >
          <title>{`${point.date}: ${point.count} طلب`}</title>
        </circle>
      ))}
      {ticks.map((i) => (
        <text
          key={i}
          x={x(i)}
          y="169"
          textAnchor={
            i === 0 && series.length > 1
              ? "start"
              : i === series.length - 1 && series.length > 1
                ? "end"
                : "middle"
          }
        >
          {series[i]!.date}
        </text>
      ))}
    </svg>
  );
}

export function SupportDashboardOverview({
  data,
  query,
}: {
  data: SupportStats;
  query: SupportRequestQuery;
}) {
  return (
    <section
      className={styles.dashboardOverview}
      aria-label="إحصائيات طلبات الدعم"
    >
      <div className={styles.supportTotalCards}>
        {kinds.map((kind) => (
          <Link
            key={kind}
            href={supportOverviewHref(
              kind,
              data[kind].workflow_counts
                ? { ...query, storage_state: query.storage_state ?? "all" }
                : query,
            )}
            className={styles.supportTotalCard}
            aria-label={`إجمالي طلبات ${labels[kind]}: ${data[kind].total} — عرض الطلبات`}
          >
            <span className={styles.supportTotalIcon} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="26"
                height="26"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {kind === "individual" ? (
                  <>
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
                  </>
                ) : (
                  <>
                    <path d="M4 21V5l8-3 8 3v16M2 21h20M10 21v-5h4v5M8 7h1m6 0h1M8 11h1m6 0h1" />
                  </>
                )}
              </svg>
            </span>
            <span>
              <span className={styles.supportTotalLabel}>
                إجمالي طلبات {labels[kind]}
              </span>
              <strong data-support-total={kind}>
                {data[kind].total.toLocaleString(withDisplayDigits("ar-EG"))}
              </strong>
              <small>
                الجديد:{" "}
                {(data[kind].by_status.pending ?? 0).toLocaleString(
                  withDisplayDigits("ar-EG"),
                )}
              </small>
              <small>حسب الفترة المحددة · عرض الطلبات ←</small>
            </span>
          </Link>
        ))}
      </div>
      <div className={styles.insights}>
        {kinds.map((kind) => (
          <Card key={kind} className={styles.supportChartCard ?? ""}>
            <h3>تحليل طلبات {labels[kind]}</h3>
            <p className={styles.chartCaption}>
              توزيع الحالات من إجمالي{" "}
              {data[kind].total.toLocaleString(withDisplayDigits("ar-EG"))} طلب
            </p>
            {data[kind].total > 0 ? (
              <dl
                className={styles.statusChart}
                aria-label={`توزيع حالات ${labels[kind]}`}
              >
                {(data[kind].workflow_counts
                  ? [
                      "pending",
                      "waiting_for_documents",
                      "documents_review",
                      "completed",
                      "rejected",
                      "unknown",
                    ]
                  : supportRequestStatuses
                ).map((status) => {
                  const count =
                    (data[kind].workflow_counts ?? data[kind].by_status)[
                      status
                    ] ?? 0;
                  const percentage = (count * 100) / data[kind].total;
                  return (
                    <div key={status}>
                      <dt>
                        {status === "unknown"
                          ? "معالجة تاريخية غير موثقة"
                          : supportRequestStatusLabels[
                              status as SupportRequestStatus
                            ]}
                      </dt>
                      <dd>
                        <span
                          className={styles.statusChartTrack}
                          aria-hidden="true"
                        >
                          <span style={{ width: `${percentage}%` }} />
                        </span>
                        <strong>{count}</strong>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : (
              <p className={styles.chartEmpty}>
                لا توجد طلبات في الفترة المحددة.
              </p>
            )}
            <h4>
              اتجاه الطلبات {data.interval === "day" ? "يوميًا" : "شهريًا"}
            </h4>
            <TrendChart
              points={data[kind].trend}
              interval={data.interval}
              label={labels[kind]}
            />
            {data[kind].undated > 0 && (
              <p className={styles.chartCaption}>
                {data[kind].undated} طلب بلا تاريخ؛ مشمول في الإجمالي ومستبعد من
                الاتجاه الزمني.
              </p>
            )}
            <details className={styles.chartData}>
              <summary>عرض بيانات الرسم في جدول</summary>
              <div className={`${styles.trend} ui-responsive-table-wrap`}>
                <table className="ui-responsive-table">
                  <thead>
                    <tr>
                      <th>الفترة</th>
                      <th>عدد الطلبات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supportTrendSeries(data[kind].trend, data.interval).map(
                      (point) => (
                        <tr key={point.date}>
                          <td dir="ltr" data-label="الفترة">
                            {point.date}
                          </td>
                          <td data-label="عدد الطلبات">{point.count}</td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            </details>
          </Card>
        ))}
      </div>
    </section>
  );
}
