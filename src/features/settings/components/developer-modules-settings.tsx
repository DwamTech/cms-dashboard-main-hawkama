"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  dashboardModuleCatalog,
  dashboardModuleKeys,
  type DashboardModuleKey,
} from "@/core/config/dashboard-module-keys";
import { displayDigits } from "@/shared/lib/arabic-format";
import { Button, Skeleton } from "@/shared/components/ui/primitives";
import { ErrorState } from "@/shared/components/ui/feedback";

import {
  getDashboardModules,
  SettingsClientError,
  updateDashboardModules,
} from "../settings.client";
import { SupportSettingsPanel } from "./support-settings-panel";
import { JoinNavigationSwitches } from "./join-navigation-switches";
import type { JoinNavigationVisibility } from "@/server/modules/join-navigation";
import styles from "./settings.module.css";

type States = Record<string, boolean>;

const unavailableLabels: Record<string, string> = {
  pgvector_required: "تتطلب PostgreSQL مع امتداد pgvector.",
  ai_provider_configuration_required: "تحتاج إعداد مزود الذكاء الاصطناعي.",
  schema_required: "بنية قاعدة البيانات غير جاهزة.",
};

/**
 * Developer-only: which modules exist in this dashboard. A switched-off module
 * disappears from the menu and its pages for everyone, without env files or a
 * rebuild. Facility statistics is a sidebar-only visibility preference.
 */
export function DeveloperModulesSettings({ joinNavigation = {} }: { joinNavigation?: JoinNavigationVisibility }) {
  const router = useRouter();
  const [modules, setModules] = useState<States>();
  const [unavailable, setUnavailable] = useState<Record<string, string>>({});
  const [runtimeManaged, setRuntimeManaged] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState<DashboardModuleKey | "bulk">();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getDashboardModules(controller.signal)
      .then((result) => {
        if (!active) return;
        setModules(result.modules);
        setUnavailable(result.unavailable ?? {});
        setRuntimeManaged(result.runtime_managed ?? false);
        setLoadError("");
      })
      .catch((reason: unknown) => {
        if (active)
          setLoadError(
            reason instanceof Error ? reason.message : "تعذر تحميل الميديولات.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  async function save(changes: States, target: DashboardModuleKey | "bulk") {
    setSaving(target);
    setError("");
    setNotice("");
    try {
      const result = await updateDashboardModules(changes);
      setModules(result.modules);
      setUnavailable(result.unavailable ?? {});
      setRuntimeManaged(result.runtime_managed ?? false);
      setNotice("تم حفظ حالة الميديولات. القائمة الجانبية تتحدث الآن.");
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof SettingsClientError && reason.status === 403
          ? "تفعيل الميديولات وإيقافها متاح لحساب المطور فقط."
          : reason instanceof Error
            ? reason.message
            : "تعذر حفظ حالة الميديولات.",
      );
    } finally {
      setSaving(undefined);
    }
  }

  if (loading)
    return (
      <Skeleton
        className={styles.largeSkeleton ?? ""}
        aria-label="جار التحميل"
      />
    );
  if (loadError || !modules)
    return (
      <ErrorState
        retryLabel="إعادة المحاولة"
        title="تعذر تحميل الميديولات"
        description={loadError || "تعذر تحميل الميديولات."}
        onRetry={() => {
          setLoading(true);
          setReloadKey((value) => value + 1);
        }}
      />
    );

  const availableKeys = dashboardModuleKeys.filter((key) => Object.hasOwn(modules, key));
  const onCount = availableKeys.filter(
    (key) => modules[key] === true,
  ).length;

  return (
    <div className={styles.sectionStack}>
      <div className={styles.sectionHeading}>
        <div>
          <span className={styles.adminKicker}>للمطور فقط</span>
          <h2>موديولات لوحة التحكم</h2>
          <p>
            تتحكم المفاتيح في إتاحة أقسام الإدارة وما يرتبط بها من صفحات وخدمات
            عامة. يظهر سبب تعذّر تشغيل أي وحدة بجوار مفتاحها. مفتاح إحصائيات
            المنشأة يتحكم في ظهور رابطها في القائمة.
          </p>
        </div>
      </div>
      {notice && (
        <p className={styles.successNotice} role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className={styles.errorNotice} role="alert">
          {error}
        </p>
      )}
      <div className={styles.bulkBar}>
        <div>
          <strong>
            {displayDigits(`${onCount} من ${availableKeys.length}`)}{" "}
            ميديول تعمل
          </strong>
          <small>غيّر ميديولًا واحدًا من بطاقته، أو الكل مرة واحدة.</small>
        </div>
        <div>
          <Button
            variant="secondary"
            disabled={saving !== undefined}
            onClick={() =>
              void save(
                Object.fromEntries(
                  availableKeys
                    .filter((key) => !unavailable[key])
                    .map((key) => [key, true]),
                ),
                "bulk",
              )
            }
          >
            تشغيل الكل
          </Button>
        </div>
      </div>

      {dashboardModuleCatalog.flatMap((group) => {
        const items = group.items.filter((item) => availableKeys.includes(item.key));
        return items.length ? [{ ...group, items }] : [];
      }).map((group) => (
        <section key={group.group} className={styles.moduleGroup}>
          <h3>{group.group}</h3>
          <div className={styles.toggleGrid}>
            {group.items.map((item) => {
              const on = modules[item.key] === true;
              const reason = unavailable[item.key];
              const status =
                item.key === "facilityStats"
                  ? on
                    ? "ظاهرة"
                    : "مخفية"
                  : on
                    ? "تعمل"
                    : "متوقفة";
              return (
                <article
                  className={`${styles.toggleCard} ${on ? "" : styles.toggleCardOff} ${item.key === "applications" ? styles.joinToggleCard : ""}`}
                  key={item.key}
                >
                  <div>
                    <strong>{item.label}</strong>
                    <small>{item.hint}</small>
                    {reason && (
                      <small>
                        {unavailableLabels[reason] ?? "الوحدة غير جاهزة."}
                      </small>
                    )}
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={item.label}
                    aria-checked={on}
                    disabled={saving !== undefined || Boolean(reason && !on)}
                    className={on ? styles.switchOn : styles.switchOff}
                    onClick={() => void save({ [item.key]: !on }, item.key)}
                  >
                    <span />
                    {saving === item.key
                      ? "جارٍ الحفظ…"
                      : reason
                        ? "غير متاحة"
                        : status}
                  </button>
                  {item.key === "applications" && <JoinNavigationSwitches visibility={joinNavigation} disabled={saving !== undefined || !on} />}
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <SupportSettingsPanel
        modules={modules}
        savingModules={saving !== undefined}
        runtimeManaged={runtimeManaged}
      />
    </div>
  );
}
