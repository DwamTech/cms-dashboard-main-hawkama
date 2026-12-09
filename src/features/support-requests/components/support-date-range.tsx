"use client";
import { useState } from "react";
import { Button } from "@/shared/components/ui";
import styles from "./support-requests.module.css";
import layout from "./support-management.module.css";

export function SupportDateRange({
  from = "",
  to = "",
  onApply,
  variant = "fieldset",
}: {
  from?: string | undefined;
  to?: string | undefined;
  onApply: (from: string, to: string) => void;
  /** "toolbar" is the compact layout used inside the support filter panel; the default keeps the original markup. */
  variant?: "fieldset" | "toolbar";
}) {
  const [start, setStart] = useState(from);
  const [end, setEnd] = useState(to);
  const invalid = Boolean(start && end && start > end);
  if (variant === "toolbar") {
    return (
      <div className={layout.period} role="group" aria-label="الفترة الزمنية">
        <p className={layout.periodLabel}>الفترة الزمنية</p>
        <label className={layout.dateField}>
          من
          <input
            className={layout.dateInput}
            aria-label="من تاريخ"
            type="date"
            value={start}
            max={end || undefined}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label className={layout.dateField}>
          إلى
          <input
            className={layout.dateInput}
            aria-label="إلى تاريخ"
            type="date"
            value={end}
            min={start || undefined}
            onChange={(e) => setEnd(e.target.value)}
          />
        </label>
        <div className={layout.periodActions}>
          <Button
            type="button"
            disabled={invalid}
            onClick={() => onApply(start, end)}
          >
            تطبيق الفترة
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setStart("");
              setEnd("");
              onApply("", "");
            }}
          >
            مسح الفترة
          </Button>
        </div>
        {invalid && (
          <span className={layout.periodError} role="alert">
            تاريخ النهاية يجب أن يلي تاريخ البداية أو يساويه.
          </span>
        )}
      </div>
    );
  }
  return (
    <fieldset className={styles.dateRange}>
      <legend>الفترة الزمنية</legend>
      <label>
        من
        <input
          aria-label="من تاريخ"
          type="date"
          value={start}
          max={end || undefined}
          onChange={(e) => setStart(e.target.value)}
        />
      </label>
      <label>
        إلى
        <input
          aria-label="إلى تاريخ"
          type="date"
          value={end}
          min={start || undefined}
          onChange={(e) => setEnd(e.target.value)}
        />
      </label>
      <Button
        type="button"
        disabled={invalid}
        onClick={() => onApply(start, end)}
      >
        تطبيق الفترة
      </Button>
      <Button
        type="button"
        variant="secondary"
        onClick={() => {
          setStart("");
          setEnd("");
          onApply("", "");
        }}
      >
        مسح الفترة
      </Button>
      {invalid && (
        <span role="alert">
          تاريخ النهاية يجب أن يلي تاريخ البداية أو يساويه.
        </span>
      )}
    </fieldset>
  );
}
