"use client";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import {
  Button,
  Dialog,
  DropdownMenu,
  DropdownMenuItem,
} from "@/shared/components/ui";
import { displayDigits } from "@/shared/lib/arabic-format";
import {
  SupportRequestClientError,
  updateInstitutionalSupportRequest,
  updateSupportRequest,
} from "../support-requests.client";
import {
  supportRequestStatusLabels,
  type SupportRequestStatus,
  type SupportRequestUpdate,
  type SupportStorageState,
} from "../support-requests.contracts";
import {
  ACTIONS,
  ActionIcon,
  supportRowActions,
  supportActionValues,
  type ActionSpec,
  type SupportRowActionId,
} from "./support-row-actions";
import styles from "./support-v5.module.css";

/** The row facts a bulk action needs; lists pass their page rows straight in. */
export type BulkItem = {
  id: number;
  request_number: string;
  status: SupportRequestStatus;
  storage_state?: SupportStorageState | undefined;
  name: string;
};

/** Order of the bulk menu (restore only appears for deleted requests). */
const BULK_ACTION_IDS: readonly SupportRowActionId[] = [
  "accept",
  "reject",
  "archive",
  "unarchive",
  "delete",
  "restore",
];

/** A batch never exceeds one list page (the largest page size is 100). */
export const BULK_MAX_ITEMS = 100;
const BULK_CONCURRENCY = 3;

const BULK_COPY: Record<
  SupportRowActionId,
  { title: string; confirm: string; body: string }
> = {
  accept: {
    title: "قبول الطلبات المحددة",
    confirm: "تأكيد القبول",
    body: "ستتغير حالة الطلبات المؤهلة إلى «مكتمل».",
  },
  reject: {
    title: "رفض الطلبات المحددة",
    confirm: "تأكيد الرفض",
    body: "ستتغير حالة الطلبات المؤهلة إلى «مرفوض»، وسيُسجَّل السبب نفسه على كل طلب منها كما سيظهر لمقدم الطلب عند متابعته.",
  },
  archive: {
    title: "أرشفة الطلبات المحددة",
    confirm: "تأكيد الأرشفة",
    body: "ستُنقل الطلبات المؤهلة إلى «الأرشيف» للرجوع إليها لاحقًا.",
  },
  unarchive: {
    title: "إلغاء أرشفة الطلبات",
    confirm: "نقل للنشطة",
    body: "الطلبات المؤهلة تعود للنشطة دون تغيير قرار المعالجة.",
  },
  delete: {
    title: "حذف الطلبات المحددة",
    confirm: "نقل إلى المحذوف",
    body: "ستُنقل الطلبات المؤهلة إلى تبويب «المحذوف».",
  },
  restore: {
    title: "استعادة الطلبات المحددة",
    confirm: "تأكيد الاستعادة",
    body: "ستُستعاد الطلبات المؤهلة إلى موضعها السابق مع الحفاظ على قرار المعالجة.",
  },
};

// ─────────────────────────── pure logic ───────────────────────────

export function isActionAllowed(
  item: Pick<BulkItem, "status" | "storage_state">,
  actionId: SupportRowActionId,
  softDelete: boolean,
): boolean {
  return supportRowActions(item.status, softDelete, item.storage_state).some(
    (spec) => spec.id === actionId,
  );
}

/** Which selected requests a bulk action applies to, and which it skips. */
export function planBulkAction(
  items: readonly BulkItem[],
  actionId: SupportRowActionId,
  softDelete: boolean,
): { eligible: BulkItem[]; skipped: BulkItem[] } {
  const eligible: BulkItem[] = [];
  const skipped: BulkItem[] = [];
  for (const item of items) {
    (isActionAllowed(item, actionId, softDelete) ? eligible : skipped).push(
      item,
    );
  }
  return { eligible, skipped };
}

/** Actions worth offering: at least one selected request can take them. */
export function availableBulkActions(
  items: readonly BulkItem[],
  softDelete: boolean,
): { action: ActionSpec; eligible: number }[] {
  return BULK_ACTION_IDS.map((id) => ({
    action: ACTIONS[id],
    eligible: planBulkAction(items, id, softDelete).eligible.length,
  })).filter((entry) => entry.eligible > 0);
}

