import { withDisplayDigits } from "@/shared/lib/arabic-format";
import { donationMoney } from "@/shared/components/currency/donation-money-value";
import Link from "next/link";
import { Badge, Card, EmptyState, ErrorState } from "@/shared/components/ui";
import type { ApiFailure, ApiResponse } from "@/core/api/api-response";
import {
  type ProjectPage,
  type DonationsSummary,
  type ProjectQuery,
  projectStatuses,
} from "../domain/donations.contracts";
import { projectsHref } from "../infrastructure/donations.query";
import { formatAcceptanceDate } from "./donations.format";
import styles from "./donations.module.css";
import { DonationsProjectFilters } from "./donations-project-filters";

export function DonationsFailure({ result }: { result: ApiFailure }) {
  const forbidden =
    result.error.status === 403 || result.error.code === "AUTH_FORBIDDEN";
  const unauthorized =
    result.error.status === 401 || result.error.authenticationInvalid;
  return (
    <ErrorState
      title={
        forbidden
          ? "غير مصرح بعرض التبرعات"
          : unauthorized
            ? "انتهت الجلسة"
            : "تعذر تحميل التبرعات"
      }
      description={
        forbidden
          ? "لا تتوفر الصلاحية المطلوبة لحسابك."
          : unauthorized
            ? "يرجى تسجيل الدخول مجدداً."
            : "الخدمة غير متاحة حالياً. أعد المحاولة لاحقاً."
      }
    />
  );
}

export function DonationsOverview({
  total,
  published,
  summary,
}: {
  total: ApiResponse<ProjectPage>;
  published: ApiResponse<ProjectPage>;
  summary?: ApiResponse<DonationsSummary>;
}) {
  if (!total.success) return <DonationsFailure result={total} />;
  return (
    <section dir="rtl" className={styles.stack}>
      <div className={styles.metrics}>
        <Card className={styles.metric ?? ""}>
          <span>إجمالي المشاريع</span>
          <strong>{total.data.meta.total.toLocaleString(withDisplayDigits("ar-EG"))}</strong>
        </Card>
        {published.success ? (
          <Card className={styles.metric ?? ""}>
            <span>المشاريع المنشورة</span>
            <strong>{published.data.meta.total.toLocaleString(withDisplayDigits("ar-EG"))}</strong>
          </Card>
        ) : (
          <DonationsFailure result={published} />
        )}
      </div>
      {summary &&
        (summary.success ? (
          <>
            <Card>
              <div className={styles.sectionHeading}>
                <div>
                  <h2>حالة استقبال التبرعات</h2>
                  <p>حالة النشر وحدها لا تعني أن المشروع يقبل تبرعات جديدة.</p>
                </div>
              </div>
              <div className={styles.campaignMetrics}>
                {(
                  [
                    [
                      "active",
                      "يستقبل تبرعات الآن",
                      "مشاريع متاحة للتبرع ضمن فترة القبول.",
                    ],
                    [
                      "funded",
                      "اكتمل التمويل",
                      "المبلغ المحصل وصل إلى الهدف؛ لا يعني اكتمال التنفيذ.",
                    ],
                    [
                      "expired",
                      "انتهت الفترة دون اكتمال التمويل",
                      "مشاريع ظاهرة للزوار انتهت مدتها ولم تحقق الهدف.",
                    ],
                    [
                      "upcoming",
                      "لم تبدأ الفترة بعد",
                      "مشاريع منشورة تنتظر بداية قبول التبرعات.",
                    ],
                    [
                      "reserved",
                      "السعة محجوزة مؤقتًا",
                      "الحجوزات ليست مبالغ محصلة أو تمويلًا مكتملًا.",
                    ],
                    [
                      "closed",
                      "مغلق للتبرعات",
                      "مشاريع مغلقة دون تصنيف انتهاء موثّق أو تمويل مكتمل.",
                    ],
                  ] as const
                ).map(([key, label, help]) => (
                  <div
                    className={`${styles.campaignMetric} ${styles[key] ?? ""}`}
                    key={key}
                  >
                    <span>{label}</span>
                    <strong>
                      {summary.data.data.campaigns[key].toLocaleString(withDisplayDigits("ar-EG"))}
                    </strong>
                    <small>{help}</small>
                  </div>
                ))}
              </div>
              <p className={styles.overviewNote}>
                التصنيفات السابقة تخص المشاريع الظاهرة للزوار. المسودات
                والمتوقفة والمؤرشفة لا تظهر لهم. اكتمال التمويل له أولوية على
                انتهاء المدة.
              </p>
            </Card>
            <Card>
              <div className={styles.sectionHeading}>
                <div>
                  <h2>حالات النشر والإدارة</h2>
                  <p>توزيع جميع المشاريع حسب حالتها الإدارية الحالية.</p>
                </div>
              </div>
              <div className={styles.lifecycleGrid}>
                {Object.entries(projectStatuses).map(([key, label]) => (
                  <Link
                    className={styles.lifecycleItem}
                    href={`/dashboard/donations/projects?status=${key}`}
                    key={key}
                  >
                    <span>{label}</span>
                    <strong>
                      {summary.data.data.lifecycle[
                        key as keyof typeof projectStatuses
                      ].toLocaleString(withDisplayDigits("ar-EG"))}
                    </strong>
                    <small>عرض المشاريع ←</small>
                  </Link>
                ))}
              </div>
              <p className={styles.overviewNote}>
                المشروع المنتهي قد يبقى «منشورًا» لحين الإغلاق الآمن، لكنه لا
                يقبل تبرعات جديدة. الإغلاق قد ينتظر حسم حجوزات أو مدفوعات
                معلّقة.
              </p>
            </Card>
          </>
        ) : (
          <DonationsFailure result={summary} />
        ))}
      {total.data.meta.total === 0 && (
        <EmptyState title="لا توجد مشاريع تبرعات بعد" />
      )}
      <Link
        className="ui-button ui-button--secondary ui-focus"
        href="/dashboard/donations/projects"
      >
        عرض المشاريع
      </Link>
    </section>
  );
}

