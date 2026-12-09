"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";
import { useEffect, useId, useMemo, useRef } from "react";

import { formatSupportCount } from "./support-list-parts";
import styles from "./support-v5.module.css";

export type SupportTrendPoint = { date: string; count: number };

const monthFormatter = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
  month: "short",
  timeZone: "UTC",
});
const monthLongFormatter = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const dayFormatter = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const dayLongFormatter = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function toDate(value: string): Date | null {
  const parsed = new Date(
    /^\d{4}-\d{2}$/.test(value)
      ? `${value}-01T00:00:00Z`
      : `${value}T00:00:00Z`,
  );
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Short axis label + full accessible label for one period key (Y-m or Y-m-d). */
export function supportTrendLabel(
  value: string,
  interval: "day" | "month",
): { short: string; sub: string; full: string } {
  const date = toDate(value);
  if (!date) return { short: value, sub: "", full: value };
  if (interval === "month")
    return {
      short: monthFormatter.format(date),
      sub: new Intl.NumberFormat(withDisplayDigits("ar-EG"), { useGrouping: false }).format(
        date.getUTCFullYear(),
      ),
      full: monthLongFormatter.format(date),
    };
  return {
    short: dayFormatter.format(date),
    sub: "",
    full: dayLongFormatter.format(date),
  };
}

/** Pure, testable summary of a trend series. */
/** Period key (Y-m or Y-m-d) of "now" in the dashboard time zone, to flag an in-progress last period. */
export function currentSupportPeriod(
  interval: "day" | "month",
  now: Date = new Date(),
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Etc/GMT-3",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return interval === "month" ? parts.slice(0, 7) : parts.slice(0, 10);
}

export function summarizeSupportTrend(points: readonly SupportTrendPoint[]) {
  const total = points.reduce((sum, point) => sum + point.count, 0);
  const peak = points.reduce<SupportTrendPoint | null>(
    (best, point) => (!best || point.count > best.count ? point : best),
    null,
  );
  const last = points.at(-1) ?? null;
  const previous = points.length > 1 ? (points.at(-2) ?? null) : null;
  const change =
    last && previous && previous.count > 0
      ? Math.round(((last.count - previous.count) / previous.count) * 100)
      : null;
  return {
    total,
    peak,
    last,
    previous,
    change,
    average: points.length ? total / points.length : 0,
    max: peak?.count ?? 0,
  };
}

export function SupportTrendPanel({
  points,
  interval,
  undated,
  heading,
}: {
  points: readonly SupportTrendPoint[];
  interval: "day" | "month";
  undated: number;
  /** e.g. "طلبات الأفراد" — used for accessible names. */
  heading: string;
}) {
  const summary = useMemo(() => summarizeSupportTrend(points), [points]);
  // A running month/day is incomplete: comparing it with a full period would mislead.
  const lastIsCurrent = summary.last?.date === currentSupportPeriod(interval);
  const scrollRef = useRef<HTMLDivElement>(null);
  const unit = interval === "day" ? "يوم" : "شهر";
  const titleId = useId();

  // Long series scroll horizontally; start on the most recent period (inline end in RTL).
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollLeft = -element.scrollWidth;
  }, [points]);

  const describe = (point: SupportTrendPoint) =>
    `${supportTrendLabel(point.date, interval).full}: ${formatSupportCount(point.count)} طلب`;

  return (
    <section className={styles.trendCard} aria-labelledby={titleId}>
      <header className={styles.trendHeader}>
        <span className={styles.trendIcon} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M4 19h16M6 16l4-5 3 3 5-7" />
            <circle cx="18" cy="7" r="1.4" />
          </svg>
        </span>
        <div>
          <h2 id={titleId}>
            اتجاه الطلبات
            <span className={styles.trendChip}>
              {interval === "day" ? "يوميًا" : "شهريًا"}
            </span>
          </h2>
          <p>
            عدد {heading} المؤرخة لكل {unit} حسب البحث والفترة الحالية، دون
            الطلبات المحذوفة.
          </p>
        </div>
      </header>

      {points.length ? (
        <>
          <dl className={styles.trendStats}>
            <div>
              <dt>إجمالي الطلبات المؤرخة</dt>
              <dd>{formatSupportCount(summary.total)}</dd>
            </div>
            <div>
              <dt>أعلى {unit}</dt>
              <dd>
                {summary.peak
                  ? `${formatSupportCount(summary.peak.count)}`
                  : "—"}
                {summary.peak && (
                  <small>
                    {supportTrendLabel(summary.peak.date, interval).full}
                  </small>
                )}
              </dd>
            </div>
            <div>
              <dt>
                {lastIsCurrent
                  ? interval === "day"
                    ? "اليوم حتى الآن"
                    : "الشهر الحالي حتى الآن"
                  : `آخر ${unit}`}
              </dt>
              <dd>
                {summary.last ? formatSupportCount(summary.last.count) : "—"}
                {lastIsCurrent && <small>فترة جارية لم تكتمل بعد</small>}
                {!lastIsCurrent && summary.change !== null && (
                  <small
                    className={
                      summary.change > 0
                        ? styles.trendUp
                        : summary.change < 0
                          ? styles.trendDown
                          : undefined
                    }
                  >
                    {summary.change > 0 ? "▲" : summary.change < 0 ? "▼" : "■"}{" "}
                    {formatSupportCount(Math.abs(summary.change))}٪ عن السابق
                  </small>
                )}
              </dd>
            </div>
            <div>
              <dt>المتوسط لكل {unit}</dt>
              <dd>
                {new Intl.NumberFormat(withDisplayDigits("ar-EG"), {
                  maximumFractionDigits: 1,
                }).format(summary.average)}
              </dd>
            </div>
          </dl>

          <div
            ref={scrollRef}
            className={styles.chartScroll}
            tabIndex={0}
            role="img"
            aria-label={`مخطط ${heading}: ${points.map(describe).join("، ")}`}
          >
            <ol
              className={styles.chart}
              style={{ ["--trend-columns" as string]: points.length }}
            >
              {points.map((point) => {
                const label = supportTrendLabel(point.date, interval);
                const height =
                  summary.max > 0
                    ? Math.max(4, Math.round((point.count / summary.max) * 100))
                    : 0;
                const isPeak = summary.peak?.date === point.date;
                return (
                  <li
                    key={point.date}
                    className={isPeak ? styles.chartPeak : undefined}
                    title={describe(point)}
                  >
                    <span className={styles.chartValue}>
                      {formatSupportCount(point.count)}
                    </span>
                    <span className={styles.chartTrack} aria-hidden="true">
                      <i style={{ blockSize: `${height}%` }} />
                    </span>
                    <span className={styles.chartLabel}>
                      {label.short}
                      {label.sub && <small>{label.sub}</small>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <details className={styles.trendData}>
            <summary>عرض البيانات كجدول</summary>
            <div className={styles.trendTableScroll}>
              <div className="ui-responsive-table-wrap">
                <table className="ui-responsive-table">
                  <thead>
                    <tr>
                      <th scope="col">الفترة</th>
                      <th scope="col">عدد الطلبات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {points.map((point) => (
                      <tr key={point.date}>
                        <td data-label="الفترة">
                          {supportTrendLabel(point.date, interval).full}
                        </td>
                        <td data-label="عدد الطلبات">
                          {formatSupportCount(point.count)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </details>
        </>
      ) : (
        <p className={styles.trendEmpty}>
          لا توجد طلبات مؤرخة ضمن البحث أو الفترة الحالية.
        </p>
      )}

      {undated > 0 && (
        <p className={styles.trendNote}>
          {formatSupportCount(undated)} طلب بلا تاريخ، مشمول في الإجمالي دون
          الاتجاه الزمني.
        </p>
      )}
    </section>
  );
}
