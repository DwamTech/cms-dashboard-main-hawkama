"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import styles from "./library-indexes.module.css";

type WordMode = "text" | "image" | "both";
const options: { value: WordMode; label: string; description: string }[] = [
  { value: "text", label: "نص الكلمة", description: "اكتب كلمة الزائر مباشرة" },
  {
    value: "image",
    label: "صورة الكلمة",
    description: "ارفع صورة للكلمة المكتوبة",
  },
  {
    value: "both",
    label: "نص وصورة",
    description: "اعرض الكلمة مع صورتها معًا",
  },
];

function ModeIcon({ mode }: { mode: WordMode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {mode === "text" ? (
        <>
          <path d="M5 5h14M12 5v14M8 19h8" />
          <path d="M5 8V5m14 3V5" />
        </>
      ) : mode === "image" ? (
        <>
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <circle cx="8" cy="8" r="1.5" />
          <path d="m3 17 5-5 4 4 4-6 5 7" />
        </>
      ) : (
        <>
          <rect x="3" y="3" width="13" height="13" rx="3" />
          <path d="m4 13 4-4 4 4M9 20h11V9M17 13h3M13 17h7" />
        </>
      )}
    </svg>
  );
}

export function WordModeSelect({
  value,
  onChange,
  disabled,
}: {
  value: WordMode;
  onChange: (value: WordMode) => void;
  disabled: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = options.find((option) => option.value === value)!;
  const pendingFocus = useRef(0);
  useEffect(() => {
    if (!open) return;
    buttons.current[pendingFocus.current]?.focus();
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function show(index: number) {
    pendingFocus.current = index;
    setOpen(true);
  }
  function select(mode: WordMode) {
    onChange(mode);
    setOpen(false);
    trigger.current?.focus();
  }
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowDown") next = (index + 1) % options.length;
    else if (event.key === "ArrowUp")
      next = (index + options.length - 1) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
      return;
    } else if (event.key === "Tab") {
      return;
    } else if (event.key.length === 1) {
      const match = options.findIndex((option) =>
        option.label.startsWith(event.key),
      );
      if (match === -1) return;
      next = match;
    } else return;
    event.preventDefault();
    buttons.current[next]?.focus();
  }

  return (
    <div
      ref={root}
      className={styles.modeSelect}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <span id={`${id}-label`} className={styles.modeSelectLabel}>
        نوع كلمة الزائر
      </span>
      <button
        ref={trigger}
        type="button"
        className={styles.modeSelectTrigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        aria-labelledby={`${id}-label ${id}-value`}
        disabled={disabled}
        onClick={() =>
          open
            ? setOpen(false)
            : show(options.findIndex((option) => option.value === value))
        }
        onKeyDown={(event) => {
          if (["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault();
            show(options.findIndex((option) => option.value === value));
          }
        }}
      >
        <span className={styles.modeOptionIcon}>
          <ModeIcon mode={value} />
        </span>
        <span className={styles.modeOptionCopy}>
          <strong id={`${id}-value`}>{selected.label}</strong>
          <small>{selected.description}</small>
        </span>
        <svg
          className={styles.modeChevron}
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div
          id={`${id}-options`}
          role="listbox"
          aria-labelledby={`${id}-label`}
          className={styles.modeOptions}
        >
          <div className={styles.modeOptionsHeading} aria-hidden="true">
            اختر طريقة عرض الكلمة
          </div>
          {options.map((option, index) => (
            <button
              key={option.value}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              role="option"
              aria-selected={value === option.value}
              tabIndex={-1}
              className={styles.modeOption}
              onClick={() => select(option.value)}
              onKeyDown={(event) => navigate(event, index)}
            >
              <span className={styles.modeOptionIcon}>
                <ModeIcon mode={option.value} />
              </span>
              <span className={styles.modeOptionCopy}>
                <strong>{option.label}</strong>
                <small>{option.description}</small>
              </span>
              <span className={styles.modeCheck} aria-hidden="true">
                {value === option.value ? "✓" : ""}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
