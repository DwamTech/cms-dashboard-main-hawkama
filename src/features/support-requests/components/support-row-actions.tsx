"use client";
import { withDisplayDigits, displayDigits } from "@/shared/lib/arabic-format";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import {
  Button,
  Dialog,
  DropdownMenu,
  DropdownMenuItem,
} from "@/shared/components/ui";
import {
  SupportRequestClientError,
  updateInstitutionalSupportRequest,
  updateSupportRequest,
} from "../support-requests.client";
import {
  supportRequestStatusLabels,
  requestStorage,
  type SupportStorageState,
  type SupportRequestUpdate,
  type SupportRequestStatus,
} from "../support-requests.contracts";
import requestStyles from "./support-requests.module.css";
import styles from "./support-v5.module.css";

export type SupportRowActionId =
  "accept" | "reject" | "archive" | "unarchive" | "delete" | "restore";

export type ActionSpec = {
  id: SupportRowActionId;
  label: string;
  target: SupportRequestStatus;
  tone: "positive" | "negative" | "neutral" | "danger";
};

export const ACTIONS: Record<SupportRowActionId, ActionSpec> = {
  accept: {
    id: "accept",
    label: "قبول",
    target: "completed",
    tone: "positive",
  },
  reject: { id: "reject", label: "رفض", target: "rejected", tone: "negative" },
  archive: {
    id: "archive",
    label: "أرشفة",
    target: "archived",
    tone: "neutral",
  },
  unarchive: {
    id: "unarchive",
    label: "إلغاء الأرشفة",
    target: "archived",
    tone: "neutral",
  },
  delete: { id: "delete", label: "حذف", target: "deleted", tone: "danger" },
  restore: {
    id: "restore",
    label: "استعادة الطلب",
    target: "archived",
    tone: "neutral",
  },
};

export function supportActionValues(
  action: ActionSpec,
  reason = "",
): SupportRequestUpdate {
  const storage = {
    archive: "archive",
    unarchive: "unarchive",
    delete: "trash",
    restore: "restore",
  } as const;
  if (action.id in storage)
    return { storage_action: storage[action.id as keyof typeof storage] };
  return {
    status: action.target,
    ...(action.id === "reject" ? { rejection_reason: reason.trim() } : {}),
  };
}

const OPEN_STATUSES: readonly SupportRequestStatus[] = [
  "pending",
  "waiting_for_documents",
  "documents_review",
];

/** Workflow decisions and housekeeping are independent; storage capability comes from the authorized Backend. */
export function supportRowActions(
  status: SupportRequestStatus,
  softDelete = true,
  storageState?: SupportStorageState,
): ActionSpec[] {
  const storage = requestStorage(status, storageState);
  if (storage === "trashed") return softDelete ? [ACTIONS.restore] : [];
  const list: ActionSpec[] = [];
  if (OPEN_STATUSES.includes(status)) list.push(ACTIONS.accept, ACTIONS.reject);
  if (storage === "active") list.push(ACTIONS.archive);
  else if (softDelete) list.push(ACTIONS.unarchive);
  if (softDelete) list.push(ACTIONS.delete);
  return list;
}

const DIALOG_COPY: Record<
  SupportRowActionId,
  { title: string; confirm: string; body: string; done: string }
> = {
  accept: {
    title: "قبول الطلب",
    confirm: "تأكيد القبول",
    body: "سيُعتمد الطلب وتتغير حالته إلى «مكتمل».",
    done: "تم قبول الطلب",
  },
  reject: {
    title: "رفض الطلب",
    confirm: "تأكيد الرفض",
    body: "ستتغير حالة الطلب إلى «مرفوض». اكتب سبب الرفض كما سيظهر لمقدم الطلب عند متابعة طلبه.",
    done: "تم رفض الطلب",
  },
  archive: {
    title: "أرشفة الطلب",
    confirm: "تأكيد الأرشفة",
    body: "سيُنقل الطلب إلى «الأرشيف» للرجوع إليه لاحقًا.",
    done: "تمت أرشفة الطلب",
  },
  unarchive: {
    title: "إلغاء أرشفة الطلب",
    confirm: "تأكيد النقل للنشطة",
    body: "سيعود الطلب إلى النشطة دون تغيير قرار المعالجة.",
    done: "تم إلغاء الأرشفة",
  },
  delete: {
    title: "حذف الطلب",
    confirm: "نقل إلى المحذوف",
    body: "سيُنقل الطلب إلى تبويب «المحذوف».",
    done: "تم نقل الطلب إلى المحذوف",
  },
  restore: {
    title: "استعادة الطلب",
    confirm: "تأكيد الاستعادة",
    body: "سيُستعاد الطلب إلى موضعه السابق دون تغيير قرار المعالجة. الطلبات التاريخية التي لا يتوفر لها موضع سابق تعود إلى الأرشيف.",
    done: "تمت استعادة الطلب",
  },
};

