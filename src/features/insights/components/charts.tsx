import { formatArabicNumber } from "@/shared/lib/arabic-format";

import type { DistRow, Kpi, Trend } from "../insights.contracts";
import styles from "./insights.module.css";

export function formatValue(value: number | null, unit = ""): string {
  if (value === null) return "—";
  const text = formatArabicNumber(value, {
    maximumFractionDigits: Number.isInteger(value) ? 0 : 1,
  });
  return unit === "%" ? `${text}%` : text;
}

const months = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

/** "2026-11" → نوفمبر 2026, "2026-11-05" → 5 نوفمبر. */
export function bucketLabel(key: string, long = false): string {
  const [year, month, day] = key.split("-");
  const name = months[Number(month) - 1] ?? key;
  if (!day) return long ? `${name} ${year}` : `${name} ${year?.slice(2)}`;
  return long ? `${Number(day)} ${name} ${year}` : `${Number(day)} ${name}`;
}

/** Is this change good news? null = neither (neutral metric or no change). */
export function changeTone(kpi: Kpi): "good" | "bad" | "flat" {
  if (kpi.change === null || kpi.change === 0 || kpi.better === "neutral")
    return "flat";
  return (kpi.better === "up") === kpi.change > 0 ? "good" : "bad";
}

export function KpiCard({ kpi, lead = false }: { kpi: Kpi; lead?: boolean }) {
  const tone = changeTone(kpi);
  return (
    <article className={`${styles.kpi} ${lead ? styles.kpiLead : ""}`}>
      <span className={styles.kpiLabel}>{kpi.label}</span>
      <strong className={styles.kpiValue}>
        {formatValue(kpi.value, kpi.unit)}
        {kpi.unit && kpi.unit !== "%" && kpi.value !== null && (
          <small>{kpi.unit}</small>
        )}
      </strong>
      {kpi.change !== null ? (
        <span className={`${styles.kpiChange} ${styles[`tone_${tone}`]}`}>
          <span aria-hidden="true">
            {kpi.change > 0 ? "▲" : kpi.change < 0 ? "▼" : "•"}
          </span>
          {formatArabicNumber(Math.abs(kpi.change), {
            maximumFractionDigits: 1,
          })}
          %
          <small>
            عن الفترة السابقة ({formatValue(kpi.previous, kpi.unit)})
          </small>
        </span>
      ) : kpi.hint ? (
        <span className={styles.kpiHint}>{kpi.hint}</span>
      ) : (
        <span className={styles.kpiHint}>
          {kpi.previous === null ? " " : "لا تغيير يُقارن"}
        </span>
      )}
    </article>
  );
}