export type BulkFailure = { item: BulkItem; message: string };
export type BulkResult = {
  succeeded: BulkItem[];
  failed: BulkFailure[];
  /** Left untouched because the session ended mid-run. */
  notRun: BulkItem[];
};

type Updater = (id: string, values: SupportRequestUpdate) => Promise<unknown>;

/**
 * Applies one status change to many requests through the same single-request
 * update the row actions use, a few at a time. A failure never stops the
 * others; an ended session (401/403) stops the rest so nothing half-runs
 * silently.
 */
export async function runBulkUpdate(
  items: readonly BulkItem[],
  values: SupportRequestUpdate,
  update: Updater,
  onProgress?: (done: number, total: number) => void,
  concurrency = BULK_CONCURRENCY,
): Promise<BulkResult> {
  const result: BulkResult = { succeeded: [], failed: [], notRun: [] };
  let cursor = 0;
  let done = 0;
  let stopped = false;
  const worker = async () => {
    while (!stopped) {
      const item = items[cursor++];
      if (!item) return;
      try {
        await update(String(item.id), values);
        result.succeeded.push(item);
      } catch (error) {
        if (
          error instanceof SupportRequestClientError &&
          (error.status === 401 || error.status === 403)
        ) {
          stopped = true;
          result.failed.push({ item, message: error.message });
        } else {
          result.failed.push({
            item,
            message:
              error instanceof SupportRequestClientError
                ? error.message
                : "تعذر تحديث حالة الطلب.",
          });
        }
      }
      onProgress?.(++done, items.length);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, worker),
  );
  result.notRun = items
    .slice(cursor)
    .filter(
      (item) =>
        !result.succeeded.includes(item) &&
        !result.failed.some((failure) => failure.item === item),
    );
  return result;
}

export function bulkResultMessage(
  copyTitle: string,
  result: BulkResult,
): string {
  const parts = [
    `${copyTitle}: نُفّذ على ${displayDigits(result.succeeded.length)} طلب`,
  ];
  if (result.failed.length)
    parts.push(`وتعذر تنفيذه على ${displayDigits(result.failed.length)}`);
  if (result.notRun.length)
    parts.push(
      `ولم يُنفَّذ على ${displayDigits(result.notRun.length)} لانتهاء الجلسة`,
    );
  return `${parts.join("، ")}.`;
}

// ─────────────────────────── selection ───────────────────────────

/** Page-scoped selection: ids that leave the page (filter, page, reload) drop out. */
export function useSupportSelection(items: readonly { id: number }[]) {
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());

  // Ids that leave the page (filter, page change, reload) drop out of the
  // selection. Adjusted during render, the pattern React documents for state
  // derived from a changing prop.
  const [source, setSource] = useState(items);
  if (source !== items) {
    setSource(items);
    const present = new Set(items.map((item) => item.id));
    const next = new Set([...selected].filter((id) => present.has(id)));
    if (next.size !== selected.size) setSelected(next);
  }

  const toggle = useCallback((id: number) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const clear = useCallback(() => setSelected(new Set()), []);
  const replace = useCallback(
    (ids: Iterable<number>) => setSelected(new Set(ids)),
    [],
  );
  const allSelected =
    items.length > 0 && items.every((item) => selected.has(item.id));
  const toggleAll = useCallback(() => {
    setSelected(
      allSelected ? new Set() : new Set(items.map((item) => item.id)),
    );
  }, [allSelected, items]);

  return {
    selected,
    count: selected.size,
    allSelected,
    someSelected: selected.size > 0 && !allSelected,
    toggle,
    toggleAll,
    clear,
    replace,
  };
}

