import {
  requestStorage,
  supportRequestStatusLabels,
  supportStorageLabels,
  type SupportRequestStatus,
  type SupportStorageState,
} from "../support-requests.contracts";
import styles from "./support-requests.module.css";

export function SupportStatusBadges({
  status,
  storage,
  workflowUnknown = false,
  showActiveStorage = false,
}: {
  status: SupportRequestStatus;
  storage?: SupportStorageState | undefined;
  workflowUnknown?: boolean;
  showActiveStorage?: boolean;
}) {
  const state = requestStorage(status, storage);
  const unknown =
    workflowUnknown || status === "archived" || status === "deleted";
  const storageTone =
    state === "archived"
      ? styles.status_archived
      : state === "trashed"
        ? styles.status_deleted
        : "";

  return (
    <span className={styles.statusBadges}>
      <span
        className={`${styles.status} ${!unknown ? styles[`status_${status}`] : ""}`}
        title={unknown ? "حالة المعالجة التاريخية غير موثقة" : undefined}
      >
        <span className="sr-only">حالة المعالجة: </span>
        {unknown ? "غير موثقة" : supportRequestStatusLabels[status]}
      </span>
      {(state !== "active" || showActiveStorage) && (
        <span
          className={`${styles.status} ${styles.storageBadge} ${storageTone}`}
        >
          <span className="sr-only">موضع الطلب: </span>
          {supportStorageLabels[state]}
        </span>
      )}
    </span>
  );
}
