import type { ReactNode } from "react";

import { formatArabicNumber } from "@/shared/lib/arabic-format";

import type {
  Attention,
  DomainData,
  DomainKey,
  Insights,
  Kpi,
} from "../insights.contracts";
import { BarList, Gauge, KpiCard, TrendChart, formatValue } from "./charts";
import styles from "./insights.module.css";

export function Card({
  title,
  subtitle,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <section className={`${styles.card} ${wide ? styles.cardWide : ""}`}>
      <header className={styles.cardHead}>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </header>
      {children}
    </section>
  );
}

export function KpiGrid({ kpis, lead = 0 }: { kpis: Kpi[]; lead?: number }) {
  return (
    <div className={styles.kpiGrid}>
      {kpis.map((kpi, index) => (
        <KpiCard key={kpi.key} kpi={kpi} lead={index < lead} />
      ))}
    </div>
  );
}

export function AttentionList({
  items,
  empty,
}: {
  items: Attention[];
  empty?: string;
}) {
  if (!items.length)
    return empty ? (
      <p className={styles.allGood}>
        <span aria-hidden="true">✓</span>
        {empty}
      </p>
    ) : null;
  return (
    <ul className={styles.attention}>
      {items.map((item, index) => (
        <li
          key={index}
          className={
            item.level === "danger"
              ? styles.attentionDanger
              : styles.attentionWarning
          }
        >
          <span aria-hidden="true">{item.level === "danger" ? "!" : "•"}</span>
          <div>
            {item.domain_label && <small>{item.domain_label}</small>}
            <p>{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Highlights({ items, notes }: { items: string[]; notes: string[] }) {
  if (!items.length && !notes.length) return null;
  return (
    <div className={styles.summaryBox}>
      {items.length > 0 && (
        <>
          <h2>الخلاصة</h2>
          <ul>
            {items.map((text, index) => (
              <li key={index}>{text}</li>
            ))}
          </ul>
        </>
      )}
      {notes.map((text, index) => (
        <p key={index} className={styles.note}>
          {text}
        </p>
      ))}
    </div>
  );
}

function DomainIntro<K extends DomainKey>({
  data,
  lead = 3,
}: {
  data: DomainData<K>;
  lead?: number;
}) {
  return (
    <>
      <KpiGrid kpis={data.kpis} lead={lead} />
      <Highlights items={data.highlights} notes={data.notes} />
      {data.attention.length > 0 && (
        <Card title="يحتاج انتباه الإدارة" wide>
          <AttentionList items={data.attention} />
        </Card>
      )}
    </>
  );
}

const days = (value: number | null) =>
  value === null
    ? "—"
    : `${formatArabicNumber(value, { maximumFractionDigits: 1 })} يوم`;

/* ───────────── Overview ───────────── */

const overviewPicks: Record<DomainKey, string[]> = {
  support: ["received", "completion_rate", "average_days", "backlog"],
  feedback: ["received", "resolution_rate", "average_days", "backlog"],
  satisfaction: ["csat", "average", "count", "dissatisfied"],
  governance: ["score", "published", "missing", "overdue"],
  content: ["published", "views", "total"],
};

export function OverviewPanel({
  data,
  onOpen,
}: {
  data: Insights;
  onOpen: (key: DomainKey) => void;
}) {
  return (
    <div className={styles.stack}>
      <Card
        title="يحتاج انتباه الإدارة"
        subtitle="مؤشرات خرجت عن المستهدف في الفترة المختارة"
        wide
      >
        <AttentionList
          items={data.attention}
          empty="كل المؤشرات ضمن المستهدف في هذه الفترة."
        />
      </Card>
      <div className={styles.domainGrid}>
        {data.enabled.map(({ key, label }) => {
          const domain = data.domains[key];
          if (!domain) return null;
          const picks = overviewPicks[key]
            .map((pick) => domain.kpis.find((kpi) => kpi.key === pick))
            .filter((kpi): kpi is Kpi => Boolean(kpi));
          return (
            <article key={key} className={styles.domainCard}>
              <header>
                <h2>{label}</h2>
                {domain.attention.length > 0 && (
                  <span className={styles.badgeWarn}>
                    {formatArabicNumber(domain.attention.length)} تنبيه
                  </span>
                )}
              </header>
              <dl>
                {picks.map((kpi) => (
                  <div key={kpi.key}>
                    <dt>{kpi.label}</dt>
                    <dd>
                      {formatValue(kpi.value, kpi.unit)}
                      {kpi.unit && kpi.unit !== "%" && kpi.value !== null && (
                        <small> {kpi.unit}</small>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              {domain.highlights[0] && (
                <p className={styles.domainLine}>{domain.highlights[0]}</p>
              )}
              <button
                type="button"
                className={styles.linkButton}
                onClick={() => onOpen(key)}
              >
                التفاصيل والتحليل
                <span aria-hidden="true">←</span>
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────── Support ───────────── */

export function SupportPanel({ data }: { data: DomainData<"support"> }) {
  return (
    <div className={styles.stack}>
      <DomainIntro data={data} />
      <div className={styles.grid}>
        <Card
          title="الطلبات المستلمة والمحسومة"
          subtitle="حسب تاريخ الاستلام وتاريخ القرار"
          wide
        >
          <TrendChart trend={data.trend} label="اتجاه طلبات الدعم" />
        </Card>
        <Card title="حسب نوع الطلب" wide>
          <div className="ui-responsive-table-wrap">
            <table className={`ui-responsive-table ${styles.table}`}>
              <thead>
                <tr>
                  <th scope="col">النوع</th>
                  <th scope="col">المستلم</th>
                  <th scope="col">المحسوم</th>
                  <th scope="col">مقبول</th>
                  <th scope="col">مرفوض</th>
                  <th scope="col">قيد المعالجة</th>
                  <th scope="col">متوسط المدة</th>
                  <th scope="col">المبالغ المطلوبة</th>
                </tr>
              </thead>
              <tbody>
                {data.kinds.map((row) => (
                  <tr key={row.key}>
                    <th scope="row">{row.label}</th>
                    <td data-label="المستلم">
                      {formatArabicNumber(row.received)}
                    </td>
                    <td data-label="المحسوم">
                      {formatArabicNumber(row.decided)}
                    </td>
                    <td data-label="مقبول">
                      {formatArabicNumber(row.completed)}
                    </td>
                    <td data-label="مرفوض">
                      {formatArabicNumber(row.rejected)}
                    </td>
                    <td data-label="قيد المعالجة">
                      {formatArabicNumber(row.backlog)}
                    </td>
                    <td data-label="متوسط المدة">{days(row.average_days)}</td>
                    <td data-label="المبالغ المطلوبة">
                      {row.amount
                        ? `${formatArabicNumber(row.amount)} ر.س`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="توزيع الحالات" subtitle="للطلبات المستلمة في الفترة">
          <BarList rows={data.status_distribution} />
        </Card>
        <Card title="أعمار الطلبات المفتوحة" subtitle="منذ الاستلام حتى اليوم">
          <BarList
            rows={data.aging}
            tone="gold"
            empty="لا توجد طلبات مفتوحة."
          />
        </Card>
        <Card title="أكثر أنواع الدعم طلبًا">
          <BarList rows={data.top_support_types} />
        </Card>
        <Card title="المدن الأكثر طلبًا">
          <BarList rows={data.top_cities} tone="muted" />
        </Card>
        {data.top_project_types.length > 0 && (
          <Card title="أنواع مشاريع الجهات">
            <BarList rows={data.top_project_types} />
          </Card>
        )}
        <Card title="مدة المعالجة">
          <dl className={styles.facts}>
            <div>
              <dt>المتوسط</dt>
              <dd>
                {days(
                  data.kpis.find((kpi) => kpi.key === "average_days")?.value ??
                    null,
                )}
              </dd>
            </div>
            <div>
              <dt>الوسيط</dt>
              <dd>{days(data.median_days)}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}

/* ───────────── Complaints & suggestions ───────────── */

export function FeedbackPanel({ data }: { data: DomainData<"feedback"> }) {
  return (
    <div className={styles.stack}>
      <DomainIntro data={data} />
      <div className={styles.grid}>
        <Card title="المستلم والمغلق" subtitle="الشكاوى والمقترحات معًا" wide>
          <TrendChart trend={data.trend} label="اتجاه الشكاوى والمقترحات" />
        </Card>
        <Card title="الشكاوى مقابل المقترحات" wide>
          <div className="ui-responsive-table-wrap">
            <table className={`ui-responsive-table ${styles.table}`}>
              <thead>
                <tr>
                  <th scope="col">النوع</th>
                  <th scope="col">المستلم</th>
                  <th scope="col">الفترة السابقة</th>
                  <th scope="col">مغلق</th>
                  <th scope="col">محلول</th>
                  <th scope="col">مفتوح</th>
                  <th scope="col">متوسط المعالجة</th>
                </tr>
              </thead>
              <tbody>
                {data.types.map((row) => (
                  <tr key={row.key}>
                    <th scope="row">{row.label}</th>
                    <td data-label="المستلم">
                      {formatArabicNumber(row.received)}
                    </td>
                    <td data-label="الفترة السابقة">
                      {row.previous === null
                        ? "—"
                        : formatArabicNumber(row.previous)}
                    </td>
                    <td data-label="مغلق">{formatArabicNumber(row.decided)}</td>
                    <td data-label="محلول">
                      {formatArabicNumber(row.resolved)}
                    </td>
                    <td data-label="مفتوح">
                      {formatArabicNumber(row.backlog)}
                    </td>
                    <td data-label="متوسط المعالجة">
                      {days(row.average_days)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card
          title="التصنيفات الأكثر تكرارًا"
          subtitle="تساعد على معالجة الأسباب الجذرية"
        >
          <BarList rows={data.categories} tone="gold" />
        </Card>
        <Card title="توزيع الحالات">
          <BarList rows={data.status_distribution} />
        </Card>
        <Card title="أعمار البلاغات المفتوحة">
          <BarList
            rows={data.aging}
            tone="gold"
            empty="لا توجد بلاغات مفتوحة."
          />
        </Card>
        <Card title="مدة المعالجة">
          <dl className={styles.facts}>
            <div>
              <dt>المتوسط</dt>
              <dd>
                {days(
                  data.kpis.find((kpi) => kpi.key === "average_days")?.value ??
                    null,
                )}
              </dd>
            </div>
            <div>
              <dt>الوسيط</dt>
              <dd>{days(data.median_days)}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}

/* ───────────── Satisfaction ───────────── */

export function SatisfactionPanel({
  data,
  target,
}: {
  data: DomainData<"satisfaction">;
  target: number;
}) {
  const csat = data.kpis.find((kpi) => kpi.key === "csat")?.value ?? null;
  return (
    <div className={styles.stack}>
      <div className={styles.satisfactionHead}>
        <Gauge
          value={csat}
          target={target}
          label="مؤشر رضا المستفيدين (CSAT)"
        />
        <KpiGrid kpis={data.kpis.filter((kpi) => kpi.key !== "csat")} />
      </div>
      <Highlights items={data.highlights} notes={data.notes} />
      {data.attention.length > 0 && (
        <Card title="يحتاج انتباه الإدارة" wide>
          <AttentionList items={data.attention} />
        </Card>
      )}
      <div className={styles.grid}>
        <Card title="متوسط التقييم وعدد التقييمات" subtitle="المتوسط من 5" wide>
          <TrendChart
            trend={data.trend}
            lineKey="average"
            lineMax={5}
            label="اتجاه الرضا"
          />
        </Card>
        <Card title="توزيع التقييمات" subtitle="من 5 نجوم إلى نجمة واحدة">
          <BarList rows={data.distribution} tone="gold" />
        </Card>
        <Card title="كيف يُحسب المؤشر">
          <p className={styles.method}>
            مؤشر الرضا هو نسبة التقييمات 4 و5 من إجمالي التقييمات في الفترة، وهو
            المقياس المعتاد في تقارير رضا المستفيدين. التقييمات 1 و2 تُحسب غير
            راضية وتستحق المتابعة.
          </p>
        </Card>
      </div>
    </div>
  );
}

/* ───────────── Content ───────────── */

export function ContentPanel({ data }: { data: DomainData<"content"> }) {
  return (
    <div className={styles.stack}>
      <DomainIntro data={data} />
      <div className={styles.grid}>
        <Card title="المنشور خلال الفترة" wide>
          <TrendChart trend={data.trend} label="اتجاه النشر" />
        </Card>
        <Card title="حسب القسم">
          <BarList rows={data.sections} />
        </Card>
        <Card title="الأكثر قراءة" subtitle="إجمالي المشاهدات">
          <BarList rows={data.top} tone="gold" />
        </Card>
      </div>
    </div>
  );
}
