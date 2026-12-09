"use client";
import { AdminCreateRequestLink } from "./admin-support-create";
import { SupportModuleSwitch } from "@/features/settings/components/support-module-switch";

import { useEffect, useState, useMemo, useCallback, useId } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSupportManagement } from "../support-management.context";
import { normalizeSupportRequestQuery } from "../support-requests.contracts";
import { SupportDateRange } from "./support-date-range";
import { SupportPdfLink } from "./support-pdf-link";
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

import {
  Button,
  EmptyState,
  ErrorState,
  Select,
  Skeleton,
} from "@/shared/components/ui";
import { listInstitutionalSupportRequests } from "../support-requests.client";
import {
  formatSupportAmount,
  formatSupportRequestDate,
  supportRequestAllStatuses,
  supportRequestStatusLabels,
  type InstitutionalSupportRequestPage,
  type SupportRequestStatus,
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

const statusDescriptions: Record<SupportRequestStatus, string> = {
  pending: "طلبات جديدة لم تبدأ مراجعتها بعد",
  waiting_for_documents: "بانتظار استكمال المستندات",
  documents_review: "المستندات قيد الفحص",
  completed: "طلبات اكتملت معالجتها",
  rejected: "طلبات لم تستوفِ المتطلبات",
  archived: "طلبات مؤرشفة للرجوع إليها",
  deleted: "طلبات محذوفة حذفًا منطقيًا (قابلة للاستعادة)",
};

const statusOptions = [
  {
    value: "",
    label: "كل الحالات",
    description: "عرض جميع طلبات دعم المؤسسات",
  },
  ...supportRequestAllStatuses
    .filter((value) => value !== "archived" && value !== "deleted")
    .map((status) => ({
      value: status,
      label: supportRequestStatusLabels[status],
      description: statusDescriptions[status],
    })),
];

export function InstitutionalSupportRequestsList() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const management = useSupportManagement();
  const reportsEnabled = management.reports;
  const storageEnabled = management.storage;
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = useMemo(
    () =>
      normalizeSupportRequestQuery({
        storage_state: "active",
        ...Object.fromEntries(searchParams),
      }),
    [searchParams],
  );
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
  const status = query.status ?? "";
  const currentPage = query.page;
  const setStatus = (value: string) =>
    setQuery({ status: value || undefined, page: undefined });
  const setSubmittedSearch = (value: string) =>
    setQuery({ search: value || undefined, page: undefined });
  const setCurrentPage = (value: number | ((page: number) => number)) =>
    setQuery({
      page: String(typeof value === "function" ? value(currentPage) : value),
    });
  const supportCurrency = management.currency;
  const [page, setPage] = useState<InstitutionalSupportRequestPage>();
  const [search, setSearch] = useState(query.search ?? "");
  const [reloadKey, setReloadKey] = useState(0);
  const [statsKey, setStatsKey] = useState(0);
  const [toast, setToast] = useState("");
  const clearToast = useCallback(() => setToast(""), []);
  const tableRegionId = useId();
  const stats = useSupportStats(query, statsKey, reportsEnabled);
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
          name: row.institution_name,
        })),
    [rows, selection.selected],
  );
  const onBulkFinished = (message: string, failedIds: number[]) => {
    selection.replace(failedIds);
    onActionDone(message);
  };
  // Tab counts only from fresh statistics of the current search/period (V5-UX-07).
  const freshStats = stats.data && !stats.stale ? stats.data : undefined;
  const byStatus = freshStats?.institutional.by_status;

  useEffect(() => {
    const controller = new AbortController();
    void listInstitutionalSupportRequests(query, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setPage(result);
        setError("");
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError")
          return;
        setError(
          reason instanceof Error ? reason.message : "تعذر تحميل الطلبات.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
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

  return (
    <SupportListShell
      actions={
        <>
          <AdminCreateRequestLink kind="institutional" />
          <SupportModuleSwitch kind="institutional" />
        </>
      }
      eyebrow="الدعم المؤسسي"
      title="إدارة دعم المؤسسات"
      description="مراجعة طلبات المؤسسات ومتابعة حالتها المالية والإجرائية."
    >
      {reportsEnabled && (
        <SupportInsights kind="institutional" query={query} stats={stats} />
      )}

      <SupportFilterPanel
        onSubmit={(event) => {
          event.preventDefault();
          setLoading(true);
          setCurrentPage(1);
          setSubmittedSearch(search.trim());
        }}
        search={
          <SupportSearchField
            label="بحث"
            value={search}
            placeholder="اسم المؤسسة أو رقم الطلب أو الهاتف"
            onChange={setSearch}
          />
        }
        status={
          <SupportStatusField label="حالة الطلب">
            <Select
              value={status}
              options={
                reportsEnabled
                  ? statusOptions
                  : statusOptions.filter((option) => option.value !== "deleted")
              }
              aria-label="تصفية طلبات المؤسسات حسب الحالة"
              onValueChange={(value) => {
                setLoading(true);
                setCurrentPage(1);
                setStatus(value as SupportRequestStatus | "");
              }}
            />
          </SupportStatusField>
        }
        submit={
          <Button type="submit" className={layout.submitButton ?? ""}>
            بحث
          </Button>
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
                  <SupportPdfLink kind="institutional" query={query} />
                  <SupportPdfLink
                    kind="institutional"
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
          <Skeleton style={{ minBlockSize: "22rem" }} />
        </div>
      ) : error && !page ? (
        <ErrorState
          title="تعذر تحميل طلبات المؤسسات"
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
          title="طلبات دعم المؤسسات"
          description="طلبات النموذج المؤسسي الواردة من الموقع. افتح أي طلب أو نفّذ إجراءً سريعًا من عمود الإجراءات."
          total={page.total}
          regionId={tableRegionId}
          busy={loading}
          toolbar={
            <SupportStorageTabs
              enabled={storageEnabled}
              value={query.storage_state ?? "active"}
              controls={tableRegionId}
              {...(byStatus
                ? { counts: freshStats?.institutional.by_storage }
                : {})}
              {...(freshStats ? { total: freshStats.institutional.total } : {})}
              onChange={(storage_state) =>
                setQuery({ storage_state, page: undefined })
              }
            />
          }
          footer={
            page.total > 0 ? (
              <SupportPagination
                currentPage={page.current_page}
                lastPage={page.last_page}
                perPage={query.per_page}
                busy={loading}
                onPerPageChange={(value) =>
                  setQuery({ per_page: value, page: undefined })
                }
                onPrevious={() => {
                  setLoading(true);
                  setCurrentPage((value) => Math.max(1, value - 1));
                }}
                onNext={() => {
                  setLoading(true);
                  setCurrentPage((value) =>
                    Math.min(page.last_page, value + 1),
                  );
                }}
              />
            ) : null
          }
        >
          <SupportBulkBar
            kind="institutional"
            selectedItems={selectedItems}
            softDelete={storageEnabled}
            onClear={selection.clear}
            onFinished={onBulkFinished}
          />
          {error ? (
            <ErrorState
              title="تعذر تحميل طلبات المؤسسات"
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
                status === "deleted"
                  ? "لا توجد طلبات مؤسسات محذوفة"
                  : "لا توجد طلبات مؤسسات مطابقة"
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
                    <th scope="col">المؤسسة</th>
                    <th scope="col">الطلب وتاريخه</th>
                    <th scope="col">المشروع</th>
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
                      <td data-label="المؤسسة">
                        <div className={styles.applicant}>
                          <span aria-hidden="true">
                            {item.institution_name.trim().charAt(0)}
                          </span>
                          <div>
                            <strong>{item.institution_name}</strong>
                            <>
                              <small className={styles.applicantMeta}>
                                <span>{item.city}</span>
                              </small>
                              <SupportContactActions
                                phone={item.phone_number}
                                whatsappNumber={item.whatsapp_number ?? null}
                                name={item.institution_name}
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
                      <td data-label="المشروع">
                        <span className={styles.supportTypeCell}>
                          {item.project_name}
                        </span>
                      </td>
                      <td data-label="المبلغ المطلوب">
                        <strong className={styles.amountCell}>
                          {formatSupportAmount(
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
                          kind="institutional"
                          id={item.id}
                          requestNumber={item.request_number}
                          name={item.institution_name}
                          status={item.status}
                          {...(item.storage_state
                            ? { storageState: item.storage_state }
                            : {})}
                          detailHref={`/dashboard/support-requests/institutional/${item.id}`}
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