export function SupportSelectAll({
  checked,
  indeterminate,
  onChange,
  disabled = false,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className={`ui-checkbox ui-focus ${styles.bulkCheckbox}`}
      aria-label="تحديد كل طلبات هذه الصفحة"
      title="تحديد كل طلبات هذه الصفحة"
      checked={checked}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

export function SupportRowSelect({
  checked,
  onChange,
  requestNumber,
}: {
  checked: boolean;
  onChange: () => void;
  requestNumber: string;
}) {
  return (
    <input
      type="checkbox"
      className={`ui-checkbox ui-focus ${styles.bulkCheckbox}`}
      aria-label={`تحديد الطلب ${requestNumber}`}
      checked={checked}
      onChange={onChange}
    />
  );
}

// ─────────────────────────── bar + dialog ───────────────────────────

export function SupportBulkBar({
  kind,
  selectedItems,
  softDelete,
  onClear,
  onFinished,
}: {
  kind: "individual" | "institutional";
  selectedItems: readonly BulkItem[];
  softDelete: boolean;
  onClear: () => void;
  /** Called once a batch is over: message for the toast + ids that failed. */
  onFinished: (message: string, failedIds: number[]) => void;
}) {
  const [action, setAction] = useState<ActionSpec>();
  const actions = useMemo(
    () => availableBulkActions(selectedItems, softDelete),
    [selectedItems, softDelete],
  );
  if (selectedItems.length === 0) return null;
  return (
    <div
      className={styles.bulkBar}
      role="region"
      aria-label="الإجراءات الجماعية"
    >
      <p className={styles.bulkCount} aria-live="polite">
        <strong>{displayDigits(selectedItems.length)}</strong>
        <span>
          {selectedItems.length === 1
            ? "طلب محدد في هذه الصفحة"
            : "طلبات محددة في هذه الصفحة"}
        </span>
      </p>
      <div className={styles.bulkControls}>
        {actions.length > 0 ? (
          <DropdownMenu
            trigger={<span className={styles.bulkTrigger}>إجراء جماعي</span>}
          >
            {actions.map(({ action: spec, eligible }) => (
              <DropdownMenuItem
                key={spec.id}
                className={`${styles.menuItem} ${styles[`tone_${spec.tone}`] ?? ""}`}
                onSelect={() => setAction(spec)}
              >
                <ActionIcon id={spec.id} />
                {spec.label}
                <small className={styles.bulkEligible}>
                  ({displayDigits(eligible)})
                </small>
              </DropdownMenuItem>
            ))}
          </DropdownMenu>
        ) : (
          <span className={styles.bulkNone}>
            لا يتوفر إجراء جماعي لحالات الطلبات المحددة.
          </span>
        )}
        <button type="button" className={styles.bulkClear} onClick={onClear}>
          إلغاء التحديد
        </button>
      </div>
      {action && (
        <SupportBulkDialog
          kind={kind}
          action={action}
          items={selectedItems}
          softDelete={softDelete}
          onClose={() => setAction(undefined)}
          onFinished={(message, failedIds) => {
            setAction(undefined);
            onFinished(message, failedIds);
          }}
        />
      )}
    </div>
  );
}

function SupportBulkDialog({
  kind,
  action,
  items,
  softDelete,
  onClose,
  onFinished,
}: {
  kind: "individual" | "institutional";
  action: ActionSpec;
  items: readonly BulkItem[];
  softDelete: boolean;
  onClose: () => void;
  onFinished: (message: string, failedIds: number[]) => void;
}) {
  const copy = BULK_COPY[action.id];
  const reasonId = useId();
  const plan = useMemo(
    () => planBulkAction(items, action.id, softDelete),
    [items, action.id, softDelete],
  );
  const needsReason = action.id === "reject";
  const [reason, setReason] = useState("");
  const [phase, setPhase] = useState<"confirm" | "running" | "done">("confirm");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<BulkResult>();
  const busy = phase === "running";

  async function confirm() {
    if (needsReason && !reason.trim()) {
      setError("سبب الرفض مطلوب.");
      return;
    }
    if (plan.eligible.length === 0) return;
    setError("");
    setPhase("running");
    setProgress(0);
    const values: SupportRequestUpdate = {
      ...supportActionValues(action, reason),
    };
    const outcome = await runBulkUpdate(
      plan.eligible,
      values,
      kind === "individual"
        ? updateSupportRequest
        : updateInstitutionalSupportRequest,
      (done) => setProgress(done),
    );
    setResult(outcome);
    setPhase("done");
  }

  function finish() {
    if (!result) return onClose();
    onFinished(bulkResultMessage(copy.title, result), [
      ...result.failed.map((failure) => failure.item.id),
      ...result.notRun.map((item) => item.id),
    ]);
  }

  const footer =
    phase === "done" ? (
      <div className={styles.dialogFooter}>
        <Button variant="primary" onClick={finish}>
          إغلاق
        </Button>
      </div>
    ) : (
      <div className={styles.dialogFooter}>
        <Button variant="secondary" disabled={busy} onClick={onClose}>
          إلغاء
        </Button>
        <Button
          variant={
            action.tone === "danger" || action.tone === "negative"
              ? "danger"
              : "primary"
          }
          loading={busy}
          disabled={plan.eligible.length === 0}
          onClick={() => void confirm()}
        >
          {busy
            ? `جارٍ التنفيذ… ${displayDigits(progress)} / ${displayDigits(plan.eligible.length)}`
            : `${copy.confirm} (${displayDigits(plan.eligible.length)})`}
        </Button>
      </div>
    );

  return createPortal(
    <Dialog
      open
      dismissible={!busy && phase !== "done"}
      onOpenChange={(open) => {
        if (!open && !busy) (phase === "done" ? finish : onClose)();
      }}
      title={copy.title}
      footer={footer}
    >
      <div className={styles.dialogBody}>
        {phase === "done" && result ? (
          <>
            <p role="status">{bulkResultMessage(copy.title, result)}</p>
            {result.failed.length > 0 && (
              <ul
                className={styles.bulkList}
                aria-label="الطلبات التي تعذر تنفيذها"
              >
                {result.failed.map((failure) => (
                  <li key={failure.item.id}>
                    <span dir="ltr">{failure.item.request_number}</span>
                    <span>{failure.message}</span>
                  </li>
                ))}
              </ul>
            )}
            {(result.failed.length > 0 || result.notRun.length > 0) && (
              <p className={styles.dialogHint}>
                تبقى هذه الطلبات محددة لتتمكن من إعادة المحاولة.
              </p>
            )}
          </>
        ) : (
          <>
            <p>
              يُطبَّق الإجراء على{" "}
              <strong>{displayDigits(plan.eligible.length)}</strong> من{" "}
              <strong>{displayDigits(items.length)}</strong> طلب محدد.
            </p>
            <p>{copy.body}</p>
            {plan.skipped.length > 0 && (
              <div className={styles.bulkSkipped} role="note">
                <strong>
                  سيُتخطى {displayDigits(plan.skipped.length)} طلب لأن هذا
                  الإجراء غير متاح لحالته الحالية:
                </strong>
                <ul className={styles.bulkList}>
                  {plan.skipped.slice(0, 5).map((item) => (
                    <li key={item.id}>
                      <span dir="ltr">{item.request_number}</span>
                      <span>{supportRequestStatusLabels[item.status]}</span>
                    </li>
                  ))}
                  {plan.skipped.length > 5 && (
                    <li>
                      <span>
                        و{displayDigits(plan.skipped.length - 5)} طلبات أخرى
                      </span>
                    </li>
                  )}
                </ul>
              </div>
            )}
            {action.id === "delete" && (
              <div className={styles.softDeleteNote} role="note">
                <strong>هذا ليس حذفًا نهائيًا.</strong> تبقى الطلبات ومرفقاتها
                محفوظة في قاعدة البيانات، وتختفي فقط من القوائم والتقارير
                الافتراضية، ولا يُرسل أي إشعار لمقدمي الطلبات. يمكن استعادتها
                لاحقًا من تبويب «المحذوف».
              </div>
            )}
            {action.id !== "delete" && action.id !== "restore" && (
              <p className={styles.dialogHint}>
                قد يُرسل لمقدمي الطلبات إشعار بتغيّر الحالة إذا كانت إشعارات
                البريد مفعّلة.
              </p>
            )}
            {needsReason && (
              <label className={styles.reasonField} htmlFor={reasonId}>
                <span>
                  سبب الرفض لجميع الطلبات <em>(مطلوب)</em>
                </span>
                <textarea
                  id={reasonId}
                  value={reason}
                  maxLength={5000}
                  rows={4}
                  disabled={busy}
                  aria-invalid={Boolean(error)}
                  placeholder="مثال: لم تُستكمل المستندات المطلوبة."
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>
            )}
            {error && (
              <p className={styles.dialogError} role="alert">
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </Dialog>,
    document.body,
  );
}
