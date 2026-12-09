"use client";
import { AdminCreateRequestLink } from "./admin-support-create";
import { SupportModuleSwitch } from "@/features/settings/components/support-module-switch";
import { SupportDateRange } from "./support-date-range";
import { SupportContactActions } from "./support-contact-actions";
import { SupportInsights, useSupportStats } from "./support-insights";
import { SupportRowActions, SupportToast } from "./support-row-actions";
import {
  SupportBulkBar,
  SupportRowSelect,
  SupportSelectAll,
  useSupportSelection,
  type BulkItem,
} from "./support-bulk-actions";
import { SupportStatusBadges } from "./support-status-badges";
import { SupportStorageTabs } from "./support-storage-tabs";
import { SupportPdfLink } from "./support-pdf-link";
import { useSupportManagement } from "../support-management.context";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useState } from "react";

import {
  EmptyState,
  ErrorState,
  Select,
  Skeleton,
} from "@/shared/components/ui";
import { listSupportRequests } from "../support-requests.client";
import {
  formatSupportAmount,
  formatSupportRequestDate,
  normalizeSupportRequestQuery,
  supportRequestAllStatuses,
  supportRequestStatusLabels,
  type SupportRequestPage,
} from "../support-requests.contracts";
import {
  SupportFilterPanel,
  SupportListShell,
  SupportPagination,
  SupportSearchField,
  SupportStatusField,
  SupportTableCard,
} from "./support-list-parts";
import layout from "./support-management.module.css";
import styles from "./support-requests.module.css";

const statusDescriptions = {
  pending: "طلبات لم تبدأ مراجعتها بعد",
  waiting_for_documents: "بانتظار استكمال ملفات المستفيد",
  documents_review: "المستندات تحت الفحص",
  completed: "طلبات انتهت معالجتها",
  rejected: "طلبات لم تستوفِ المتطلبات",
  archived: "طلبات محفوظة للرجوع إليها",
  deleted: "طلبات محذوفة حذفًا منطقيًا (قابلة للاستعادة)",
} as const;

const statusOptions = [
  {
    value: "",
    label: "كل الحالات",
    description: "عرض جميع طلبات دعم الأفراد",
  },
  ...supportRequestAllStatuses
    .filter((value) => value !== "archived" && value !== "deleted")
    .map((status) => ({
      value: status,
      label: supportRequestStatusLabels[status],
      description: statusDescriptions[status],
    })),
];

const supportTypeLabels: Record<string, string> = {
  bar: "على أوجه البر العامة",
  poor: "الفقراء",
  orphans: "الأيتام",
  dawah: "الدعوة",
  quran: "القرآن وتعليمه",
  udhiyah: "الأضاحي",
  education: "التعليم",
  mosques: "المساجد",
  financial: "دعم مالي",
  medical: "دعم صحي",
  housing: "دعم سكني",
  food: "دعم غذائي",
  other: "غير ذلك",
};

function supportTypeLabel(value: string): string {
  return supportTypeLabels[value.trim().toLowerCase()] ?? value;
}

