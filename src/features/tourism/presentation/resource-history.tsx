"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";

import { useEffect, useState } from "react";

import { EmptyState, ErrorState, Skeleton } from "@/shared/components/ui";
import { history, type Audit } from "../application/tourism-operations.client";
import { bookingAuditActionLabel, bookingAuditFields } from "./booking-audit-format";
import { tourismAuditActionLabel } from "./tourism-audit-labels";
import { formatTourismMoney } from "../domain/tourism-money";
import { getTourismStatusLabel } from "../domain/tourism.foundation";
import styles from "./tourism-admin.module.css";

const auditDate = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), { dateStyle: "medium", timeZone: "Africa/Cairo" });
const auditTime = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), { timeStyle: "short", timeZone: "Africa/Cairo" });

export function ResourceHistory({ path, title = "سجل التغييرات" }: { path: string; title?: string }) {
  const isBookingHistory = path.startsWith("bookings/");
  const [items, setItems] = useState<Audit[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void history(path).then((result) => { if (active) setItems(result.data); }).catch((value) => { if (active) setError(value instanceof Error ? value.message : "تعذر تحميل السجل."); });
    return () => { active = false; };
  }, [path]);

  return (
    <section className={styles.bookingHistory} aria-label={title}>
      <h2>{title}</h2>
      {items === null && !error ? <Skeleton /> : error ? (
        <ErrorState title="تعذر تحميل السجل" description={error} />
      ) : !items?.length ? (
        <EmptyState title="لا توجد سجلات" description="لا توجد تغييرات مسجلة." />
      ) : (
        <div className={styles.bookingHistoryList}>
          {items.map((item) => (
            <article className={styles.bookingHistoryItem} key={item.id}>
              <strong>{isBookingHistory ? bookingAuditActionLabel(item.action) : tourismAuditActionLabel(item.action)}</strong>
              <time dateTime={item.created_at}>
                {item.created_at ? <><span>{auditDate.format(new Date(item.created_at))}</span><small>{auditTime.format(new Date(item.created_at))}</small></> : "—"}
              </time>
              {isBookingHistory ? (
                <dl className={styles.bookingHistoryMetadata}>
                  {bookingAuditFields(item.metadata).map((field) => (
                    <div key={field.key}><dt>{field.label}</dt><dd>{field.value}</dd></div>
                  ))}
                </dl>
              ) : (
                <dl className={styles.bookingHistoryMetadata}>
                  {item.old_association_price != null && <div><dt>السعر السابق</dt><dd>{formatTourismMoney(item.old_association_price)}</dd></div>}
                  {item.new_association_price != null && <div><dt>السعر الجديد</dt><dd>{formatTourismMoney(item.new_association_price)}</dd></div>}
                  {item.actor?.name && <div><dt>نفّذ الإجراء</dt><dd>{item.actor.name}</dd></div>}
                  {item.from_status && <div><dt>من</dt><dd>{getTourismStatusLabel(item.from_status)}</dd></div>}
                  {item.to_status && <div><dt>إلى</dt><dd>{getTourismStatusLabel(item.to_status)}</dd></div>}
                  {item.metadata && Object.entries(item.metadata).filter(([key]) => !/path|token|password/i.test(key)).slice(0, 6).map(([key, value]) => <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{String(value)}</dd></div>)}
                </dl>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