/** Horizontal bars for a distribution. */
export function BarList({
  rows,
  tone = "primary",
  empty = "لا توجد بيانات في هذه الفترة.",
}: {
  rows: DistRow[];
  tone?: "primary" | "gold" | "muted";
  empty?: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  if (!rows.length || rows.every((row) => row.count === 0))
    return <p className={styles.empty}>{empty}</p>;
  return (
    <ul className={`${styles.barList} ${styles[`bars_${tone}`]}`}>
      {rows.map((row) => (
        <li key={row.key ?? row.label}>
          <span className={styles.barLabel} title={row.label}>
            {row.label}
          </span>
          <span className={styles.barTrack} aria-hidden="true">
            <i
              style={{ inlineSize: `${Math.max(2, (row.count / max) * 100)}%` }}
            />
          </span>
          <span className={styles.barValue}>
            <strong>{formatArabicNumber(row.count)}</strong>
            {row.percent != null && (
              <small>
                {formatArabicNumber(row.percent, { maximumFractionDigits: 1 })}%
              </small>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Trend over time: grouped bars for count series, and an optional line for a
 * series on its own scale (e.g. average rating out of 5).
 */
export function TrendChart({
  trend,
  lineKey,
  lineMax,
  label,
}: {
  trend: Trend;
  lineKey?: string;
  lineMax?: number;
  label: string;
}) {
  const bars = trend.series.filter((series) => series.key !== lineKey);
  const line = trend.series.find((series) => series.key === lineKey);
  const n = trend.buckets.length;
  const total = bars.reduce(
    (sum, series) =>
      sum + series.values.reduce<number>((a, v) => a + (v ?? 0), 0),
    0,
  );
  if (!n || (total === 0 && !line?.values.some((value) => value !== null)))
    return <p className={styles.empty}>لا يوجد نشاط في هذه الفترة.</p>;

  const W = 720;
  const H = 220;
  // RTL: the value axis sits on the right, where time starts.
  const pad = { top: 14, right: 36, bottom: 26, left: 8 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = Math.max(
    1,
    ...bars.flatMap((series) => series.values.map((value) => value ?? 0)),
  );
  // Four equal, whole-number steps (5/10/15/20, 25/50/75/100 …).
  const raw = Math.max(1, max / 4);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const factor =
    [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((f) => f * magnitude >= raw) ?? 10;
  const niceMax = Math.ceil(factor * magnitude) * 4;
  const slot = innerW / n;
  const barW = Math.max(
    2,
    Math.min(26, (slot * 0.7) / Math.max(1, bars.length)),
  );
  const y = (value: number) => pad.top + innerH - (value / niceMax) * innerH;
  const every = Math.max(1, Math.ceil(n / 10));
  const colors = ["var(--color-green)", "var(--color-gold)"];
  // RTL: time runs from the inline start (right) to the end (left).
  const x = (index: number) => pad.left + innerW - (index + 0.5) * slot;
  const points =
    line && lineMax
      ? line.values
          .map((value, index) =>
            value === null
              ? null
              : `${x(index)},${pad.top + innerH - (value / lineMax) * innerH}`,
          )
          .filter(Boolean)
          .join(" ")
      : "";

  return (
    <figure className={styles.chart}>
      <div
        className={styles.chartScroll}
        tabIndex={0}
        role="group"
        aria-label={label}
      >
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
            <g key={ratio}>
              <line
                x1={pad.left}
                x2={W - pad.right}
                y1={pad.top + innerH * (1 - ratio)}
                y2={pad.top + innerH * (1 - ratio)}
                className={styles.gridLine}
              />
              <text
                x={W - pad.right + 6}
                y={pad.top + innerH * (1 - ratio) + 3}
                className={styles.axisText}
                textAnchor="start"
              >
                {formatArabicNumber(Math.round(niceMax * ratio))}
              </text>
            </g>
          ))}
          {trend.buckets.map((bucket, index) => (
            <g key={bucket}>
              {bars.map((series, s) => {
                const value = series.values[index] ?? 0;
                const offset = (s - (bars.length - 1) / 2) * (barW + 2);
                return (
                  <rect
                    key={series.key}
                    x={x(index) - barW / 2 - offset}
                    y={y(value)}
                    width={barW}
                    height={Math.max(0, pad.top + innerH - y(value))}
                    rx={Math.min(3, barW / 2)}
                    fill={colors[s % colors.length]}
                  >
                    <title>{`${bucketLabel(bucket, true)} — ${series.label}: ${formatArabicNumber(value)}`}</title>
                  </rect>
                );
              })}
              {index % every === 0 && (
                <text
                  x={x(index)}
                  y={H - 8}
                  className={styles.axisText}
                  textAnchor="middle"
                >
                  {bucketLabel(bucket)}
                </text>
              )}
            </g>
          ))}
          {points && (
            <>
              <polyline points={points} className={styles.trendLine} />
              {line?.values.map((value, index) =>
                value === null ? null : (
                  <circle
                    key={index}
                    cx={x(index)}
                    cy={pad.top + innerH - (value / (lineMax ?? 1)) * innerH}
                    r={3}
                    className={styles.trendDot}
                  >
                    <title>{`${bucketLabel(trend.buckets[index] ?? "", true)} — ${line.label}: ${formatArabicNumber(value, { maximumFractionDigits: 2 })}`}</title>
                  </circle>
                ),
              )}
            </>
          )}
        </svg>
      </div>
      <figcaption className={styles.legend}>
        {bars.map((series, index) => (
          <span key={series.key}>
            <i style={{ background: colors[index % colors.length] }} />
            {series.label}
          </span>
        ))}
        {line && (
          <span>
            <i className={styles.legendLine} />
            {line.label}
          </span>
        )}
      </figcaption>
      {/* The same numbers as a table, for screen readers and exact reading. */}
      <details className={styles.chartTable}>
        <summary>عرض الأرقام كجدول</summary>
        <div className="ui-responsive-table-wrap">
          <table className="ui-responsive-table">
            <thead>
              <tr>
                <th scope="col">الفترة</th>
                {trend.series.map((series) => (
                  <th scope="col" key={series.key}>
                    {series.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {trend.buckets.map((bucket, index) => (
                <tr key={bucket}>
                  <th scope="row">{bucketLabel(bucket, true)}</th>
                  {trend.series.map((series) => (
                    <td key={series.key} data-label={series.label}>
                      {formatValue(series.values[index] ?? null)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** A ring gauge for a percentage, with an optional target mark. */
export function Gauge({
  value,
  target,
  label,
}: {
  value: number | null;
  target?: number;
  label: string;
}) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(100, value ?? 0)) / 100;
  const tone =
    value === null
      ? "muted"
      : target === undefined || value >= target
        ? "good"
        : value >= target * 0.75
          ? "warn"
          : "bad";
  const angle = ((target ?? 0) / 100) * 2 * Math.PI - Math.PI / 2;
  return (
    <figure className={`${styles.gauge} ${styles[`gauge_${tone}`]}`}>
      <svg
        viewBox="0 0 128 128"
        role="img"
        aria-label={`${label}: ${formatValue(value, "%")}`}
      >
        <circle cx="64" cy="64" r={r} className={styles.gaugeTrack} />
        <circle
          cx="64"
          cy="64"
          r={r}
          className={styles.gaugeValue}
          strokeDasharray={`${c * ratio} ${c}`}
          transform="rotate(-90 64 64)"
        />
        {target !== undefined && (
          <circle
            cx={64 + r * Math.cos(angle)}
            cy={64 + r * Math.sin(angle)}
            r="4"
            className={styles.gaugeTarget}
          >
            <title>{`المستهدف ${target}%`}</title>
          </circle>
        )}
        <text x="64" y="62" textAnchor="middle" className={styles.gaugeNumber}>
          {formatValue(value, "%")}
        </text>
        <text x="64" y="80" textAnchor="middle" className={styles.gaugeCaption}>
          {target !== undefined ? `المستهدف ${target}%` : ""}
        </text>
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