export function SupportRequestsList({
  detailBasePath = "/dashboard/support-requests",
}: {
  detailBasePath?: string;
}) {
  const management = useSupportManagement();
  const reportsEnabled = management.reports;
  const storageEnabled = management.storage;
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = useMemo(
    () =>
      normalizeSupportRequestQuery({
        status: searchParams.get("status") ?? undefined,
        storage_state: searchParams.get("storage_state") ?? "active",
        search: searchParams.get("search") ?? undefined,
        ...(searchParams.get("date_from")
          ? { date_from: searchParams.get("date_from") }
          : {}),
        ...(searchParams.get("date_to")
          ? { date_to: searchParams.get("date_to") }
          : {}),
        page: searchParams.get("page") ?? 1,
        per_page: searchParams.get("per_page") ?? 20,
      }),
    [searchParams],
  );
  const supportCurrency = management.currency;
  const [search, setSearch] = useState(query.search ?? "");
  const [page, setPage] = useState<SupportRequestPage>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [statsKey, setStatsKey] = useState(0);
  const [toast, setToast] = useState("");
  const clearToast = useCallback(() => setToast(""), []);
  const tableRegionId = useId();
  const stats = useSupportStats(query, statsKey, reportsEnabled);

  const setQuery = useCallback(
    (changes: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      setLoading(true);
      setError("");
      router.replace(next.size ? `${pathname}?${next}` : pathname);
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    if (search.trim() === (query.search ?? "")) return;
    const timer = window.setTimeout(
      () => setQuery({ search: search.trim() || undefined, page: undefined }),
      350,
    );
    return () => window.clearTimeout(timer);
  }, [query.search, search, setQuery]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void listSupportRequests(query, controller.signal)
      .then((result) => {
        if (active) {
          setPage(result);
          setError("");
        }
      })
      .catch((reason: unknown) => {
        if (
          active &&
          !(reason instanceof DOMException && reason.name === "AbortError")
        )
          setError(
            reason instanceof Error ? reason.message : "تعذر تحميل الطلبات.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [query, reloadKey]);

  const hasActiveFilters = Boolean(
    query.status || query.search || query.date_from || query.date_to,
  );
  const clearFilters = () => {
    setSearch("");
    setQuery({
      status: undefined,
      search: undefined,
      storage_state: undefined,
      date_from: undefined,
      date_to: undefined,
      page: undefined,
    });
  };

  const onActionDone = (message: string) => {
    setToast(message);
    setReloadKey((value) => value + 1);
    setStatsKey((value) => value + 1);
  };
  const rows = useMemo(() => page?.data ?? [], [page]);
  const selection = useSupportSelection(rows);
  const selectedItems = useMemo<BulkItem[]>(
    () =>
      rows
        .filter((row) => selection.selected.has(row.id))
        .map((row) => ({
          id: row.id,
          request_number: row.request_number,
          status: row.status,
          storage_state: row.storage_state,
          name: row.full_name,
        })),
    [rows, selection.selected],
  );
  const onBulkFinished = (message: string, failedIds: number[]) => {
    selection.replace(failedIds);
    onActionDone(message);
  };
  // Tab counts only from fresh statistics of the current search/period (V5-UX-07).
  const freshStats = stats.data && !stats.stale ? stats.data : undefined;
  const byStatus = freshStats?.individual.by_status;

  return (
    <SupportListShell
      actions={
        <>
          <AdminCreateRequestLink kind="individual" />
          <SupportModuleSwitch kind="individual" />
        </>
      }
      eyebrow="طلبات المستفيدين"
      title="إدارة دعم الأفراد"
      description="راجع طلبات دعم الأفراد، افتح المستندات المرفقة، وحدّث مسار المعالجة من مكان واحد."
    >
      {reportsEnabled ? (
        <SupportInsights kind="individual" query={query} stats={stats} />
      ) : (
        <section className={styles.metrics} aria-label="ملخص طلبات الدعم">
          <article className={styles.metricCard}>
            <span className={styles.metricIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M7 3.5h10M8 2v3M16 2v3M5 5.5h14v15H5zM8 10h8M8 14h5" />
              </svg>
            </span>
            <div>
              <span>إجمالي النتائج</span>
              <strong>{page?.total ?? "—"}</strong>
              <small>حسب البحث والفلاتر الحالية</small>
            </div>
          </article>
          <article className={`${styles.metricCard} ${styles.metricNew}`}>
            <span className={styles.metricIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M12 3v18M3 12h18" />
              </svg>
            </span>
            <div>
              <span>طلبات جديدة</span>
              <strong>
                {page?.data.filter((item) => item.status === "pending")
                  .length ?? 0}
              </strong>
              <small>تحتاج إلى بدء المراجعة</small>
            </div>
          </article>
          <article className={`${styles.metricCard} ${styles.metricReview}`}>
            <span className={styles.metricIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="8" />
                <path d="M12 7v5l3 2" />
              </svg>
            </span>
            <div>
              <span>قيد المراجعة</span>
              <strong>
                {page?.data.filter((item) =>
                  ["waiting_for_documents", "documents_review"].includes(
                    item.status,
                  ),
                ).length ?? 0}
              </strong>
              <small>بانتظار مستندات أو فحص</small>
            </div>
          </article>
        </section>
      )}

      <SupportFilterPanel
        search={
          <SupportSearchField
            label="ابحث في الطلبات"
            value={search}
            placeholder="الاسم، رقم الطلب، الهاتف أو البريد"
            onChange={setSearch}
            onClear={() => setSearch("")}
          />
        }
        status={
          <SupportStatusField label="حالة الطلب">
            <Select
              value={query.storage_state ?? "active"}
              options={
                reportsEnabled
                  ? statusOptions
                  : statusOptions.filter((option) => option.value !== "deleted")
              }
              aria-label="تصفية طلبات الدعم حسب الحالة"
              onValueChange={(value) =>
                setQuery({ status: value || undefined, page: undefined })
              }
            />
          </SupportStatusField>
        }
        {...(reportsEnabled
          ? {
              period: (
                <SupportDateRange
                  variant="toolbar"
                  key={`${query.date_from}-${query.date_to}`}
                  from={query.date_from}
                  to={query.date_to}
                  onApply={(from, to) =>
                    setQuery({ date_from: from, date_to: to, page: undefined })
                  }
                />
              ),
              exports: (
                <>
                  <SupportPdfLink kind="individual" query={query} />
                  <SupportPdfLink
                    kind="individual"
                    query={query}
                    format="detailed"
                  />
                </>
              ),
              onClearAll: clearFilters,
              canClearAll: hasActiveFilters,
            }
          : {})}
      />

      {loading && !page ? (
        <div className={styles.skeletons} aria-busy="true">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} style={{ minBlockSize: "5rem" }} />
          ))}
        </div>
      ) : error && !page ? (
        <ErrorState
          title="تعذر تحميل طلبات الدعم"
          retryLabel="إعادة المحاولة"
          description={error}
          onRetry={() => {
            setLoading(true);
            setReloadKey((value) => value + 1);
          }}
        />
      ) : page ? (
        <SupportTableCard
          eyebrow="سجل الطلبات"
          title="طلبات دعم الأفراد"
          description="افتح أي طلب لمراجعة بياناته ومستنداته، أو نفّذ إجراءً سريعًا من عمود الإجراءات."
          total={page.total}
          regionId={tableRegionId}
          busy={loading}
          toolbar={
            <SupportStorageTabs
              enabled={storageEnabled}
              value={query.storage_state ?? "active"}
              controls={tableRegionId}
              {...(byStatus
                ? { counts: freshStats?.individual.by_storage }
                : {})}
              {...(freshStats ? { total: freshStats.individual.total } : {})}
              onChange={(storage_state) =>
                setQuery({ storage_state, page: undefined })
              }
            />
          }
          footer={
            page.data.length ? (
              <SupportPagination
                currentPage={page.current_page}
                lastPage={page.last_page}
                perPage={query.per_page}
                busy={loading}
                onPerPageChange={(value) =>
                  setQuery({ per_page: value, page: undefined })
                }
                onPrevious={() =>
                  setQuery({ page: String(page.current_page - 1) })
                }
                onNext={() => setQuery({ page: String(page.current_page + 1) })}
              />
            ) : null
          }
        >
          <SupportBulkBar
            kind="individual"
            selectedItems={selectedItems}
            softDelete={storageEnabled}
            onClear={selection.clear}
            onFinished={onBulkFinished}
          />
          {error ? (
            <ErrorState
              title="تعذر تحميل طلبات الدعم"
              retryLabel="إعادة المحاولة"
              description={error}
              onRetry={() => {
                setLoading(true);
                setReloadKey((value) => value + 1);
              }}
            />
          ) : !page.data.length ? (
            <EmptyState
              title={
                query.status === "deleted"
                  ? "لا توجد طلبات محذوفة"
                  : "لا توجد طلبات مطابقة"
              }
              description="غيّر التبويب أو البحث أو الفترة، أو عد لاحقًا عند وصول طلبات جديدة."
            />
          ) : (
            <div
              className={`${styles.tableScroll} ui-responsive-table-wrap`}
              tabIndex={0}
            >
              <table className={`${styles.requestsTable} ui-responsive-table`}>
                <colgroup>
                  <col className={styles.colSelect} />
                  <col className={styles.colApplicant} />
                  <col className={styles.colNumber} />
                  <col className={styles.colSupport} />
                  <col className={styles.colAmount} />
                  <col className={styles.colStatus} />
                  <col className={styles.colAction} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col" className={styles.selectCell}>
                      <SupportSelectAll
                        checked={selection.allSelected}
                        indeterminate={selection.someSelected}
                        onChange={selection.toggleAll}
                      />
                    </th>
                    <th scope="col">مقدم الطلب</th>
                    <th scope="col">الطلب وتاريخه</th>
                    <th scope="col">نوع الدعم</th>
                    <th scope="col">المبلغ المطلوب</th>
                    <th scope="col">الحالة</th>
                    <th scope="col" className={layout.stickyAction}>
                      الإجراءات
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {page.data.map((item) => (
                    <tr
                      key={item.id}
                      data-selected={selection.selected.has(item.id)}
                    >
                      <td className={styles.selectCell} data-label="تحديد">
                        <SupportRowSelect
                          checked={selection.selected.has(item.id)}
                          onChange={() => selection.toggle(item.id)}
                          requestNumber={item.request_number}
                        />
                      </td>
                      <td data-label="مقدم الطلب">
                        <div className={styles.applicant}>
                          <span aria-hidden="true">
                            {item.full_name.trim().charAt(0)}
                          </span>
                          <div>
                            <strong>{item.full_name}</strong>
                            <>
                              <small className={styles.applicantMeta}>
                                <span>{item.city}</span>
                              </small>
                              <SupportContactActions
                                phone={item.phone_number}
                                whatsappNumber={item.whatsapp_number ?? null}
                                name={item.full_name}
                                requestNumber={item.request_number}
                                compact
                              />
                            </>
                          </div>
                        </div>
                      </td>
                      <td data-label="الطلب وتاريخه">
                        <div className={styles.requestCell}>
                          <code className={styles.requestNumber}>
                            {item.request_number}
                          </code>
                          <time
                            className={styles.dateCell}
                            dateTime={item.created_at ?? undefined}
                          >
                            {formatSupportRequestDate(
                              item.created_at,
                              management.timezone,
                            )}
                          </time>
                        </div>
                      </td>
                      <td data-label="نوع الدعم">
                        <span className={styles.supportTypeCell}>
                          {item.support_type
                            ? supportTypeLabel(item.support_type)
                            : "—"}
                        </span>
                      </td>
                      <td data-label="المبلغ المطلوب">
                        <strong className={styles.amountCell}>
                          {item.amount_requested === null
                            ? "غير متوفر"
                            : formatSupportAmount(
                                item.amount_requested,
                                item.is_legacy_import,
                                supportCurrency,
                              )}
                        </strong>
                      </td>
                      <td data-label="الحالة" className={styles.statusCell}>
                        <SupportStatusBadges
                          status={item.status}
                          storage={item.storage_state}
                          workflowUnknown={item.workflow_status === null}
                        />
                      </td>
                      <td
                        data-label="الإجراءات"
                        className={layout.stickyAction}
                      >
                        <SupportRowActions
                          softDelete={storageEnabled}
                          kind="individual"
                          id={item.id}
                          requestNumber={item.request_number}
                          name={item.full_name}
                          status={item.status}
                          {...(item.storage_state
                            ? { storageState: item.storage_state }
                            : {})}
                          detailHref={`${detailBasePath}/${item.id}`}
                          onDone={onActionDone}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SupportTableCard>
      ) : null}
      <SupportToast message={toast} onClose={clearToast} />
    </SupportListShell>
  );
}