export function SupportRowActions({
  kind,
  id,
  requestNumber,
  name,
  status,
  storageState,
  detailHref,
  onDone,
  softDelete = false,
}: {
  kind: "individual" | "institutional";
  id: number;
  requestNumber: string;
  name: string;
  status: SupportRequestStatus;
  storageState?: SupportStorageState;
  detailHref: string;
  onDone: (message: string) => void;
  /** Backend-advertised storage capability. */
  softDelete?: boolean;
}) {
  const [action, setAction] = useState<ActionSpec>();
  const actions = supportRowActions(status, softDelete, storageState);
  // The decision (قبول / رفض) is one click away on every open request; the
  // rarer housekeeping actions stay in the overflow menu.
  const decisions = actions.filter(
    (item) => item.id === "accept" || item.id === "reject",
  );
  const rest = actions.filter(
    (item) => item.id !== "accept" && item.id !== "reject",
  );
  return (
    <div className={styles.rowActions}>
      {decisions.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`${styles.decisionButton} ${styles[`decision_${item.id}`] ?? ""}`}
          onClick={() => setAction(item)}
        >
          <ActionIcon id={item.id} />
          <span>{item.label}</span>
          <span className={styles.srOnly}> الطلب {requestNumber}</span>
        </button>
      ))}
      <Link className={requestStyles.detailsLink} href={detailHref}>
        <span>التفاصيل</span>
        <span className={styles.srOnly}> للطلب {requestNumber}</span>
        <b aria-hidden="true">←</b>
      </Link>
      <SupportRequestActionMenu
        actions={rest}
        requestNumber={requestNumber}
        onSelect={setAction}
      />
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
            onDone(message);
          }}
        />
      )}
    </div>
  );
}

