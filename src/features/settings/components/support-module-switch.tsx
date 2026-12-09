"use client";
import { useCanManageSupportSettings } from "@/shared/components/layout/admin-shell";
import { useSupportModules } from "../use-support-modules";
import styles from "./settings.module.css";

export function SupportModuleSwitch({
  kind,
}: {
  kind: "individual" | "institutional";
}) {
  const allowed = useCanManageSupportSettings();
  const { settings, saving, loading, error, notice, change, refresh } =
    useSupportModules(allowed);
  if (!allowed) return null;
  const key =
    kind === "individual"
      ? "individual_support_enabled"
      : "institutional_support_enabled";
  return (
    <div className={styles.heroModuleSwitch} aria-busy={loading || saving}>
      <span>استقبال طلبات جديدة</span>
      <button
        type="button"
        role="switch"
        aria-label="استقبال طلبات الدعم"
        aria-checked={settings?.[key] ?? false}
        disabled={loading || saving || !settings}
        className={settings?.[key] ? styles.switchOn : styles.switchOff}
        onClick={() => void change(key, !settings?.[key])}
      >
        <span />
        {loading
          ? "جارٍ التحقق…"
          : saving
            ? "جارٍ الحفظ…"
            : !settings
              ? "غير متاح"
              : settings[key]
                ? "مفعّل"
                : "متوقف"}
      </button>
      {error ? (
        <div role="alert">
          {error}{" "}
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={saving || loading}
          >
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <small role="status">
          {notice || "تبقى الطلبات السابقة متاحة للإدارة"}
        </small>
      )}
    </div>
  );
}
