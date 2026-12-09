"use client";
import { useState } from "react";
import { SupportDateRange } from "./support-date-range";
import { SupportInsights } from "./support-insights";
import type { SupportRequestQuery } from "../support-requests.contracts";
import styles from "./support-requests.module.css";

export function SupportDashboard() {
  const [query, setQuery] = useState<SupportRequestQuery>({});
  return (
    <section className={styles.page} dir="rtl" aria-label="مؤشرات الدعم">
      <h2>إحصائيات دعم الأفراد والمؤسسات</h2>
      <SupportDateRange
        onApply={(from, to) =>
          setQuery({
            ...(from ? { date_from: from } : {}),
            ...(to ? { date_to: to } : {}),
          })
        }
      />
      <SupportInsights query={query} dashboard />
    </section>
  );
}
