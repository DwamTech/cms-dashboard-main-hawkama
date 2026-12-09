"use client";

import { useEffect, useMemo, useRef } from "react";

import type { DashboardModuleStates } from "@/core/config/dashboard-module-keys";
import type { DashboardPermission } from "@/features/auth/domain/auth.contracts";
import { formatArabicNumber } from "@/shared/lib/arabic-format";

import {
  availableSupervisorModules,
  grantModule,
  moduleGrantState,
  revokeModule,
  type SupervisorModule,
} from "../supervisor-modules";
import styles from "./supervisors.module.css";

function ModuleCheckbox({
  state,
  label,
  disabled,
  onToggle,
}: {
  state: "none" | "partial" | "full";
  label: string;
  disabled: boolean;
  onToggle: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = state === "partial";
  }, [state]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className={styles.moduleCheckbox}
      aria-label={label}
      checked={state === "full"}
      disabled={disabled}
      onChange={onToggle}
    />
  );
}

/** The modules an administrator may hand to a supervisor: only the ones switched on. */
export function SupervisorModulePicker({
  states,
  value,
  onChange,
  offered = () => true,
  disabled = false,
}: {
  states: DashboardModuleStates;
  value: readonly DashboardPermission[];
  onChange: (permissions: DashboardPermission[]) => void;
  /** Extra deployment rule on top of the developer switch (e.g. a public-site switch). */
  offered?: (module: SupervisorModule) => boolean;
  disabled?: boolean;
}) {
  const modules = useMemo(
    () => availableSupervisorModules(states).filter(offered),
    [states, offered],
  );
  if (modules.length === 0)
    return (
      <p className={styles.moduleEmpty}>
        لا توجد وحدات مفعّلة لمنحها للمشرف حاليًا. تُفعَّل الوحدات من حساب
        المطوّر.
      </p>
    );
  const chosen = modules.filter(
    (module) => moduleGrantState(module, value) !== "none",
  ).length;
  const everyoneOptional = modules.filter((module) => !module.sensitive);

  return (
    <div className={styles.modulePicker}>
      <div className={styles.moduleToolbar}>
        <p aria-live="polite">
          <strong>{formatArabicNumber(chosen)}</strong> من{" "}
          {formatArabicNumber(modules.length)} وحدة مختارة
        </p>
        <div>
          <button
            type="button"
            disabled={disabled}
            title="يحدد كل الوحدات عدا الحساسة منها"
            onClick={() =>
              onChange(
                everyoneOptional.reduce(
                  (permissions, module) => grantModule(permissions, module),
                  [...value],
                ),
              )
            }
          >
            تحديد الكل
          </button>
          <button
            type="button"
            disabled={disabled || chosen === 0}
            onClick={() =>
              onChange(
                modules.reduce(
                  (permissions, module) => revokeModule(permissions, module),
                  [...value],
                ),
              )
            }
          >
            مسح الاختيار
          </button>
        </div>
      </div>
      <ul className={styles.moduleGrid}>
        {modules.map((module) => {
          const state = moduleGrantState(module, value);
          const label = module.label(states);
          return (
            <li key={module.id}>
              <label
                className={`${styles.moduleCard} ${
                  state !== "none" ? styles.moduleSelected : ""
                }`}
              >
                <ModuleCheckbox
                  state={state}
                  label={label}
                  disabled={disabled}
                  onToggle={() =>
                    onChange(
                      state === "full"
                        ? revokeModule(value, module)
                        : grantModule(value, module),
                    )
                  }
                />
                <span className={styles.moduleText}>
                  <strong>{label}</strong>
                  <small>{module.hint}</small>
                </span>
                {module.sensitive && (
                  <em className={styles.sensitiveBadge}>حساسة</em>
                )}
                {state === "partial" && (
                  <em className={styles.partialBadge}>صلاحيات جزئية</em>
                )}
              </label>
              {state !== "none" && module.advanced && (
                <fieldset className={styles.moduleAdvanced} disabled={disabled}>
                  <legend>صلاحيات متقدمة (منح صريح)</legend>
                  {module.advanced.map((extra) => (
                    <label key={extra.permission}>
                      <input
                        type="checkbox"
                        checked={value.includes(extra.permission)}
                        onChange={(event) =>
                          onChange(
                            event.target.checked
                              ? [...new Set([...value, extra.permission])]
                              : value.filter(
                                  (permission) =>
                                    permission !== extra.permission,
                                ),
                          )
                        }
                      />
                      <span>
                        {extra.label}
                        <small>{extra.hint}</small>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
