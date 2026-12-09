"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { z } from "zod";
import { Button } from "@/shared/components/ui";
import {
  formatSupportRequestDate,
  previousSupportRequestsSchema,
} from "../support-requests.contracts";
import { SupportStatusBadges } from "./support-status-badges";
import workspace from "./support-workspace.module.css";
import styles from "./previous-support-requests.module.css";

type Props = {
  kind: "individual" | "institutional";
  id: number;
  timezone?: string;
};
type Result = z.infer<typeof previousSupportRequestsSchema>;
type LoadState =
  { phase: "loading" | "error" } | { phase: "ready"; result: Result };

export function PreviousSupportRequests(props: Props) {
  const [open, setOpen] = useState(false);
  const heading = useId();
  const panel = useId();
  return (
    <section className={workspace.panel} aria-labelledby={heading}>
      <div className={styles.header}>
        <div>
          <h2 id={heading}>طلبات الدعم السابقة</h2>
          <p>راجع الطلبات المرتبطة ببيانات المستفيد المسجلة في هذا الطلب.</p>
        </div>
        <Button
          variant="secondary"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen(!open)}
        >
          {open ? "إخفاء الطلبات" : "عرض الطلبات السابقة"}
        </Button>
      </div>
      <div id={panel} hidden={!open}>
        {open && <PreviousList {...props} />}
      </div>
    </section>
  );
}

function PreviousList({ kind, id, timezone }: Props) {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ phase: "loading" });
  useEffect(() => {
    const signal = new AbortController();
    fetch(`/api/support-request-history/${kind}/${id}?page=${page}`, {
      cache: "no-store",
      signal: signal.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const body = await response.json();
        const data = previousSupportRequestsSchema.parse(body.data);
        if (
          data.page !== page ||
          data.items.some((item) => item.type !== kind || item.id === id)
        )
          throw new Error();
        if (!signal.signal.aborted) setState({ phase: "ready", result: data });
      })
      .catch(() => {
        if (!signal.signal.aborted) setState({ phase: "error" });
      });
    return () => signal.abort();
  }, [id, kind, page, attempt]);

  const navigate = (target: number) => {
    setState({ phase: "loading" });
    setPage(target);
  };

  if (state.phase === "loading")
    return <p role="status">جارٍ تحميل الطلبات السابقة…</p>;
  if (state.phase === "error")
    return (
      <div className={styles.message}>
        <p role="alert">
          تعذر عرض الطلبات السابقة. راجع الصلاحية أو حاول مرة أخرى.
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            setState({ phase: "loading" });
            setAttempt((n) => n + 1);
          }}
        >
          إعادة المحاولة
        </Button>
      </div>
    );
  if (state.phase !== "ready") return null;
  const { result } = state;
  const href =
    kind === "individual"
      ? "/dashboard/support-requests"
      : "/dashboard/support-requests/institutional";

  return (
    <div className={styles.body}>
      {result.state !== "ready" || !result.items.length ? (
        <p role="status">
          {result.state === "identity_unavailable"
            ? "لا تتوفر بيانات الهوية والاتصال اللازمة للمطابقة على هذا الطلب."
            : result.state === "history_unavailable"
              ? "تعذر إكمال المطابقة ضمن حد مراجعة السجل."
              : "لا توجد طلبات مطابقة متاحة للعرض."}
        </p>
      ) : (
        <ul className={styles.list}>
          {result.items.map((item) => (
            <li key={item.id} className={styles.row}>
              <div>
                <Link href={`${href}/${item.id}`} className={styles.link}>
                  طلب <bdi dir="ltr">{item.request_number}</bdi>
                </Link>
                <p>
                  {kind === "individual" ? "فرد" : "مؤسسة"} ·{" "}
                  <time dateTime={item.created_at ?? undefined}>
                    {formatSupportRequestDate(item.created_at, timezone)}
                  </time>
                </p>
              </div>
              <SupportStatusBadges
                status={item.workflow_status ?? "archived"}
                workflowUnknown={item.workflow_status === null}
                storage={item.storage_state}
                showActiveStorage
              />
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || result.has_more) && (
        <nav className={styles.pagination} aria-label="صفحات الطلبات السابقة">
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => navigate(page - 1)}
          >
            السابق
          </Button>
          <span aria-live="polite">صفحة {page}</span>
          <Button
            variant="secondary"
            disabled={!result.has_more}
            onClick={() => navigate(page + 1)}
          >
            التالي
          </Button>
        </nav>
      )}
    </div>
  );
}
