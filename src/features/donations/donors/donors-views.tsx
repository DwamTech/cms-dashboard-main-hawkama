import { withDisplayDigits } from "@/shared/lib/arabic-format";
import { donationMoney } from "@/shared/components/currency/donation-money-value";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FilterPanel,
  Input,
  Label,
} from "@/shared/components/ui";
import {
  privacyStates,
  donorHref,
  type Donor,
  type DonorPage,
  type ContributionPage,
  type DonorQuery,
} from "./donors.contracts";
import {
  formatAcceptanceDate,
} from "../presentation/donations.format";
import styles from "./donors.module.css";
export function DonorUnavailable() {
  return (
    <ErrorState
      title="تعذر تحميل البيانات"
      description="بيانات المتبرعين غير متاحة حالياً. حاول مرة أخرى لاحقاً."
    />
  );
}
export function DonorPagination({
  meta,
  query,
  base,
}: {
  meta: DonorPage["meta"];
  query: DonorQuery;
  base?: string;
}) {
  return (
    <nav className={styles.actions} aria-label="صفحات النتائج">
      {meta.current_page > 1 && (
        <Link
          prefetch={false}
          className="ui-focus"
          href={donorHref(query, 1, base)}
        >
          الصفحة الأولى
        </Link>
      )}
      {meta.current_page > 1 && (
        <Link
          prefetch={false}
          className="ui-button ui-button--secondary ui-focus"
          href={donorHref(query, meta.current_page - 1, base)}
        >
          السابق
        </Link>
      )}
      <span>
        الصفحة {meta.current_page.toLocaleString(withDisplayDigits("ar-EG"))} من{" "}
        {meta.last_page.toLocaleString(withDisplayDigits("ar-EG"))}
      </span>
      {meta.current_page < meta.last_page && (
        <Link
          prefetch={false}
          className="ui-button ui-button--secondary ui-focus"
          href={donorHref(query, meta.current_page + 1, base)}
        >
          التالي
        </Link>
      )}
    </nav>
  );
}
export function DonorFilters({ query }: { query: DonorQuery }) {
  return (
    <FilterPanel
      title="تصفية المتبرعين"
      description="ابحث بالاسم أو اختر حالة الخصوصية."
    >
      <form
        action="/dashboard/donations/donors"
        method="get"
        className={styles.filters}
        aria-label="تصفية المتبرعين"
      >
        <div>
          <Label htmlFor="donor-search">اسم المتبرع</Label>
          <Input
            id="donor-search"
            name="search"
            defaultValue={query.search}
            maxLength={100}
            autoComplete="off"
          />
        </div>
        <div>
          <Label htmlFor="donor-privacy">حالة الخصوصية</Label>
          <select
            id="donor-privacy"
            className="ui-input ui-focus"
            name="privacy_state"
            defaultValue={query.privacy_state ?? ""}
          >
            <option value="">كل الحالات</option>
            {Object.entries(privacyStates).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="donor-size">عدد النتائج</Label>
          <select
            id="donor-size"
            name="per_page"
            className="ui-input ui-focus"
            defaultValue={query.per_page ?? 15}
          >
            {[...new Set([15, 25, 50, 100, query.per_page ?? 15])]
              .sort((a, b) => a - b)
              .map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
          </select>
        </div>
        <Button type="submit">تطبيق</Button>
        <Link
          prefetch={false}
          href="/dashboard/donations/donors"
          className="ui-button ui-button--secondary ui-focus"
        >
          مسح التصفية
        </Link>
      </form>
    </FilterPanel>
  );
}
export function DonorDirectory({
  page,
  query,
}: {
  page: DonorPage;
  query: DonorQuery;
}) {
  return (
    <section dir="rtl" className={styles.stack}>
      <DonorFilters query={query} />
      <p>عدد النتائج المطابقة: {page.meta.total.toLocaleString(withDisplayDigits("ar-EG"))}</p>
      {page.data.length === 0 ? (
        <EmptyState
          title="لا يوجد متبرعون مطابقون"
          description="راجع التصفية أو انتقل إلى الصفحة الأولى."
        />
      ) : (
        <Card>
          <div className="ui-responsive-table-wrap">
            <table className={`${styles.table} ui-responsive-table`}>
              <caption>دليل المتبرعين</caption>
              <thead>
                <tr>
                  {["المتبرع", "الخصوصية", "معلومات الاتصال"].map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.data.map((donor) => (
                  <tr key={donor.id}>
                    <td data-label="المتبرع">
                      <Link
                        prefetch={false}
                        href={`/dashboard/donations/donors/${donor.id}`}
                      >
                        {donor.name || "اسم غير متاح"}
                      </Link>
                      <p>
                        رقم السجل: <bdi>{donor.id}</bdi>
                      </p>
                    </td>
                    <td data-label="الخصوصية">
                      <Badge>{privacyStates[donor.privacy_state]}</Badge>
                    </td>
                    <td data-label="معلومات الاتصال">
                      {donor.email || donor.phone
                        ? "متاحة في تفاصيل السجل"
                        : "غير متاحة"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <DonorPagination meta={page.meta} query={query} />
    </section>
  );
}
const preference = (value: boolean | null | undefined) =>
  value === true ? "موافق" : value === false ? "غير موافق" : "غير متاح";
export function DonorDetails({
  donor,
  canViewContributions,
}: {
  donor: Donor;
  canViewContributions: boolean;
}) {
  const rows: Array<[string, ReactNode]> = [
    ["رقم السجل", String(donor.id)],
    ["اسم المتبرع", donor.name ?? "غير متاح"],
    ["البريد الإلكتروني", donor.email ?? "غير متاح"],
    ["الهاتف", donor.phone ?? "غير متاح"],
    ["اللغة المفضلة", donor.locale ?? "غير متاح"],
    ["الخصوصية", privacyStates[donor.privacy_state]],
    [
      "تاريخ التحقق من البريد الإلكتروني",
      formatAcceptanceDate(donor.email_verified_at),
    ],
    ["تاريخ التحقق من الهاتف", formatAcceptanceDate(donor.phone_verified_at)],
  ];
  const prefs = donor.preferences;
  return (
    <section dir="rtl" className={styles.stack}>
      <Card>
        <dl className={styles.facts}>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <bdi>{value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
        <p>
          تواريخ التحقق تخص بيانات الاتصال المسجلة؛ لا تمثل إثباتاً للهوية.
          ارتباط السجل بحساب مستخدم غير متاح في هذا العقد.
        </p>
      </Card>
      <Card>
        <h2>تفضيلات الموافقة</h2>
        <dl className={styles.facts}>
          {[
            ["رسائل البريد الإلكتروني", preference(prefs?.email_consent)],
            ["الرسائل النصية", preference(prefs?.sms_consent)],
            ["تحديثات المشاريع", preference(prefs?.project_updates_consent)],
            ["الإيصالات", preference(prefs?.receipt_consent)],
            [
              "تاريخ الموافقة",
              formatAcceptanceDate(prefs?.consented_at ?? null),
            ],
            [
              "تاريخ سحب الموافقة",
              formatAcceptanceDate(prefs?.revoked_at ?? null),
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
      {canViewContributions && (
        <Link
          prefetch={false}
          className="ui-button ui-button--secondary ui-focus"
          href={`/dashboard/donations/donors/${donor.id}/contributions`}
        >
          سجل مساهمات المتبرع
        </Link>
      )}
      <Link prefetch={false} href="/dashboard/donations/donors">
        العودة إلى المتبرعين
      </Link>
    </section>
  );
}
const donationLabels: Record<string, string> = {
  initiated: "طلب مبدئي",
  confirmed: "مؤكد",
  cancelled: "ملغى",
};
const reservationLabels: Record<string, string> = {
  none: "بدون حجز",
  active: "نشط",
  converted: "محول",
  released: "محرر",
  expired: "منتهي",
  release_pending_reconciliation: "بانتظار مراجعة التحرير",
  exceptional_review: "مراجعة استثنائية",
};
export function DonorContributions({
  donor,
  history,
  query,
}: {
  donor: Pick<Donor, "id" | "name">;
  history: ContributionPage;
  query: DonorQuery;
}) {
  return (
    <section dir="rtl" className={styles.stack}>
      <p>
        المتبرع: {donor.name ?? "اسم غير متاح"} — رقم السجل:{" "}
        <bdi>{donor.id}</bdi>
      </p>
      <p>
        حالة التبرع وحالة الحجز سجلان منفصلان. لا تعرض هذه الصفحة حالة الدفع أو
        صافي الإيرادات.
      </p>
      {history.data.length === 0 ? (
        <EmptyState
          title="لا توجد مساهمات في هذه الصفحة"
          description="قد يكون السجل فارغاً أو رقم الصفحة خارج النتائج المتاحة."
        />
      ) : (
        <Card>
          <div className="ui-responsive-table-wrap">
            <table className={`${styles.table} ui-responsive-table`}>
              <caption>مساهمات المتبرع</caption>
              <thead>
                <tr>
                  {[
                    "المرجع والتاريخ",
                    "المبلغ والعملة",
                    "حالة التبرع والحجز",
                    "المشروع",
                    "الظهور العام",
                  ].map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.data.map((item, index) => (
                  <tr key={`${item.reference}-${index}`}>
                    <td data-label="المرجع والتاريخ">
                      {item.id ? (
                        <Link
                          prefetch={false}
                          className="ui-focus"
                          href={`/dashboard/donations/donors/${donor.id}/contributions/${item.id}`}
                        >
                          <bdi>{item.reference}</bdi>
                        </Link>
                      ) : (
                        <bdi>{item.reference}</bdi>
                      )}
                      <p>{formatAcceptanceDate(item.created_at)}</p>
                    </td>
                    <td data-label="المبلغ والعملة">
                      <bdi className={styles.money}>
                        {donationMoney(item.amount_minor, item.currency)}
                      </bdi>
                    </td>
                    <td data-label="حالة التبرع والحجز">
                      <p>
                        التبرع:{" "}
                        {donationLabels[item.status] ?? "حالة غير معروفة"}
                      </p>
                      <p>
                        الحجز:{" "}
                        {reservationLabels[item.reservation_state] ??
                          "حالة غير معروفة"}
                      </p>
                    </td>
                    <td data-label="المشروع">
                      {item.is_general
                        ? "تبرع عام"
                        : (item.project?.title ?? "بيانات المشروع غير متاحة")}
                      {item.project && (
                        <p>
                          <bdi>{item.project.reference}</bdi>
                        </p>
                      )}
                    </td>
                    <td data-label="الظهور العام">
                      {item.is_public_anonymous
                        ? "مجهول للعامة"
                        : "غير مجهول للعامة"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <DonorPagination
        meta={history.meta}
        query={query}
        base={`/dashboard/donations/donors/${donor.id}/contributions`}
      />
      <Link prefetch={false} href={`/dashboard/donations/donors/${donor.id}`}>
        العودة إلى بيانات المتبرع
      </Link>
    </section>
  );
}