export function SupportRequestActionMenu({
  actions,
  requestNumber,
  onSelect,
}: {
  actions: ActionSpec[];
  requestNumber: string;
  onSelect: (action: ActionSpec) => void;
}) {
  if (!actions.length) return null;
  return (
    <div className={styles.rowMenu}>
      <DropdownMenu
        trigger={
          <span className={styles.rowMenuTrigger} title="إجراءات أخرى">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="5" cy="12" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="19" cy="12" r="1.6" />
            </svg>
            <span className={styles.srOnly}>
              إجراءات أخرى الطلب {requestNumber}
            </span>
          </span>
        }
      >
        {actions.map((item) => (
          <DropdownMenuItem
            key={item.id}
            className={`${styles.menuItem} ${styles[`tone_${item.tone}`] ?? ""}`}
            onSelect={() => onSelect(item)}
          >
            <ActionIcon id={item.id} />
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenu>
    </div>
  );
}

export function ActionIcon({ id }: { id: SupportRowActionId }) {
  const paths: Record<SupportRowActionId, string> = {
    accept: "M5 12.5 10 17 19 7",
    reject: "M6 6l12 12M18 6 6 18",
    archive: "M4 6h16v4H4zM6 10v9h12v-9M10 14h4",
    unarchive: "M4 6h16v4H4zM6 10v9h12v-9M10 14h4",
    delete: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13",
    restore: "M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4",
  };
  return (
    <svg className={styles.menuIcon} viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[id]} />
    </svg>
  );
}

export function SupportStatusActionDialog({
  kind,
  id,
  requestNumber,
  name,
  status,
  action,
  onClose,
  onDone,
}: {
  kind: "individual" | "institutional";
  id: number;
  requestNumber: string;
  name: string;
  status: SupportRequestStatus;
  action: ActionSpec;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const copy = DIALOG_COPY[action.id];
  const reasonId = useId();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const needsReason = action.id === "reject";
  const reasonMissing = needsReason && !reason.trim();

  async function confirm() {
    if (reasonMissing) {
      setError("سبب الرفض مطلوب.");
      return;
    }
    setBusy(true);
    setError("");
    const values = supportActionValues(action, reason);
    try {
      await (kind === "individual"
        ? updateSupportRequest(String(id), values)
        : updateInstitutionalSupportRequest(String(id), values));
      onDone(
        `${copy.done} ${requestNumber} — ${action.id === "accept" || action.id === "reject" ? `الحالة الآن: ${supportRequestStatusLabels[action.target]}` : "قرار المعالجة محفوظ دون تغيير"}.`,
      );
    } catch (reasonError) {
      setError(
        reasonError instanceof SupportRequestClientError
          ? reasonError.message
          : "تعذر تحديث حالة الطلب. أعد المحاولة.",
      );
      setBusy(false);
    }
  }

  // Rendered at <body> level: the row's sticky action cell creates its own
  // stacking context, which would otherwise trap the modal under later rows.
  return createPortal(
    <Dialog
      open
      dismissible={!busy}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`${copy.title} ${requestNumber}`}
      footer={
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
            onClick={() => void confirm()}
          >
            {busy ? "جارٍ التنفيذ…" : copy.confirm}
          </Button>
        </div>
      }
    >
      <div className={styles.dialogBody}>
        <p className={styles.dialogSubject}>
          <strong>{name}</strong>
          <span dir="ltr">{requestNumber}</span>
        </p>
        {(action.id === "accept" || action.id === "reject") && (
          <p className={styles.dialogTransition} aria-label="تغيير الحالة">
            <span
              className={`${requestStyles.status} ${requestStyles[`status_${status}`] ?? ""}`}
            >
              {supportRequestStatusLabels[status]}
            </span>
            <b aria-hidden="true">←</b>
            <span
              className={`${requestStyles.status} ${requestStyles[`status_${action.target}`] ?? ""}`}
            >
              {supportRequestStatusLabels[action.target]}
            </span>
          </p>
        )}
        <p>{copy.body}</p>
        {action.id === "delete" && (
          <div className={styles.softDeleteNote} role="note">
            <strong>هذا ليس حذفًا نهائيًا.</strong> يبقى الطلب ومرفقاته محفوظين
            في قاعدة البيانات، ويختفي فقط من القوائم والتقارير الافتراضية، ولا
            يُرسل أي إشعار لمقدم الطلب. يمكنك استعادته لاحقًا من تبويب
            «المحذوف».
          </div>
        )}
        {(action.id === "accept" || action.id === "reject") && (
          <p className={styles.dialogHint}>
            قد يُرسل لمقدم الطلب إشعار بتغيّر الحالة إذا كانت إشعارات البريد
            مفعّلة.
          </p>
        )}
        {needsReason && (
          <label className={styles.reasonField} htmlFor={reasonId}>
            <span>
              سبب الرفض <em>(مطلوب)</em>
            </span>
            <textarea
              id={reasonId}
              value={reason}
              maxLength={5000}
              rows={4}
              disabled={busy}
              aria-invalid={Boolean(error) && reasonMissing}
              placeholder="مثال: لم تُستكمل المستندات المطلوبة."
              onChange={(event) => setReason(event.target.value)}
            />
            <small>
              {reason.length.toLocaleString(withDisplayDigits("ar-EG"))}
              {displayDigits(" / ٥٬٠٠٠")}
            </small>
          </label>
        )}
        {error && (
          <p className={styles.dialogError} role="alert">
            {error}
          </p>
        )}
      </div>
    </Dialog>,
    document.body,
  );
}

/** Polite success feedback for row actions; auto-hides. */
export function SupportToast({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onClose, 6000);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);
  return (
    <div className={styles.toastRegion} role="status" aria-live="polite">
      {message && (
        <div className={styles.toast}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.5 10 17 19 7" />
          </svg>
          <span>{message}</span>
          <button type="button" aria-label="إغلاق الإشعار" onClick={onClose}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
