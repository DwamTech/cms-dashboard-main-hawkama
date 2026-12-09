import { withDisplayDigits } from "@/shared/lib/arabic-format";
import type { FormEventHandler, ReactNode } from "react";

import { PageContainer } from "@/shared/components/layout/page-container";
import { Button, HeroSection } from "@/shared/components/ui";
import {
  supportRequestStatuses,
  supportRequestStatusLabels,
} from "../support-requests.contracts";
import styles from "./support-management.module.css";

/**
 * Presentation-only building blocks shared by the individual and institutional
 * support management pages. They own layout and visual consistency only: data
 * loading, API clients, filters, permissions and PDF wiring stay in each page's
 * own controller so the two request types keep their separate contracts.
 */

export const formatSupportCount = (value: number): string =>
  value.toLocaleString(withDisplayDigits("ar-EG"));

export function SupportListShell({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PageContainer
      header={
        <HeroSection
          className={styles.hero ?? ""}
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={actions}
          leading={
            <span className={styles.heroIcon} aria-hidden="true">
              ◇
            </span>
          }
        />
      }
    >
      <div className={styles.page} dir="rtl">
        {children}
      </div>
    </PageContainer>
  );
}

export function SupportKpiGrid({
  heading,
  total,
  byStatus,
  byStorage,
}: {
  /** Accessible name, e.g. "طلبات الأفراد". */
  heading: string;
  total: number;
  byStatus: Readonly<Record<string, number>>;
  byStorage?: Readonly<Record<string, number>> | undefined;
}) {
  return (
    <section className={styles.kpis} aria-label={`إحصائيات ${heading}`}>
      <article className={styles.kpiTotal}>
        <span>إجمالي الطلبات المطابقة</span>
        <strong>{formatSupportCount(total)}</strong>
        <small>حسب البحث والفترة الحالية</small>
      </article>
      <ul className={styles.kpiList}>
        {supportRequestStatuses.map((status) => {
          const count =
            status === "archived" && byStorage
              ? (byStorage.archived ?? 0)
              : (byStatus[status] ?? 0);
          const share = total > 0 ? Math.min(100, (count / total) * 100) : 0;
          return (
            <li
              key={status}
              className={`${styles.kpi} ${styles[`kpi_${status}`] ?? ""}`}
            >
              <span>
                {supportRequestStatusLabels[status]}
                {status === "archived" && byStorage ? " (تخزين)" : ""}
              </span>
              <strong>{formatSupportCount(count)}</strong>
              <span className={styles.kpiBar} aria-hidden="true">
                <i style={{ inlineSize: `${share}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
      {(byStatus.unknown ?? 0) > 0 && (
        <p role="note">
          {formatSupportCount(byStatus.unknown!)} طلب بحالة معالجة تاريخية غير
          موثقة. الأرشفة موضع تخزين مستقل عن قرار المعالجة.
        </p>
      )}
    </section>
  );
}

export function SupportSearchField({
  label,
  value,
  placeholder,
  onChange,
  onClear,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  /** Optional: shows the clear (×) button only when provided. */
  onClear?: () => void;
}) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      <div className={styles.searchControl}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m16 16 4 4" />
        </svg>
        <input
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
        {value && onClear && (
          <button type="button" aria-label="مسح البحث" onClick={onClear}>
            ×
          </button>
        )}
      </div>
    </label>
  );
}

export function SupportStatusField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className={`${styles.field} ${styles.statusField}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function SupportFilterPanel({
  search,
  status,
  submit,
  onSubmit,
  period,
  exports,
  onClearAll,
  canClearAll = false,
}: {
  search: ReactNode;
  status: ReactNode;
  /** Page-specific submit control (institutional keeps its explicit search button). */
  submit?: ReactNode;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  period?: ReactNode;
  exports?: ReactNode;
  onClearAll?: () => void;
  canClearAll?: boolean;
}) {
  const controls = (
    <>
      {search}
      {status}
      {submit}
    </>
  );
  return (
    <section className={styles.filterPanel} aria-label="البحث والتصفية">
      <h2 className={styles.panelTitle}>
        البحث والتصفية <small>صِل إلى الطلب المطلوب بسرعة</small>
      </h2>
      {onSubmit ? (
        <form className={styles.filterRow} onSubmit={onSubmit}>
          {controls}
        </form>
      ) : (
        <div className={styles.filterRow}>{controls}</div>
      )}
      {(period || exports) && (
        <div className={styles.periodRow}>
          {period}
          <div
            className={styles.exports}
            role="group"
            aria-label="تصدير تقارير الطلبات"
          >
            {onClearAll && (
              <Button
                type="button"
                variant="secondary"
                className={styles.clearAll ?? ""}
                disabled={!canClearAll}
                onClick={onClearAll}
              >
                مسح الفلاتر
              </Button>
            )}
            {exports && (
              <div className={styles.exportGroup}>
                <span className={styles.exportLabel}>تصدير التقرير</span>
                <div className={styles.exportButtons}>{exports}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function SupportTableCard({
  eyebrow,
  title,
  description,
  total,
  children,
  footer,
  toolbar,
  regionId,
  busy = false,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  total: number;
  children: ReactNode;
  footer?: ReactNode;
  /** Status tabs (or other quick filters) shown directly above the table. */
  toolbar?: ReactNode;
  /** id of the table region, referenced by the tabs' aria-controls. */
  regionId?: string;
  busy?: boolean;
}) {
  return (
    <section className={`ui-card ${styles.tableCardShell ?? ""}`}>
      <div className={styles.tableHead}>
        <div>
          {eyebrow && <small>{eyebrow}</small>}
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <strong>{formatSupportCount(total)} طلب</strong>
      </div>
      {toolbar}
      <div
        id={regionId}
        role={toolbar ? "tabpanel" : undefined}
        aria-busy={busy || undefined}
        className={busy ? styles.tableBusy : undefined}
      >
        {children}
      </div>
      {footer}
    </section>
  );
}

export function SupportPagination({
  currentPage,
  lastPage,
  perPage,
  busy = false,
  onPerPageChange,
  onPrevious,
  onNext,
}: {
  currentPage: number;
  lastPage: number;
  perPage: number | string;
  /** Institutional list disables paging while a request is in flight. */
  busy?: boolean;
  onPerPageChange: (value: string) => void;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <nav className={styles.pagination} aria-label="صفحات الطلبات">
      <label>
        لكل صفحة
        <select
          aria-label="عدد الطلبات لكل صفحة"
          value={String(perPage)}
          onChange={(event) => onPerPageChange(event.target.value)}
        >
          <option value="20">20</option>
          <option value="50">50</option>
          <option value="100">100</option>
        </select>
      </label>
      <div className={styles.pageControls}>
        <Button
          type="button"
          variant="secondary"
          disabled={currentPage <= 1 || busy}
          onClick={onPrevious}
        >
          السابق
        </Button>
        <span className={styles.pageStatus}>
          صفحة {formatSupportCount(currentPage)} من{" "}
          {formatSupportCount(lastPage)}
        </span>
        <Button
          type="button"
          variant="secondary"
          disabled={currentPage >= lastPage || busy}
          onClick={onNext}
        >
          التالي
        </Button>
      </div>
    </nav>
  );
}
