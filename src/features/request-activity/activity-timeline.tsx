"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { withDisplayDigits } from "@/shared/lib/arabic-format";
import {
  supportRequestStatusLabels,
  type SupportRequestStatus,
} from "@/features/support-requests/support-requests.contracts";
import {
  feedbackStatusLabels,
  type FeedbackStatus,
} from "@/features/feedback/feedback.contracts";
import { useRequestActivity } from "./request-activity.client";
import {
  categoryDetailHref,
  categoryLabels,
  type RequestActivity,
  type RequestCategory,
} from "./request-activity.contracts";
import styles from "./activity-timeline.module.css";

export type TimelineEvent = {
  id: number;
  category: RequestCategory;
  request_number: string;
  status: string;
  created_at: string | null;
};

/** Newest first across every enabled category (same records the counters use). */
export function timelineEvents(
  data: RequestActivity | undefined,
  limit = 12,
): TimelineEvent[] {
  if (!data) return [];
  return Object.entries(data.categories)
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
    .slice(0, limit);
}

const units: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

export function relativeTime(iso: string | null, now: number): string {
  const time = Date.parse(iso ?? "");
  if (!time) return "دون تاريخ";
  const seconds = Math.round((time - now) / 1000);
  if (Math.abs(seconds) < 60) return "الآن";
  const formatter = new Intl.RelativeTimeFormat(withDisplayDigits("ar"), {
    numeric: "auto",
  });
  for (const [unit, size] of units)
    if (Math.abs(seconds) >= size)
      return formatter.format(Math.round(seconds / size), unit);
  return "الآن";
}

const statusLabel = (status: string) =>
  supportRequestStatusLabels[status as SupportRequestStatus] ??
  feedbackStatusLabels[status as FeedbackStatus] ??
  status;

const toneByCategory: Record<RequestCategory, string> = {
  individual: styles.toneIndividual ?? "",
  institutional: styles.toneInstitutional ?? "",
  complaint: styles.toneComplaint ?? "",
  suggestion: styles.toneSuggestion ?? "",
};

/** Fixed, quiet live feed beside the page content. Hidden on narrow screens. */
export function ActivityTimeline() {
  const { data, loading, error, retry } = useRequestActivity();
  const [now, setNow] = useState(() => Date.now());
  // Medium screens show a slim rail; this opens the full feed over the content.
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const events = timelineEvents(data);
  const newTotal = data
    ? Object.values(data.categories).reduce(
        (sum, summary) => sum + (summary?.new ?? 0),
        0,
      )
    : 0;

  return (
    <aside
      className={`${styles.timeline} ${open ? styles.open : ""}`}
      aria-label="آخر النشاطات"
    >
      <button
        type="button"
        className={styles.rail}
        aria-expanded={open}
        aria-controls="activity-timeline-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.railDot} aria-hidden="true" />
        <span className={styles.railLabel}>آخر النشاطات</span>
        {newTotal > 0 && (
          <span className={styles.railCount}>
            {newTotal.toLocaleString(withDisplayDigits("ar"))}
          </span>
        )}
      </button>
      <div className={styles.panel} id="activity-timeline-panel">
        <header className={styles.header}>
          <div>
            <h2>آخر النشاطات</h2>
            <span className={styles.live}>
              <span aria-hidden="true" />
              مباشر
            </span>
          </div>
          {newTotal > 0 && (
            <span className={styles.newCount}>
              {newTotal.toLocaleString(withDisplayDigits("ar"))} جديد
            </span>
          )}
          <button
            type="button"
            className={styles.close}
            aria-label="إغلاق آخر النشاطات"
            onClick={() => setOpen(false)}
          >
            ×
          </button>
        </header>

        {!data && loading ? (
          <ol className={styles.list} aria-busy="true">
            {[0, 1, 2, 3].map((item) => (
              <li key={item} className={styles.skeleton} />
            ))}
          </ol>
        ) : !data && error ? (
          <div className={styles.empty}>
            <p role="alert">تعذر تحميل النشاطات.</p>
            <button type="button" onClick={retry}>
              إعادة المحاولة
            </button>
          </div>
        ) : events.length === 0 ? (
          <p className={styles.empty}>لا توجد نشاطات حديثة.</p>
        ) : (
          <ol className={styles.list}>
            {events.map((event) => (
              <li
                key={`${event.category}-${event.id}`}
                className={`${styles.event} ${toneByCategory[event.category]}`}
              >
                <span className={styles.dot} aria-hidden="true" />
                <Link
                  href={categoryDetailHref(event.category, event.id)}
                  className={styles.card}
                  onClick={() => setOpen(false)}
                >
                  <span className={styles.cardTop}>
                    <span className={styles.category}>
                      {categoryLabels[event.category]}
                    </span>
                    <time dateTime={event.created_at ?? undefined}>
                      {relativeTime(event.created_at, now)}
                    </time>
                  </span>
                  <strong>
                    طلب <bdi>{event.request_number}</bdi>
                  </strong>
                  <span className={styles.status}>
                    {statusLabel(event.status)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
}
