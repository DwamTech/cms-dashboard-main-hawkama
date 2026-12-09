"use client";

import Link from "next/link";
import { useAdminShellNavigation } from "@/shared/components/layout/admin-shell";
import { activityNavigationCategories } from "@/features/request-activity/request-activity-navigation";
import { useRequestActivity } from "@/features/request-activity/request-activity.client";
import { RequestActivityPanel } from "@/features/request-activity/request-activity-panel";
import {
  categoryLabels,
  categoryListHref,
} from "@/features/request-activity/request-activity.contracts";
import { SupportDashboard } from "@/features/support-requests/components/support-dashboard";
import { formatArabicNumber } from "@/shared/lib/arabic-format";
import styles from "./dashboard-home-requests.module.css";

/** Shared list APIs supply totals. Detailed trends remain behind the existing report capability. */
export function DashboardHomeRequests({
  supportReportsAvailable,
}: {
  supportReportsAvailable: boolean;
}) {
  const categories = activityNavigationCategories(useAdminShellNavigation());
  const support = categories.filter(
    (category) => category === "individual" || category === "institutional",
  );
  const { data, loading, error, retry } = useRequestActivity();
  if (categories.length === 0) return null;

  return (
    <>
      {support.length > 0 &&
        (supportReportsAvailable && support.length === 2 ? (
          <SupportDashboard />
        ) : (
          <section
            className={styles.summary}
            aria-label="ملخص طلبات الدعم"
            aria-busy={loading || undefined}
          >
            <h2>ملخص طلبات الدعم</h2>
            <div className={styles.cards}>
              {support.map((category) => {
                const counts = data?.categories[category];
                return (
                  <Link
                    key={category}
                    href={categoryListHref(category)}
                    className={styles.card}
                  >
                    <h3>{categoryLabels[category]}</h3>
                    <span>إجمالي الطلبات المتاحة</span>
                    <strong>
                      {counts ? formatArabicNumber(counts.total) : "—"}
                    </strong>
                    <small>
                      {counts
                        ? `${formatArabicNumber(counts.new)} طلب جديد`
                        : loading
                          ? "جارٍ تحميل البيانات…"
                          : "البيانات غير متاحة حاليًا"}
                    </small>
                  </Link>
                );
              })}
            </div>
            {(error ||
              support.some((category) => data?.failed.includes(category))) && (
              <p role="status">
                تعذر تحديث بعض البيانات.{" "}
                <button type="button" onClick={retry}>
                  إعادة المحاولة
                </button>
              </p>
            )}
          </section>
        ))}
      <RequestActivityPanel />
    </>
  );
}
