"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";
import { localTimezone } from "@/shared/lib/local-time";
import Link from "next/link";
import { useRequestActivity } from "./request-activity.client";
import {
  categoryLabels,
  categoryDetailHref,
  type RequestCategory,
} from "./request-activity.contracts";
import {
  supportRequestStatusLabels,
  type SupportRequestStatus,
} from "@/features/support-requests/support-requests.contracts";
import {
  feedbackStatusLabels,
  type FeedbackStatus,
} from "@/features/feedback/feedback.contracts";
import styles from "./request-activity.module.css";
export function RequestActivityPanel() {
  const { data, loading, error, retry } = useRequestActivity();
  if (loading)
    return (
      <section className={styles.panel} aria-busy="true">
        <h2>أحدث الطلبات</h2>
        <p role="status">جارٍ تحميل الطلبات…</p>
      </section>
    );
  if (error)
    return (
      <section className={styles.panel}>
        <h2>أحدث الطلبات</h2>
        <p role="alert">تعذر تحديث الطلبات.</p>
        <button type="button" onClick={retry}>
          إعادة المحاولة
        </button>
      </section>
    );
  if (!data) return null;
  const items = Object.entries(data.categories)
    .flatMap(([key, summary]) =>
      (summary?.recent ?? []).map((item) => ({
        ...item,
        category: key as RequestCategory,
      })),
    )
    .sort(
      (a, b) =>
        (Date.parse(b.created_at ?? "") || 0) -
          (Date.parse(a.created_at ?? "") || 0) || b.id - a.id,
    )
    .slice(0, 8);
  return (
    <section className={styles.panel} aria-label="أحدث الطلبات">
      <header>
        <div>
          <span>متابعة الاستقبال</span>
          <h2>أحدث الطلبات</h2>
        </div>
        <button type="button" onClick={retry}>
          تحديث
        </button>
      </header>
      {data.failed.length > 0 && (
        <p role="alert">
          تعذر تحديث بعض الأقسام؛ أرقامها غير متاحة.{" "}
          <button type="button" onClick={retry}>
            إعادة المحاولة
          </button>
        </p>
      )}
      {items.length ? (
        <ol className={styles.timeline}>
          {items.map((item) => (
            <li key={`${item.category}-${item.id}`}>
              <div className={styles.cardTop}>
                <span className={styles.category}>
                  {categoryLabels[item.category]}
                </span>
                <span className={styles.status}>
                  {supportRequestStatusLabels[
                    item.status as SupportRequestStatus
                  ] ?? feedbackStatusLabels[item.status as FeedbackStatus]}
                </span>
              </div>
              <Link
                className={styles.requestLink}
                href={categoryDetailHref(item.category, item.id)}
              >
                طلب <bdi>{item.request_number}</bdi>
              </Link>
              <time dateTime={item.created_at ?? undefined}>
                {item.created_at
                  ? new Date(item.created_at).toLocaleString(
                      withDisplayDigits("ar"),
                      {
                        timeZone: localTimezone,
                        dateStyle: "medium",
                        timeStyle: "short",
                      },
                    )
                  : "دون تاريخ مسجل"}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        <p>لا توجد طلبات حديثة متاحة.</p>
      )}
    </section>
  );
}
