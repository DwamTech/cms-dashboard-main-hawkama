"use client";
import { useId, useState } from "react";
import { Button } from "@/shared/components/ui";
import type { SupportRequestQuery } from "../support-requests.contracts";
import styles from "./support-v5.module.css";

/** The report endpoint for one request type; the type decides the BFF route, nothing else. */
export function buildSupportReportUrl(
  kind: "individual" | "institutional",
  query: SupportRequestQuery = {},
  options: { id?: string; format?: "summary" | "detailed" } = {},
): string {
  const params = new URLSearchParams();
  for (const key of [
    "search",
    "status",
    "storage_state",
    "date_from",
    "date_to",
  ] as const)
    if (query[key]) params.set(key, String(query[key]));
  if (!options.id) params.set("format", options.format ?? "summary");
  return `/api/support-reports/${kind}/${options.id ? `${options.id}/pdf` : "export"}?${params}`;
}

export function SupportPdfLink({
  kind,
  id,
  query = {},
  format = "summary",
  className,
  prominent = false,
}: {
  kind: "individual" | "institutional";
  id?: string;
  query?: SupportRequestQuery;
  format?: "summary" | "detailed";
  className?: string;
  /** Large two-line button for the request page header. */
  prominent?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const errorId = useId();
  async function download() {
    setBusy(true);
    setError("");
    try {
      const result = await fetch(
        buildSupportReportUrl(kind, query, {
          ...(id ? { id } : {}),
          format,
        }),
        { cache: "no-store" },
      );
      if (!result.ok)
        throw new Error(
          result.status === 422
            ? format === "detailed"
              ? "ضيّق الفلاتر أو حجم النصوص ثم أعد المحاولة (حتى 200 طلب تفصيلي)."
              : "ضيّق الفلاتر أو حجم النصوص ثم أعد المحاولة (حتى 5000 طلب مختصر)."
            : "تعذر تنزيل التقرير. تحقق من الصلاحية والجلسة.",
        );
      const blob = await result.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `support-${kind}-${id ?? format}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "تعذر تنزيل التقرير.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className={`${styles.pdfAction} ${className ?? ""}`}>
      <Button
        type="button"
        variant="secondary"
        className={`${styles.pdfButton} ${format === "detailed" && !id ? styles.pdfDetailed : ""} ${prominent ? styles.pdfProminent : ""}`}
        disabled={busy}
        loading={busy}
        aria-describedby={error ? errorId : undefined}
        onClick={() => void download()}
      >
        {!busy && (
          <svg
            className={styles.pdfIcon}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M7 3h7l5 5v13H7z" />
            <path d="M14 3v5h5" />
            <path d="M12 11v6m-2.5-2.5L12 17l2.5-2.5" />
          </svg>
        )}
        <span className={prominent ? styles.pdfLabel : undefined}>
          {busy ? (
            "جاري إعداد PDF…"
          ) : id && prominent ? (
            <>
              <strong>تنزيل PDF لهذا الطلب</strong>
              <small>ملف الطلب كاملًا في صفحة واحدة غالبًا</small>
            </>
          ) : id ? (
            "PDF لهذا الطلب"
          ) : format === "detailed" ? (
            "PDF تفصيلي لجميع النتائج"
          ) : (
            "PDF مختصر لجميع النتائج"
          )}
        </span>
      </Button>
      {error && (
        <span id={errorId} className={styles.pdfError} role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
