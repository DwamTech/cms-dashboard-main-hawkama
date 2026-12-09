"use client";
import { formatSupportRequestDate } from "../support-requests.contracts";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { displayDigits } from "@/shared/lib/arabic-format";
import {
  supportRequestStatusLabels,
  type SupportRequestStatus,
} from "../support-requests.contracts";
import {
  ACTIONS,
  ActionIcon,
  SupportStatusActionDialog,
  SupportRequestActionMenu,
  supportRowActions,
  type ActionSpec,
} from "./support-row-actions";
import { SupportPdfLink } from "./support-pdf-link";
import { SupportStatusBadges } from "./support-status-badges";
import styles from "./support-workspace.module.css";

export type WorkspaceFact = {
  label: string;
  value: string | number | null;
  /** Emphasised fact (the amount); drawn larger. */
  lead?: boolean;
};

const OPEN: readonly SupportRequestStatus[] = [
  "pending",
  "waiting_for_documents",
  "documents_review",
];

/** Where the request is on its path; pure, so the page and tests agree. */
export function workflowSteps(status: SupportRequestStatus) {
  const decision =
    status === "completed"
      ? "مقبول ومكتمل"
      : status === "rejected"
        ? "مرفوض"
        : "القرار النهائي";
  const order: Record<string, number> = {
    pending: 0,
    waiting_for_documents: 1,
    documents_review: 2,
    completed: 3,
    rejected: 3,
  };
  const current = order[status] ?? -1;
  return [
    { key: "received", label: "استلام الطلب" },
    { key: "documents", label: "استكمال المستندات" },
    { key: "review", label: "مراجعة المستندات" },
    { key: "decision", label: decision },
  ].map((step, index) => ({
    ...step,
    state:
      current === -1
        ? ("idle" as const)
        : index < current || (index === 3 && current === 3)
          ? ("done" as const)
          : index === current
            ? ("current" as const)
            : ("upcoming" as const),
    rejected: index === 3 && status === "rejected",
  }));
}

/**
 * The top of a request: identity, the two decisions, the PDF and where the
 * request stands. Shared by individual and institutional requests.
 */
export function SupportWorkspaceHeader({
  kind,
  id,
  kindLabel,
  name,
  requestNumber,
  status,
  storageState,
  workflowUnknown = false,
  backHref,
  facts,
  pdf,
  storageActions = false,
  onChanged,
}: {
  kind: "individual" | "institutional";
  id: number;
  kindLabel: string;
  name: string;
  requestNumber: string;
  status: SupportRequestStatus;
  storageState?: import("../support-requests.contracts").SupportStorageState;
  workflowUnknown?: boolean;
  backHref: string;
  facts: WorkspaceFact[];
  pdf: boolean;
  storageActions?: boolean;
  onChanged: (message: string) => void;
}) {
  const [action, setAction] = useState<ActionSpec>();
  const [copied, setCopied] = useState(false);
  const open = storageState !== "trashed" && OPEN.includes(status);
  const steps = workflowSteps(status);

  return (
    <header className={styles.header}>
      <div className={styles.topline}>
        <Link className={styles.back} href={backHref}>
          <span aria-hidden="true">→</span> العودة إلى الطلبات
        </Link>
        <span className={styles.kind}>{kindLabel}</span>
      </div>

      <div className={styles.identity}>
        <span className={styles.avatar} aria-hidden="true">
          {name.trim().charAt(0)}
        </span>
        <div className={styles.who}>
          <h1>{name}</h1>
          <div className={styles.meta}>
            <SupportStatusBadges
              status={status}
              storage={storageState}
              workflowUnknown={workflowUnknown}
              showActiveStorage
            />
            <button
              type="button"
              className={styles.reference}
              title="نسخ رقم الطلب"
              onClick={() => {
                void navigator.clipboard?.writeText(requestNumber).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                });
              }}
            >
              <span>رقم الطلب</span>
              <bdi dir="ltr">{requestNumber}</bdi>
              <small aria-live="polite">{copied ? "تم النسخ" : "نسخ"}</small>
            </button>
          </div>
        </div>

        <div className={styles.actions}>
          {open && (
            <div
              className={styles.decisions}
              role="group"
              aria-label="قرار الطلب"
            >
              {[ACTIONS.accept, ACTIONS.reject].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.decision} ${styles[`decision_${item.id}`] ?? ""}`}
                  onClick={() => setAction(item)}
                >
                  <ActionIcon id={item.id} />
                  {item.id === "accept" ? "قبول الطلب" : "رفض الطلب"}
                </button>
              ))}
            </div>
          )}
          {pdf && (
            <SupportPdfLink
              kind={kind}
              id={String(id)}
              prominent
              className={styles.pdf ?? ""}
            />
          )}
          {storageActions && (
            <SupportRequestActionMenu
              actions={supportRowActions(status, true, storageState).filter(
                ({ id }) => id !== "accept" && id !== "reject",
              )}
              requestNumber={requestNumber}
              onSelect={setAction}
            />
          )}
        </div>
      </div>

      <ol
        className={`${styles.stepper} ${steps[0]?.state === "idle" ? styles.stepperIdle : ""}`}
        aria-label="مسار الطلب"
      >
        {steps.map((step, index) => (
          <li
            key={step.key}
            className={`${styles.step} ${styles[`step_${step.state}`] ?? ""} ${step.rejected ? styles.stepRejected : ""}`}
            aria-current={step.state === "current" ? "step" : undefined}
          >
            <span className={styles.stepDot} aria-hidden="true">
              {step.state === "done" ? (step.rejected ? "×" : "✓") : index + 1}
            </span>
            <span>{step.label}</span>
          </li>
        ))}
        {steps[0]?.state === "idle" && (
          <li className={styles.stepNote}>
            الطلب{" "}
            {workflowUnknown
              ? "حالة المعالجة التاريخية غير موثقة"
              : supportRequestStatusLabels[status]}{" "}
            حاليًا خارج مسار المعالجة.
          </li>
        )}
      </ol>

      <dl className={styles.facts}>
        {facts.map((fact) => (
          <div
            key={fact.label}
            className={fact.lead ? styles.factLead : undefined}
          >
            <dt>{fact.label}</dt>
            <dd dir="auto">
              {fact.value === null || fact.value === ""
                ? "غير متوفر"
                : displayDigits(String(fact.value))}
            </dd>
          </div>
        ))}
      </dl>

      {action && (
        <SupportStatusActionDialog
          kind={kind}
          id={id}
          requestNumber={requestNumber}
          name={name}
          status={status}
          action={action}
          onClose={() => setAction(undefined)}
          onDone={(message) => {
            setAction(undefined);
            onChanged(message);
          }}
        />
      )}
    </header>
  );
}

/** Jump links to each section; stays visible while the page scrolls. */
export function SupportSectionNav({
  sections,
}: {
  sections: Array<{ id: string; label: string; count?: number }>;
}) {
  return (
    <nav className={styles.sectionNav} aria-label="أقسام الطلب">
      {sections.map((section) => (
        <a key={section.id} href={`#${section.id}`}>
          {section.label}
          {section.count !== undefined && (
            <b>{displayDigits(String(section.count))}</b>
          )}
        </a>
      ))}
    </nav>
  );
}

