"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState, ErrorState, Skeleton } from "@/shared/components/ui";
import { listPastTrips, type PastTrip } from "../application/tourism-operations.client";
import { TourismStatusBadge } from "./tourism-operations-ui";
import styles from "./tourism-admin.module.css";

export function PastTripsList() {
  const [items, setItems] = useState<PastTrip[]>();
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const load = async () => { setError(""); try { const result = await listPastTrips(page); setItems(result.data); setLastPage(result.meta?.last_page ?? 1); } catch (reason) { setError(reason instanceof Error ? reason.message : "تعذر تحميل الرحلات السابقة."); } };
  useEffect(() => { let active = true; void listPastTrips(page).then((result) => { if (active) { setItems(result.data); setLastPage(result.meta?.last_page ?? 1); setError(""); } }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "تعذر تحميل الرحلات السابقة."); }); return () => { active = false; }; }, [page]);
  return <main className={styles.page}><div className={styles.actions}><div><h1>الرحلات السابقة</h1><p>مراجعة المحتوى والصور وحالة النشر.</p></div><Link className="ui-button ui-button--primary ui-focus" href="/dashboard/tourism/past-trips/new">إنشاء رحلة سابقة</Link></div>{!items && !error ? <Skeleton /> : error ? <><ErrorState title="تعذر تحميل الرحلات السابقة" description={error} /><button className="ui-button ui-button--secondary" onClick={() => void load()}>إعادة المحاولة</button></> : !items?.length ? <EmptyState title="لا توجد رحلات سابقة" description="أنشئ أول رحلة ثم أضف صورها قبل النشر." /> : <><div className={styles.grid}>{items.map((trip) => { const published = trip.published_at ? new Date(trip.published_at) : null; const publishedLabel = published && !Number.isNaN(published.getTime()) ? new Intl.DateTimeFormat(withDisplayDigits("ar-SA"), { dateStyle: "medium" }).format(published) : "لم تُنشر بعد"; return <article className={styles.card} key={trip.id}>{trip.cover_image && <img src={trip.cover_image} alt={`غلاف ${trip.title}`} loading="lazy" style={{ inlineSize: "100%", maxBlockSize: "14rem", objectFit: "cover", borderRadius: "var(--radius-lg)" }} onError={(event) => { event.currentTarget.hidden = true; }} />}<strong>{trip.title}</strong><TourismStatusBadge value={trip.status} /><p>{trip.description || "لا يوجد وصف بعد."}</p><p>تاريخ النشر: {publishedLabel}</p><div className={styles.actions}><Link className="ui-button ui-button--secondary ui-focus" href={`/dashboard/tourism/past-trips/${trip.id}`}>عرض التفاصيل والصور</Link><Link className="ui-button ui-button--secondary ui-focus" href={`/dashboard/tourism/past-trips/${trip.id}/edit`}>تعديل</Link></div></article>; })}</div>{lastPage > 1 && <div className={styles.actions}><button className="ui-button ui-button--secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>السابق</button><span>صفحة {page} من {lastPage}</span><button className="ui-button ui-button--secondary" disabled={page >= lastPage} onClick={() => setPage((current) => current + 1)}>التالي</button></div>}</>}</main>;
}
