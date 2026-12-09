"use client";
import { useRef, type KeyboardEvent } from "react";
import styles from "./support-v5.module.css";
import { formatSupportCount } from "./support-list-parts";
const tabs = [
  { value: "active", label: "النشطة" },
  { value: "archived", label: "الأرشيف" },
  { value: "trashed", label: "المحذوفات" },
  { value: "all", label: "كل غير المحذوف" },
];
export function SupportStorageTabs({
  value,
  controls,
  counts,
  onChange,
  enabled,
}: {
  value: string;
  controls: string;
  counts?: Readonly<Record<string, number>> | undefined;
  total?: number;
  enabled: boolean;
  onChange: (value: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  if (!enabled) return null;
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = {
      ArrowLeft: index + 1,
      ArrowRight: index - 1,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = (next + tabs.length) % tabs.length;
    ref.current?.querySelectorAll<HTMLButtonElement>("button")[target]?.focus();
    onChange(tabs[target]!.value);
  }
  return (
    <div className={styles.tabsBar}>
      <div
        ref={ref}
        className={styles.tabs}
        role="tablist"
        aria-label="موضع تخزين الطلب، مستقل عن حالة المعالجة"
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={value === tab.value}
            aria-controls={controls}
            tabIndex={value === tab.value ? 0 : -1}
            className={styles.tab}
            onKeyDown={(event) => move(event, index)}
            onClick={() => onChange(tab.value)}
          >
            {tab.label}
            {counts?.[tab.value] !== undefined && (
              <b>{formatSupportCount(counts[tab.value]!)}</b>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
