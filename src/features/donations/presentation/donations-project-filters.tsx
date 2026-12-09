"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, FilterPanel, Input, Select } from "@/shared/components/ui";
import {
  projectStatuses,
  type ProjectQuery,
} from "../domain/donations.contracts";
import styles from "./donations.module.css";

export function DonationsProjectFilters({ query }: { query: ProjectQuery }) {
  const [status, setStatus] = useState<string>(query.status ?? "");
  const [perPage, setPerPage] = useState(String(query.per_page ?? 15));
  return (
    <FilterPanel
      title="تصفية المشاريع"
      description="اختر الحالة أو الدولة أو رقم التصنيف لعرض المشاريع المطابقة."
    >
      <form
        action="/dashboard/donations/projects"
        className={styles.filters}
        aria-label="تصفية المشاريع"
      >
        <label>
          <span>الحالة</span>
          <Select
            name="status"
            value={status}
            onValueChange={setStatus}
            options={[
              { value: "", label: "كل الحالات" },
              ...Object.entries(projectStatuses).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
        </label>
        <label>
          <span>رمز الدولة</span>
          <Input
            name="country_code"
            defaultValue={query.country_code}
            pattern="[A-Za-z]{2}"
            maxLength={2}
            placeholder="EG"
          />
        </label>
        <label>
          <span>رقم التصنيف</span>
          <Input
            name="donation_project_category_id"
            type="number"
            min="1"
            step="1"
            defaultValue={query.donation_project_category_id}
          />
        </label>
        <label>
          <span>عدد النتائج</span>
          <Select
            name="per_page"
            value={perPage}
            onValueChange={setPerPage}
            options={[...new Set([15, 25, 50, 100, query.per_page ?? 15])]
              .sort((a, b) => a - b)
              .map((size) => ({ value: String(size), label: String(size) }))}
          />
        </label>
        <Button type="submit">تطبيق</Button>
        <Link
          href="/dashboard/donations/projects"
          className="ui-button ui-button--secondary ui-focus"
        >
          مسح التصفية
        </Link>
      </form>
    </FilterPanel>
  );
}
