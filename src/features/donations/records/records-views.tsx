import { withDisplayDigits } from "@/shared/lib/arabic-format";
import { donationMoney } from "@/shared/components/currency/donation-money-value";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  FilterPanel,
  Input,
  Label,
} from "@/shared/components/ui";
import {
  donationStates,
  reservationStates,
  safeDonorLocator,
  recordsHref,
  type DonationRecord,
  type RecordsPage,
  type RecordQuery,
} from "./records.contracts";
import {
  formatAcceptanceDate,
} from "../presentation/donations.format";
import styles from "./records.module.css";

export function RecordsUnavailable({
  rejected = false,
}: {
  rejected?: boolean;
}) {
  return (
    <ErrorState
      title={rejected ? "تعذر تطبيق التصفية" : "تعذر تحميل سجلات التبرعات"}
      description={
        rejected
          ? "رفض الخادم التصفية. راجع القيم وحاول مرة أخرى."
          : "السجلات غير متاحة حالياً. حاول مرة أخرى لاحقاً."
      }
    />
  );
}
export function RecordMeaning() {
  return (
    <p>
      حالة التبرع وحالة الحجز منفصلتان. تأكيد التبرع المسجل لا يثبت تسوية مزود
      الدفع. الأوقات المعروضة بتوقيت القاهرة؛ تصفية التواريخ بتوقيت UTC.
    </p>
  );
}
const state = (labels: Record<string, string>, value: string) =>
  labels[value] ?? `حالة غير معروفة (${value})`;