export function DonationsProjects({
  paginator,
  query,
  canManage = false,
}: {
  paginator: ProjectPage;
  query: ProjectQuery;
  canManage?: boolean;
}) {
  const { meta, data } = paginator;
  return (
    <section dir="rtl" className={styles.stack}>
      {canManage && (
        <Link
          href="/dashboard/donations/projects/new"
          className="ui-button ui-button--primary ui-focus"
        >
          إضافة مشروع
        </Link>
      )}
      <DonationsProjectFilters key={JSON.stringify(query)} query={query} />
      <p>عدد المشاريع المطابقة: {meta.total.toLocaleString(withDisplayDigits("ar-EG"))}</p>
      {data.length === 0 ? (
        <EmptyState
          title="لا توجد مشاريع مطابقة"
          description="جرّب تغيير عوامل التصفية أو الانتقال إلى الصفحة الأولى."
        />
      ) : (
        <Card>
          <div className="ui-responsive-table-wrap">
            <table className={`${styles.table} ui-responsive-table`}>
              <caption>مشاريع التبرعات</caption>
              <thead>
                <tr>
                  {[
                    "المشروع",
                    "التصنيف والدولة",
                    "الحالة",
                    "المبلغ المستهدف",
                    "المبلغ المحصل والتمويل",
                    "فترة قبول التبرعات",
                  ].map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((project) => (
                  <tr key={project.id}>
                    <td data-label="المشروع">
                      <div>
                        <Link
                          href={`/dashboard/donations/projects/${project.id}`}
                        >
                          {project.title}
                        </Link>
                      </div>
                      <small>
                        <bdi>{project.reference}</bdi>
                      </small>
                      {canManage && (
                        <div>
                          <Link
                            href={`/dashboard/donations/projects/${project.id}/edit`}
                          >
                            تعديل المشروع
                          </Link>
                        </div>
                      )}
                    </td>
                    <td data-label="التصنيف والدولة">
                      <div>{project.category.name ?? "—"}</div>
                      <bdi>{project.country_code ?? "—"}</bdi>
                    </td>
                    <td data-label="الحالة">
                      <Badge>{projectStatuses[project.status]}</Badge>
                    </td>
                    <td data-label="المبلغ المستهدف">
                      <bdi className={styles.money}>
                        {donationMoney(
                          project.target_amount_minor,
                          project.currency,
                        )}
                      </bdi>
                    </td>
                    <td data-label="المبلغ المحصل والتمويل">
                      <bdi className={styles.money}>
                        {donationMoney(
                          project.collected_amount_minor,
                          project.currency,
                        )}
                      </bdi>
                      <div>
                        نسبة التمويل:{" "}
                        <bdi>
                          {project.progress_percent.toLocaleString(withDisplayDigits("ar-EG"))}%
                        </bdi>
                      </div>
                    </td>
                    <td data-label="فترة قبول التبرعات">
                      من {formatAcceptanceDate(project.acceptance_starts_at)}
                      <br />
                      إلى {formatAcceptanceDate(project.acceptance_ends_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <nav className={styles.pagination} aria-label="صفحات المشاريع">
        {meta.current_page > 1 && (
          <Link
            className="ui-button ui-button--secondary ui-focus"
            href={projectsHref(query, meta.current_page - 1)}
          >
            السابق
          </Link>
        )}
        <span aria-current="page">
          الصفحة {meta.current_page.toLocaleString(withDisplayDigits("ar-EG"))} من{" "}
          {meta.last_page.toLocaleString(withDisplayDigits("ar-EG"))}
        </span>
        {meta.current_page < meta.last_page && (
          <Link
            className="ui-button ui-button--secondary ui-focus"
            href={projectsHref(query, meta.current_page + 1)}
          >
            التالي
          </Link>
        )}
      </nav>
    </section>
  );
}
