"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";

import { useEffect, useState, type ChangeEvent } from "react";
import { Button, EmptyState, ErrorState, Input, Skeleton } from "@/shared/components/ui";
import { listAudits, type Audit } from "../application/tourism-operations.client";
import { tourismAuditActionLabel } from "./tourism-audit-labels";
import styles from "./tourism-admin.module.css";

export function AuditView() {
  const [items, setItems] = useState<Audit[]>();
  const [source, setSource] = useState("");
  const [action, setAction] = useState("");
  const [actorId, setActorId] = useState("");
  const [resourceId, setResourceId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [error, setError] = useState("");
  const reset = (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => { setter(event.target.value); setPage(1); };

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), per_page: "20" });
    if (source) params.set("source", source);
    if (action) params.set("action", action);
    if (actorId) params.set("actor_id", actorId);
    if (resourceId) params.set("resource_id", resourceId);
    if (dateFrom) params.set("date_from", dateFrom);
    if (dateTo) params.set("date_to", dateTo);
    void listAudits(params).then((result) => { setItems(result.data); setLastPage(result.meta.last_page); }).catch((value) => setError(value instanceof Error ? value.message : "تعذر تحميل التدقيق."));
  }, [source, action, actorId, resourceId, dateFrom, dateTo, page]);

  return <div className={styles.page}><h1>سجل نشاط السياحة</h1><div className={styles.toolbar}><label>المصدر<Input value={source} onChange={reset(setSource)} /></label><label>الإجراء<Input value={action} onChange={reset(setAction)} /></label><label>معرّف المنفذ<Input inputMode="numeric" value={actorId} onChange={reset(setActorId)} /></label><label>معرّف المورد<Input inputMode="numeric" value={resourceId} onChange={reset(setResourceId)} /></label><label>من تاريخ<Input type="date" value={dateFrom} onChange={reset(setDateFrom)} /></label><label>إلى تاريخ<Input type="date" value={dateTo} onChange={reset(setDateTo)} /></label></div>{!items && !error ? <Skeleton /> : error ? <ErrorState title="تعذر تحميل التدقيق" description={error} /> : !items?.length ? <EmptyState title="لا توجد سجلات" description="لا توجد نتائج مطابقة." /> : <div className={styles.grid}>{items.map((item) => <article className={styles.card} key={item.id}><strong>{tourismAuditActionLabel(item.action)}</strong><div className={styles.metadata}><div><small>المورد</small>{item.resource ? `${item.resource.type} #${item.resource.id}` : item.source ?? "—"}</div><div><small>نفّذ الإجراء</small>{item.actor?.name ?? "النظام"}</div><div><small>التاريخ</small>{item.created_at ? new Date(item.created_at).toLocaleString(withDisplayDigits("ar-SA")) : "—"}</div></div><small>{item.metadata ? Object.entries(item.metadata).slice(0, 6).map(([key, value]) => `${key.replaceAll("_", " ")}: ${String(value)}`).join(" · ") : "—"}</small></article>)}</div>}<div className={styles.actions}><Button variant="secondary" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>السابق</Button><Button variant="secondary" disabled={page >= lastPage} onClick={() => setPage((value) => value + 1)}>التالي</Button></div></div>;
}
