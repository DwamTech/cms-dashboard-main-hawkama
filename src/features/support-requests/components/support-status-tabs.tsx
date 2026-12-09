"use client";
import { useRef, type KeyboardEvent } from "react";

import {
  supportRequestStatusLabels,
  type SupportRequestStatus,
} from "../support-requests.contracts";
import { formatSupportCount } from "./support-list-parts";
import styles from "./support-v5.module.css";

/** Quick-access tabs above the table. They drive the same `status` filter as the status select. */
export const supportStatusTabs: ReadonlyArray<{
  value: "" | SupportRequestStatus;
  label: string;
}> = [
  { value: "", label: "الكل" },
  { value: "pending", label: "الجديد" },
  { value: "archived", label: "الأرشيف" },
  { value: "rejected", label: "المرفوض" },
  { value: "deleted", label: "المحذوف" },
];

export function SupportStatusTabs({
  value,
  counts,
  total,
  controls,
  onChange,
  showDeleted = true,
}: {
  value: string;
  /** by_status counts (search + period, every status); omitted when statistics are unavailable. */
  counts?: Readonly<Record<string, number>>;
  /** Non-deleted total for the «الكل» tab. */
  total?: number;
  /** id of the table region the tabs control. */
  controls: string;
  onChange: (status: "" | SupportRequestStatus) => void;
  /** The «المحذوف» tab exists only where soft delete is supported (Bin Qasim). */
  showDeleted?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const tabs = showDeleted
    ? supportStatusTabs
    : supportStatusTabs.filter((tab) => tab.value !== "deleted");
  const activeIndex = tabs.findIndex((tab) => tab.value === value);
  const otherStatus =
    activeIndex < 0 && value
      ? supportRequestStatusLabels[value as SupportRequestStatus]
      : undefined;

  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys: Record<string, number> = {
      // RTL: the next tab is on the left.
      ArrowLeft: index + 1,
      ArrowRight: index - 1,
      Home: 0,
      End: tabs.length - 1,
    };
    const target = keys[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = (target + tabs.length) % tabs.length;
    const button =
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[
        next
      ];
    button?.focus();
    const tab = tabs[next];
    if (tab) onChange(tab.value);
  };

  return (
    <div className={styles.tabsBar}>
      <div
        ref={listRef}
        className={styles.tabs}
        role="tablist"
        aria-label="تصفية سريعة حسب حالة الطلب"
      >
        {tabs.map((tab, index) => {
          const selected = tab.value === value;
          const count = tab.value === "" ? total : counts?.[tab.value];
          return (
            <button
              key={tab.value || "all"}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={controls}
              tabIndex={selected || (activeIndex < 0 && index === 0) ? 0 : -1}
              className={`${styles.tab} ${tab.value === "deleted" ? styles.tabDeleted : ""}`}
              onClick={() => onChange(tab.value)}
              onKeyDown={(event) => move(event, index)}
            >
              <span>{tab.label}</span>
              {count !== undefined && (
                <b aria-label={`${formatSupportCount(count)} طلب`}>
                  {formatSupportCount(count)}
                </b>
              )}
            </button>
          );
        })}
      </div>
      {otherStatus && (
        <p className={styles.tabsOther} role="status">
          الحالة المحددة من الفلاتر: <strong>{otherStatus}</strong>
          <button type="button" onClick={() => onChange("")}>
            عرض الكل
          </button>
        </p>
      )}
    </div>
  );
}
