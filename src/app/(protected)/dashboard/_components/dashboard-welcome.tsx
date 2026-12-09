"use client";
import Image from "next/image";
import Link from "next/link";
import { themeConfig } from "@/design-system/theme/theme.config";
import {
  useAdminShellAdmin,
  useAdminShellNavigation,
} from "@/shared/components/layout/admin-shell";
import { useRequestActivity } from "@/features/request-activity/request-activity.client";
import {
  categoryLabels,
  categoryListHref,
  requestCategories,
} from "@/features/request-activity/request-activity.contracts";
import { activityNavigationCategories } from "@/features/request-activity/request-activity-navigation";
import { withDisplayDigits } from "@/shared/lib/arabic-format";
import { localTimezone } from "@/shared/lib/local-time";
import styles from "./dashboard-welcome.module.css";

const categoryIcons: Record<(typeof requestCategories)[number], string> = {
  individual: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
  institutional:
    "M4 21V6l8-3 8 3v15M2 21h20M9 21v-5h6v5M8 9h1m6 0h1M8 13h1m6 0h1",
  complaint:
    "M12 8v5m0 3h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  suggestion:
    "M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.6 10.8c.8.6 1.1 1.4 1.1 2.2h5c0-.8.3-1.6 1.1-2.2A6 6 0 0 0 12 3Z",
};

/** Dashboard hero: identity, greeting and the live new-request numbers. */
export function DashboardWelcome() {
  const admin = useAdminShellAdmin();
  const navigation = useAdminShellNavigation();
  const { data } = useRequestActivity();
  const today = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
    timeZone: localTimezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  // Only the request types this account can actually open.
  const categories = activityNavigationCategories(navigation);
  const format = (value: number) =>
    value.toLocaleString(withDisplayDigits("ar-EG"));

  return (
    <section className={styles.hero} aria-labelledby="management-welcome">
      <div className={styles.identity}>
        <div className={styles.logo}>
          <Image
            src={themeConfig.brand.logo}
            alt={themeConfig.brand.name}
            width={180}
            height={75}
            priority
          />
        </div>
        <div className={styles.copy}>
          <span className={styles.date}>{today || " "}</span>
          <h1 id="management-welcome">أهلًا، {admin.name}</h1>
          <p>{themeConfig.brand.name}</p>
        </div>
      </div>

      {categories.length > 0 && (
        <ul className={styles.kpis} aria-label="الطلبات الجديدة">
          {categories.map((category) => {
            const summary = data?.categories[category];
            return (
              <li key={category}>
                <Link
                  href={categoryListHref(category)}
                  className={styles.kpi}
                  data-category={category}
                >
                  <span className={styles.kpiIcon} aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d={categoryIcons[category]} />
                    </svg>
                  </span>
                  <span className={styles.kpiBody}>
                    <span className={styles.kpiLabel}>
                      {categoryLabels[category]}
                    </span>
                    <strong>{summary ? format(summary.new) : "—"}</strong>
                    <small>
                      {summary ? `جديد من ${format(summary.total)} طلب` : " "}
                    </small>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
