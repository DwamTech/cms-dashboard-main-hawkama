"use client";

import { useRouter } from "next/navigation";

import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
import { dashboardCopy } from "@/core/config/dashboard-copy";
import type { SettingsTab } from "../settings.contracts";
import { ContactSettings } from "./contact-settings";
import { IdentitySettings } from "./identity-settings";
import { SiteStatusSettings } from "./site-status-settings";
import { DeveloperModulesSettings } from "./developer-modules-settings";
import type { JoinNavigationVisibility } from "@/server/modules/join-navigation";
import styles from "./settings.module.css";

const tabs: Array<{
  id: SettingsTab;
  label: string;
  description: string;
  access: "settings" | "admin" | "developer";
}> = [
  {
    id: "contact",
    label: "بيانات التواصل والمنشأة",
    description: "المنشأة والأرقام وشبكات التواصل",
    access: "settings",
  },
  {
    id: "identity",
    label: "هوية الموقع",
    description: "الاسم والوصف والشعار والألوان للموقع العام",
    access: "settings",
  },
  {
    id: "status",
    label: "حالة الموقع",
    description: "فتح الموقع أو إيقافه مؤقتًا",
    access: "admin",
  },
  {
    id: "modules",
    label: "الميديولات",
    description: "تشغيل ميديولات لوحة التحكم وإيقافها",
    access: "developer",
  },
];

export function SettingsPageView({
  initialTab,
  isAdmin,
  isDeveloper = false,
  emailManagementEnabled = false,
  joinNavigation = {},
}: {
  initialTab: SettingsTab;
  isAdmin: boolean;
  isDeveloper?: boolean;
  emailManagementEnabled?: boolean;
  joinNavigation?: JoinNavigationVisibility;
}) {
  const router = useRouter();
  const visibleTabs = tabs.filter(
    (tab) =>
      tab.access === "settings" ||
      (tab.access === "admin" && isAdmin) ||
      (tab.access === "developer" && isDeveloper),
  );

  const selectTab = (tab: SettingsTab) => {
    if (!visibleTabs.some((item) => item.id === tab)) return;
    router.replace(`/dashboard/settings?tab=${tab}`, { scroll: false });
  };

  return (
    <PageContainer>
      <main className={styles.page}>
        <HeroSection
          eyebrow="مركز التحكم"
          title={dashboardCopy.modules.settings.pages.list}
          description="بيانات التواصل الظاهرة في الموقع وحالة الموقع، مع حفظ مستقل لكل مجموعة."
          actions={
            <div className={styles.heroBadge} aria-label="حالة الاتصال">
              <span aria-hidden="true" />
              متصل
            </div>
          }
        />

        <nav className={styles.tabs} aria-label="أقسام الإعدادات">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={initialTab === tab.id}
              className={initialTab === tab.id ? styles.activeTab : undefined}
              onClick={() => selectTab(tab.id)}
            >
              <strong>{tab.label}</strong>
              <small>{tab.description}</small>
            </button>
          ))}
        </nav>

        <section role="tabpanel" className={styles.panel}>
          {initialTab === "contact" && (
            <ContactSettings emailManagementEnabled={emailManagementEnabled} />
          )}
          {initialTab === "identity" && <IdentitySettings />}
          {isAdmin && initialTab === "status" && <SiteStatusSettings />}
          {isDeveloper && initialTab === "modules" && (
            <DeveloperModulesSettings joinNavigation={joinNavigation} />
          )}
        </section>
      </main>
    </PageContainer>
  );
}
