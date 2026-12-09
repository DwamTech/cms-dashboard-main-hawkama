"use client";

import { useEffect } from "react";

import type { DashboardModuleKey } from "@/core/config/dashboard-module-keys";

import { useModuleAvailability } from "../module-availability-context";
import { supportedSettingKeys } from "../module-availability";
import { useSupportModules } from "../use-support-modules";

import { dashboardCopy } from "@/core/config/dashboard-copy";
import { Button, Skeleton } from "@/shared/components/ui/primitives";

import { ErrorState } from "@/shared/components/ui/feedback";

import type { SupportSettingKey } from "../settings.contracts";
import styles from "./settings.module.css";

const labels: Record<SupportSettingKey, [string, string]> = {
  individual_support_enabled: ["الدعم الفردي", "استقبال طلبات الأفراد"],
  institutional_support_enabled: ["الدعم المؤسسي", "استقبال طلبات الجهات"],
  module_feedback_enabled: [
    "الشكاوى والمقترحات والتقييم",
    "استقبال ملاحظات وتقييمات زوار الموقع",
  ],
  module_articles_enabled: [
    dashboardCopy.modules.articles.navigation,
    "إظهار محتوى هذا القسم المنشور للعامة",
  ],
  module_audios_enabled: ["الصوتيات للزوار", "التحكم في ظهور المقاطع الصوتية على الموقع العام"],
  module_listening_enabled: [
    `${dashboardCopy.modules.listening.navigation} للزوار`,
    "التحكم في ظهور المحتوى على الموقع العام فقط",
  ],
  module_hadith_cards_enabled: [
    dashboardCopy.modules.hadithCards.navigation,
    "إظهار مشروعات البطاقات الحديثية المصوّرة للعامة",
  ],
  module_visuals_enabled: ["المرئيات", "إظهار ميديول المرئيات"],
  module_scientific_videos_enabled: [
    dashboardCopy.modules.scientificVideos.navigation,
    "إظهار المكتبة المرئية الجديدة للعامة دون التأثير على ميديول المرئيات المشترك",
  ],
  module_galleries_enabled: ["المعارض", "إظهار ميديول المعارض"],
  module_library_enabled: [
    dashboardCopy.modules.library.navigation,
    "إظهار المصنَّفات وملفات القراءة والتحميل للعامة",
  ],
  module_dissertations_enabled: [
    dashboardCopy.modules.dissertations.navigation,
    "إظهار الرسائل العلمية وسجل الإشراف والمشاركة للعامة",
  ],
  module_scientific_fatwas_enabled: [
    dashboardCopy.modules.scientificFatwas.navigation,
    "إظهار المسائل والأجوبة العلمية المنشورة للعامة",
  ],
  module_ijazat_enabled: ["الإجازات", "إظهار الإجازات المنشورة للزوار"],
  module_hadith_discussions_enabled: ["المذاكرات الحديثية", "إظهار المذاكرات المنشورة ومرفقاتها للزوار"],
  module_links_enabled: ["الروابط", "إظهار ميديول الروابط"],
};

const masterBySetting: Partial<Record<SupportSettingKey, DashboardModuleKey>> =
  {
    individual_support_enabled: "supportIndividual",
    institutional_support_enabled: "supportInstitutional",
    module_articles_enabled: "articles",
    module_audios_enabled: "listening",
    module_listening_enabled: "listening",
    module_hadith_cards_enabled: "hadithCards",
    module_visuals_enabled: "legacyVisuals",
    module_galleries_enabled: "galleryMedia",
    module_library_enabled: "library",
    module_dissertations_enabled: "dissertations",
    module_scientific_fatwas_enabled: "scientificFatwas",
  module_hadith_discussions_enabled: "hadithDiscussions",
  module_ijazat_enabled: "ijazat",
    module_scientific_videos_enabled: "scientificVideos",
    module_feedback_enabled: "feedback",
  };

export function SupportSettingsPanel({
  runtimeManaged = false,
  modules,
  savingModules = false,
}: {
  runtimeManaged?: boolean;
  modules?: Record<string, boolean>;
  savingModules?: boolean;
}) {
  const flags = useModuleAvailability();
  const availableKeys =
    runtimeManaged && modules
      ? (Object.keys(labels) as SupportSettingKey[]).filter((key) => {
          const master = masterBySetting[key];
          return (
            master === undefined ||
            Object.hasOwn(modules, master) ||
            key === "individual_support_enabled" ||
            key === "institutional_support_enabled"
          );
        })
      : supportedSettingKeys(flags);
  const { settings, loading, saving, error, notice, change, refresh } =
    useSupportModules();
  useEffect(() => {
    void refresh();
  }, [modules, refresh]);
  const blocked = (key: SupportSettingKey) => {
    const master = masterBySetting[key];
    return master !== undefined && modules?.[master] === false;
  };
  const anyIntakeBlocked =
    blocked("individual_support_enabled") ||
    blocked("institutional_support_enabled");
  const loadError = !settings && !loading ? error : "";
  if (loading)
    return (
      <Skeleton
        className={styles.largeSkeleton ?? ""}
        aria-label="جار التحميل"
      />
    );
  if (loadError)
    return (
      <ErrorState
        retryLabel="إعادة المحاولة"
        title="تعذر تحميل إعدادات الخدمات"
        description={loadError}
        onRetry={() => void refresh()}
      />
    );
  if (!settings) return null;

  return (
    <div className={styles.sectionStack}>
      <div className={styles.sectionHeading}>
        <div>
          <span className={styles.adminKicker}>للمطور فقط</span>
          <h2>ظهور المحتوى للزوار واستقبال الطلبات</h2>
          <p>
            تتحكم هذه المفاتيح في عرض المحتوى واستقبال الطلبات من الموقع. تظل
            إدارة السجلات متاحة طالما وحدتها تعمل. لإعادة استقبال طلبات الدعم
            بعد إعادة تشغيل وحدته، فعّل الاستقبال هنا.
          </p>
        </div>
      </div>
      {notice && <p className={styles.successNotice}>{notice}</p>}
      {error && (
        <p className={styles.errorNotice} role="alert">
          {error}
        </p>
      )}
      <div className={styles.bulkBar}>
        <div>
          <strong>بوابتا الدعم</strong>
          <small>تفعيل أو إيقاف استقبال الطلبات الفردية والمؤسسية معًا.</small>
        </div>
        <div>
          <Button
            variant="secondary"
            disabled={saving || loading || savingModules || anyIntakeBlocked}
            onClick={() => void change("bulk", true)}
          >
            تفعيل الكل
          </Button>
          <Button
            variant="secondary"
            disabled={saving || loading || savingModules || anyIntakeBlocked}
            onClick={() => void change("bulk", false)}
          >
            إيقاف الكل
          </Button>
        </div>
      </div>
      <div className={styles.toggleGrid}>
        {availableKeys.map((key) => {
          const unavailable = blocked(key);
          const on = !unavailable && settings[key];
          return (
            <article className={styles.toggleCard} key={key}>
              <div>
                <strong>{labels[key][0]}</strong>
                <small>{labels[key][1]}</small>
                {unavailable && (
                  <small>
                    يتاح هذا المفتاح عند تشغيل وحدته في لوحة التحكم.
                  </small>
                )}
              </div>
              <button
                type="button"
                role="switch"
                aria-label={labels[key][0]}
                disabled={saving || loading || savingModules || unavailable}
                aria-checked={on}
                className={on ? styles.switchOn : styles.switchOff}
                onClick={() => void change(key, !on)}
              >
                <span />
                {unavailable ? "غير متاح" : on ? "مفعّل" : "متوقف"}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