export function RecordFilters({
  values,
  invalid,
}: {
  values: Record<string, string>;
  invalid: boolean;
}) {
  return (
    <FilterPanel
      title="تصفية السجلات"
      description="المرجع مطابق تماماً. تاريخا البداية والنهاية يومان بتوقيت UTC، معاً، بفارق لا يتجاوز 366 يوماً."
    >
      {invalid && (
        <div role="alert">
          <p>
            قيم التصفية غير صالحة. استخدم الحالات المتاحة، عملة من ثلاثة أحرف
            كبيرة، معرفات صحيحة، وتاريخي UTC مرتبين. لا تُقبل المعاملات المكررة
            أو غير المدعومة.
          </p>
        </div>
      )}
      <form
        action="/dashboard/donations/records"
        method="get"
        className={styles.filters}
        aria-label="تصفية السجلات"
      >
        {(
          [
            ["status", "حالة التبرع", donationStates],
            ["reservation_state", "حالة الحجز", reservationStates],
          ] as const
        ).map(([name, label, options]) => (
          <div key={name}>
            <Label htmlFor={`record-${name}`}>{label}</Label>
            <select
              id={`record-${name}`}
              className="ui-input ui-focus"
              name={name}
              defaultValue={values[name] ?? ""}
            >
              <option value="">كل الحالات</option>
              {Object.entries(options).map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </div>
        ))}
        {(
          [
            ["currency", "العملة", 3],
            ["project_id", "معرف المشروع", 19],
            ["donor_id", "معرف المتبرع", 19],
            ["reference", "مرجع التبرع المطابق", 64],
            ["date_from", "من تاريخ (UTC)", 10],
            ["date_to", "إلى تاريخ (UTC)", 10],
          ] as const
        ).map(([name, label, max]) => (
          <div key={name}>
            <Label htmlFor={`record-${name}`}>{label}</Label>
            <Input
              id={`record-${name}`}
              name={name}
              defaultValue={values[name] ?? ""}
              maxLength={max}
              autoComplete="off"
              type={name.startsWith("date_") ? "date" : "text"}
            />
          </div>
        ))}
        <div>
          <Label htmlFor="record-per_page">عدد النتائج</Label>
          <Input
            id="record-per_page"
            name="per_page"
            type="number"
            min={1}
            max={100}
            defaultValue={values.per_page ?? "15"}
          />
        </div>
        <div className={styles.actions}>
          <Button type="submit">تطبيق</Button>
          <Link
            prefetch={false}
            href="/dashboard/donations/records"
            className="ui-focus"
          >
            مسح التصفية
          </Link>
        </div>
      </form>
    </FilterPanel>
  );
}
export function RecordProject({ record }: { record: DonationRecord }) {
  return (
    <>
      {record.is_general
        ? "تبرع عام"
        : (record.project?.title ?? "بيانات المشروع غير متاحة")}
      {record.project && (
        <p>
          <bdi>{record.project.reference}</bdi>
        </p>
      )}
    </>
  );
}
export function RecordsList({
  page,
  query,
}: {
  page: RecordsPage;
  query: RecordQuery;
}) {
  const meta = page.meta;
  return (
    <section dir="rtl" className={styles.stack}>
      <RecordMeaning />
      <p>عدد السجلات المطابقة: {meta.total.toLocaleString(withDisplayDigits("ar-EG"))}</p>
      {page.data.length === 0 ? (
        <EmptyState
          title="لا توجد سجلات في هذه الصفحة"
          description="راجع التصفية أو انتقل إلى الصفحة الأولى."
        />
      ) : (
        <Card>
          <div className="ui-responsive-table-wrap">
            <table className={`${styles.table} ui-responsive-table`}>
              <caption>سجلات التبرعات</caption>
              <thead>
                <tr>
                  {[
                    "المرجع والتاريخ",
                    "المبلغ والعملة",
                    "حالة التبرع والحجز",
                    "المشروع",
                  ].map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.data.map((record) => (
                  <tr key={record.id}>
                    <td data-label="المرجع والتاريخ">
                      <Link
                        prefetch={false}
                        className="ui-focus"
                        href={`/dashboard/donations/records/${record.id}`}
                      >
                        <bdi>{record.reference}</bdi>
                      </Link>
                      <p>{formatAcceptanceDate(record.created_at)}</p>
                    </td>
                    <td data-label="المبلغ والعملة">
                      <bdi className={styles.money}>
                        {donationMoney(
                          record.amount_minor,
                          record.currency,
                        )}
                      </bdi>
                    </td>
                    <td data-label="حالة التبرع والحجز">
                      <p>التبرع: {state(donationStates, record.status)}</p>
                      <p>
                        الحجز:{" "}
                        {state(reservationStates, record.reservation_state)}
                      </p>
                    </td>
                    <td data-label="المشروع">
                      <RecordProject record={record} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <nav aria-label="صفحات السجلات" className={styles.actions}>
        {meta.current_page > 1 && (
          <>
            <Link
              prefetch={false}
              className="ui-focus"
              href={recordsHref(query, 1)}
            >
              الصفحة الأولى
            </Link>
            <Link
              prefetch={false}
              className="ui-focus"
              href={recordsHref(query, meta.current_page - 1)}
            >
              السابق
            </Link>
          </>
        )}
        <span>
          الصفحة {meta.current_page.toLocaleString(withDisplayDigits("ar-EG"))} من{" "}
          {meta.last_page.toLocaleString(withDisplayDigits("ar-EG"))}
        </span>
        {meta.current_page < meta.last_page && meta.current_page < 10000 && (
          <Link
            prefetch={false}
            className="ui-focus"
            href={recordsHref(query, meta.current_page + 1)}
          >
            التالي
          </Link>
        )}
      </nav>
    </section>
  );
}
export function RecordDetails({
  record,
  canViewDonor,
  scopedDonor,
}: {
  record: DonationRecord;
  canViewDonor: boolean;
  scopedDonor?: { id: string; name: string | null };
}) {
  const rows: Array<[string, ReactNode]> = [
    ["معرف السجل", record.id],
    ["مرجع التبرع", record.reference],
    ["تاريخ الإنشاء (القاهرة)", formatAcceptanceDate(record.created_at)],
    [
      "المبلغ والعملة",
      donationMoney(record.amount_minor, record.currency),
    ],
    ["حالة التبرع", state(donationStates, record.status)],
    ["حالة الحجز", state(reservationStates, record.reservation_state)],
  ];
  if (record.financial) {
    const f = record.financial;
    rows.push(
      ['نوع المتبرع', f.donor_kind === 'guest' ? 'ضيف' : 'حساب مسجل'],
      ['حالة الدفع', f.payment_status ?? 'لم يبدأ'],
      ['قيد التحصيل المؤكد', f.collection_recorded ? 'مسجل' : 'غير مسجل'],
      ['المسترد المؤكد', donationMoney(f.refunded_amount_minor, record.currency)],
      ['الإيصالات', f.receipts.map(r => `${r.number}: ${r.generation_status}`).join('، ') || 'لم يصدر'],
      ['البريد (مقبول لدى الناقل / منتظر / فشل)', `${f.delivered_mail} / ${f.pending_mail} / ${f.failed_mail}`],
      ['حالات مطابقة غير محسومة', String(f.open_reconciliation)],
    );
  }
  return (
    <section dir="rtl" className={styles.stack}>
      <RecordMeaning />
      <Card>
        <h2>بيانات السجل</h2>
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
      </Card>
      <Card>
        <h2>المشروع</h2>
        <RecordProject record={record} />
      </Card>
      <Card>
        <h2>سياق المتبرع</h2>
        <p>
          معرف المتبرع: <bdi>{record.donor_id}</bdi>
        </p>
        {scopedDonor && <p>{scopedDonor.name ?? "اسم غير متاح"}</p>}
        {canViewDonor && safeDonorLocator(record.donor_id) && (
          <Link
            prefetch={false}
            className="ui-focus"
            href={`/dashboard/donations/donors/${record.donor_id}`}
          >
            عرض بيانات المتبرع
          </Link>
        )}
      </Card>
      <Card>
        <h2>تفضيل الظهور العام</h2>
        <p>
          {record.is_public_anonymous ? "مجهول للعامة" : "غير مجهول للعامة"}
        </p>
      </Card>
      <Link
        prefetch={false}
        className="ui-focus"
        href={
          scopedDonor
            ? `/dashboard/donations/donors/${scopedDonor.id}/contributions`
            : "/dashboard/donations/records"
        }
      >
        {scopedDonor ? "العودة إلى مساهمات المتبرع" : "العودة إلى السجلات"}
      </Link>
    </section>
  );
}