export function SupportAttachments({
  files,
  hrefFor,
}: {
  files: Array<{ field: string; label: string }>;
  hrefFor: (field: string) => string;
}) {
  return (
    <section className={styles.panel} id="support-attachments" tabIndex={-1}>
      <h2>
        المستندات المرفقة <small>({displayDigits(String(files.length))})</small>
      </h2>
      {files.length ? (
        <ul className={styles.files}>
          {files.map((file) => (
            <li key={file.field}>
              <a
                href={hrefFor(file.field)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 3h7l5 5v13H7z" />
                  <path d="M14 3v5h5" />
                </svg>
                <span>
                  <strong>{file.label}</strong>
                  <small>فتح في نافذة جديدة</small>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>لا توجد مستندات مرفقة.</p>
      )}
    </section>
  );
}

export function SupportTimelineCard({
  received,
  updated,
  events = [],
  timeZone,
}: {
  received: string;
  updated: string;
  events?: import("../support-requests.contracts").SupportHistoryEvent[];
  timeZone?: string;
}) {
  return (
    <section className={styles.panel}>
      <h2>السجل الزمني</h2>
      <ol className={styles.timeline}>
        <li>
          <span>تاريخ الاستلام</span>
          <strong>{received}</strong>
        </li>
        {events.map((event) => (
          <li key={event.id}>
            <span>
              {event.category === "storage"
                ? ({
                    archive: "أرشفة",
                    unarchive: "إلغاء الأرشفة",
                    trash: "نقل إلى المحذوفات",
                    restore: "استعادة",
                  }[event.action] ?? "تغيير موضع التخزين")
                : event.action === "created"
                  ? "إنشاء الطلب"
                  : "تغيير حالة المعالجة"}
              {event.category === "workflow" && event.to_status
                ? ` — ${supportRequestStatusLabels[event.to_status as SupportRequestStatus] ?? event.to_status}`
                : " — قرار المعالجة محفوظ"}
            </span>
            <strong>
              {formatSupportRequestDate(event.created_at, timeZone)}
            </strong>
          </li>
        ))}
        <li>
          <span>آخر تحديث</span>
          <strong>{updated}</strong>
        </li>
      </ol>
    </section>
  );
}

export function SupportWorkspaceLayout({
  main,
  aside,
}: {
  main: ReactNode;
  aside: ReactNode;
}) {
  return (
    <div className={styles.layout}>
      <div className={styles.main}>{main}</div>
      <aside className={styles.aside}>{aside}</aside>
    </div>
  );
}

export { styles as workspaceStyles };
