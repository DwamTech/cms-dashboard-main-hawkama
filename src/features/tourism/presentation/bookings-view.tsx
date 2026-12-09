"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Select,
  Skeleton,
} from "@/shared/components/ui";

import {
  getBooking,
  listBookings,
  reviewBooking,
  type Booking,
} from "../application/tourism-operations.client";
import { getTourismStatusLabel } from "../domain/tourism.foundation";
import { formatTourismMoney } from "../domain/tourism-money";
import styles from "./tourism-admin.module.css";

const bookingStatusOptions = [
  { value: "", label: "كل الحالات" },
  { value: "pending", label: "بانتظار المراجعة" },
  { value: "confirmed", label: "مؤكد" },
  { value: "rejected", label: "مرفوض" },
];

const dateFormatter = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Cairo",
});

const timeFormatter = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Africa/Cairo",
});

function bookingTypeLabel(value: string) {
  return value === "package"
    ? "باقة سياحية"
    : value === "guide_direct"
      ? "جولة مباشرة"
      : value;
}

function statusClass(value: string) {
  if (value === "confirmed") return styles.bookingStatusConfirmed;
  if (value === "rejected") return styles.bookingStatusRejected;
  return styles.bookingStatusPending;
}

function BookingDate({ value }: { value: string | undefined }) {
  if (!value) return <span className={styles.bookingMuted}>—</span>;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return <span>{value}</span>;
  return (
    <span className={styles.bookingDateTime}>
      <strong>{dateFormatter.format(parsed)}</strong>
      <small>{timeFormatter.format(parsed)}</small>
    </span>
  );
}

function SlotSchedule({ slot }: { slot: Record<string, unknown> }) {
  if (typeof slot.date === "string") {
    const parsed = new Date(`${slot.date}T12:00:00Z`);
    return (
      <span className={styles.bookingDateTime}>
        <strong>{Number.isNaN(parsed.getTime()) ? slot.date : dateFormatter.format(parsed)}</strong>
        {typeof slot.starts_at === "string" && <small>{slot.starts_at.slice(0, 5)}</small>}
      </span>
    );
  }
  return <BookingDate value={typeof slot.starts_at === "string" ? slot.starts_at : undefined} />;
}

export function BookingsView() {
  const [items, setItems] = useState<Booking[]>();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const p = new URLSearchParams({ page: String(page), per_page: "20" });
    if (search) p.set("search", search);
    if (status) p.set("status", status);
    if (from) p.set("date_from", from);
    if (to) p.set("date_to", to);

    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      void listBookings(p)
        .then((response) => {
          if (!active) return;
          setItems(response.data);
          setLastPage(response.meta.last_page);
        })
        .catch((value: unknown) => {
          if (!active) return;
          setError(
            value instanceof Error ? value.message : "تعذر تحميل الحجوزات.",
          );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, status, from, to, page, retry]);

  const hasFilters = Boolean(search || status || from || to);

  function resetFilters() {
    setSearch("");
    setStatus("");
    setFrom("");
    setTo("");
    setPage(1);
  }

  return (
    <section className={`${styles.page} ${styles.bookingsPage}`}>
      <PageHeader
        eyebrow="إدارة السياحة"
        title="الحجوزات"
        description="راجع طلبات حجز الجولات والباقات، وتابع حالتها وبيانات الزوار من مكان واحد."
      />

      <section className={`ui-filter-panel ${styles.bookingFilters}`} aria-label="فلاتر الحجوزات">
        <div className="ui-filter-panel__intro">
          <span className="ui-filter-panel__icon" aria-hidden="true">
            <svg fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
              <path d="M4 7h16M7 12h10m-7 5h4" />
            </svg>
          </span>
          <div>
            <h2>البحث والتصفية</h2>
            <p>استخدم رقم الحجز أو اسم الزائر، ثم ضيّق النتائج بالحالة أو التاريخ.</p>
          </div>
        </div>

        <div className="ui-filter-panel__body">
          <div className={styles.bookingFiltersGrid}>
          <label className={styles.bookingSearchField}>
            <span>البحث</span>
            <Input
              aria-label="البحث في الحجوزات"
              placeholder="رقم الحجز أو اسم الزائر"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </label>

          <label>
            <span>الحالة</span>
            <Select
              aria-label="تصفية الحجوزات حسب الحالة"
              options={bookingStatusOptions}
              value={status}
              onValueChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />
          </label>

          <label>
            <span>من تاريخ إنشاء الحجز</span>
            <Input
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
            />
          </label>

          <label>
            <span>إلى تاريخ إنشاء الحجز</span>
            <Input
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
            />
          </label>
          </div>
          {hasFilters && (
            <Button variant="secondary" onClick={resetFilters}>
              مسح الفلاتر
            </Button>
          )}
        </div>
      </section>

      <section className={styles.bookingResults} aria-live="polite">
        <header className={styles.bookingResultsHeader}>
          <div>
            <h2>قائمة الحجوزات</h2>
            <p>
              {loading
                ? "جارٍ تحديث النتائج…"
                : `${items?.length ?? 0} حجز في الصفحة الحالية`}
            </p>
          </div>
          <span className={styles.bookingPageBadge}>
            الصفحة {page} من {lastPage}
          </span>
        </header>

        {loading && !items ? (
          <div className={styles.bookingState}>
            <Skeleton style={{ minBlockSize: "13rem" }} />
          </div>
        ) : error ? (
          <div className={styles.bookingState}>
            <ErrorState
              title="تعذر تحميل الحجوزات"
              description={error}
              onRetry={() => setRetry((value) => value + 1)}
            />
          </div>
        ) : !items?.length ? (
          <div className={styles.bookingState}>
            <EmptyState
              title="لا توجد حجوزات"
              description={
                hasFilters
                  ? "لا توجد نتائج مطابقة للفلاتر الحالية."
                  : "ستظهر طلبات الحجز هنا فور إرسالها من الموقع."
              }
            />
          </div>
        ) : (
          <>
            <div
              className={`${styles.bookingTableWrap} ui-responsive-table-wrap`}
              tabIndex={0}
            >
              <table className={`${styles.table} ui-responsive-table`}>
                <thead>
                  <tr>
                    <th>رقم الحجز</th>
                    <th>الزائر</th>
                    <th>النوع</th>
                    <th>المشاركون</th>
                    <th>الإجمالي</th>
                    <th>تاريخ الحجز</th>
                    <th>الحالة</th>
                    <th>الإجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((booking) => (
                    <tr key={booking.id}>
                      <td data-label="رقم الحجز">
                        <Link
                          className={styles.bookingNumber}
                          href={`/dashboard/tourism/bookings/${booking.id}`}
                        >
                          {booking.booking_number}
                        </Link>
                      </td>
                      <td data-label="الزائر">
                        <span className={styles.bookingVisitor}>
                          <strong>{booking.visitor.name}</strong>
                          <small>{booking.visitor.phone}</small>
                        </span>
                      </td>
                      <td data-label="النوع">
                        <span className={styles.bookingTypeBadge}>
                          {bookingTypeLabel(booking.booking_type)}
                        </span>
                      </td>
                      <td data-label="المشاركون">
                        {booking.participants.participants_count}
                      </td>
                      <td data-label="الإجمالي">
                        {booking.total_amount === undefined
                          ? "—"
                          : formatTourismMoney(booking.total_amount)}
                      </td>
                      <td data-label="تاريخ الحجز">
                        <BookingDate value={booking.booked_at} />
                      </td>
                      <td data-label="الحالة">
                        <span
                          className={`${styles.bookingStatus} ${statusClass(booking.status)}`}
                        >
                          {getTourismStatusLabel(booking.status)}
                        </span>
                      </td>
                      <td data-label="الإجراء">
                        <Link
                          className={styles.bookingAction}
                          href={`/dashboard/tourism/bookings/${booking.id}`}
                        >
                          عرض التفاصيل
                          <span aria-hidden="true">←</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <nav className={styles.bookingPagination} aria-label="صفحات الحجوزات">
              <Button
                variant="secondary"
                disabled={page === 1 || loading}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                السابق
              </Button>
              <span>
                صفحة <strong>{page}</strong> من <strong>{lastPage}</strong>
              </span>
              <Button
                variant="secondary"
                disabled={page >= lastPage || loading}
                onClick={() => setPage((value) => value + 1)}
              >
                التالي
              </Button>
            </nav>
          </>
        )}
      </section>
    </section>
  );
}

function detailText(value: unknown) {
  return typeof value === "string" && value.trim()
    ? value
    : typeof value === "number"
      ? String(value)
      : "—";
}

function detailAmount(value: unknown) {
  const amount = Number(value);
  return value === null || value === undefined || value === "" || !Number.isFinite(amount)
    ? "—"
    : formatTourismMoney(amount);
}

function relation(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function DetailField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.bookingDetailField}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function BookingView({ id, canManage }: { id: string; canManage: boolean }) {
  const [x, setX] = useState<(Booking & Record<string, unknown>)>();
  const [e, setE] = useState("");
  const [reason, setReason] = useState("");
  const [reject, setReject] = useState(false);
  const [b, setB] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    void getBooking(id)
      .then((booking) => {
        if (!active) return;
        setX(booking);
        setE("");
      })
      .catch((value: unknown) => {
        if (active) setE(value instanceof Error ? value.message : "تعذر تحميل الحجز.");
      });
    return () => { active = false; };
  }, [id, retry]);

  async function act(action: "approve" | "reject") {
    if (b) return;
    if (action === "reject" && !reason.trim()) {
      setE("سبب رفض الحجز مطلوب.");
      return;
    }
    setB(true);
    setE("");
    try {
      await reviewBooking(id, action, action === "reject" ? reason.trim() : undefined);
      const updated = await getBooking(id);
      setX(updated);
      setReject(false);
      setReason("");
    } catch (value) {
      setE(value instanceof Error ? value.message : "تعذر الإجراء");
    } finally {
      setB(false);
    }
  }

  if (!x) {
    return (
      <section className={`${styles.page} ${styles.bookingsPage}`}>
        <PageHeader eyebrow="إدارة السياحة" title="تفاصيل الحجز" description="بيانات طلب الحجز وحالته." />
        <Link className={styles.bookingBackLink} href="/dashboard/tourism/bookings">← العودة إلى الحجوزات</Link>
        {e ? <ErrorState title="تعذر التحميل" description={e} onRetry={() => setRetry((value) => value + 1)} /> : <Skeleton style={{ minBlockSize: "14rem" }} />}
      </section>
    );
  }

  const visitor = relation(x.visitor);
  const tourismPackage = relation(x.package);
  const tour = relation(x.guide_tour);
  const guide = relation(x.guide);
  const slot = relation(x.package_slot ?? x.guide_slot);
  const participants = x.participants_count ?? (x.adults_count as number ?? 0) + (x.children_count as number ?? 0);

  return (
    <section className={`${styles.page} ${styles.bookingsPage} ${styles.bookingDetailPage}`}>
      <PageHeader
        eyebrow="إدارة السياحة / الحجوزات"
        title={`تفاصيل الحجز ${x.booking_number}`}
        description="بيانات الزائر والرحلة والتكلفة وحالة مراجعة الطلب."
      />
      <Link className={styles.bookingBackLink} href="/dashboard/tourism/bookings">← العودة إلى الحجوزات</Link>
      {e && <p className={styles.error} role="alert">{e}</p>}

      <section className={styles.bookingDetailHero} aria-label="ملخص الحجز">
        <div className={styles.bookingDetailHeroCopy}>
          <span className={styles.bookingDetailEyebrow}>طلب حجز سياحي</span>
          <h2>{x.booking_number}</h2>
          <p>قدّمه {detailText(visitor.name)} · {bookingTypeLabel(x.booking_type)}</p>
          <span className={`${styles.bookingStatus} ${statusClass(x.status)}`}>{getTourismStatusLabel(x.status)}</span>
          {x.status === "rejected" && <p className={styles.bookingRejectionReason}><strong>سبب الرفض: </strong>{detailText(x.rejection_reason)}</p>}
        </div>
        <div className={styles.bookingDetailHeroStats}>
          <div><small>عدد المشاركين</small><strong>{detailText(participants)}</strong></div>
          <div><small>إجمالي الحجز</small><strong>{detailAmount(x.total_amount)}</strong></div>
        </div>
      </section>

      <div className={styles.bookingDetailGrid}>
        <section className={styles.bookingDetailCard} aria-labelledby="booking-visitor-title">
          <header><span className={styles.bookingDetailCardIcon} aria-hidden="true">01</span><div><h3 id="booking-visitor-title">بيانات الزائر</h3><p>وسائل التواصل وبيانات صاحب الحجز</p></div></header>
          <dl className={styles.bookingDetailFields}>
            <DetailField label="الاسم">{detailText(visitor.name)}</DetailField>
            <DetailField label="رقم الهاتف"><span dir="ltr">{detailText(visitor.phone)}</span></DetailField>
            <DetailField label="هاتف بديل"><span dir="ltr">{detailText(visitor.alternative_phone)}</span></DetailField>
            <DetailField label="البريد الإلكتروني"><span dir="ltr">{detailText(visitor.email)}</span></DetailField>
            <DetailField label="العمر">{detailText(visitor.age)}</DetailField>
            <DetailField label="النوع">{visitor.gender === "male" ? "ذكر" : visitor.gender === "female" ? "أنثى" : detailText(visitor.gender)}</DetailField>
          </dl>
        </section>

        <section className={styles.bookingDetailCard} aria-labelledby="booking-trip-title">
          <header><span className={styles.bookingDetailCardIcon} aria-hidden="true">02</span><div><h3 id="booking-trip-title">تفاصيل الرحلة</h3><p>الوجهة والمرشد والموعد المحجوز</p></div></header>
          <dl className={styles.bookingDetailFields}>
            <DetailField label="نوع الحجز">{bookingTypeLabel(x.booking_type)}</DetailField>
            <DetailField label="اسم الرحلة">{detailText(tourismPackage.name ?? tour.title)}</DetailField>
            <DetailField label="المرشد">{detailText(guide.name)}</DetailField>
            <DetailField label="الموعد"><SlotSchedule slot={slot} /></DetailField>
            <DetailField label="البالغون">{detailText(x.adults_count)}</DetailField>
            <DetailField label="الأطفال">{detailText(x.children_count)}</DetailField>
          </dl>
        </section>

        <section className={styles.bookingDetailCard} aria-labelledby="booking-payment-title">
          <header><span className={styles.bookingDetailCardIcon} aria-hidden="true">03</span><div><h3 id="booking-payment-title">قيمة الحجز</h3><p>الأسعار المسجلة وقت إرسال الطلب</p></div></header>
          <dl className={styles.bookingDetailFields}>
            <DetailField label="سعر البالغ">{detailAmount(x.adult_price_snapshot)}</DetailField>
            <DetailField label="سعر الطفل">{detailAmount(x.child_price_snapshot)}</DetailField>
            <DetailField label="سعر الجولة">{detailAmount(x.tour_price_snapshot)}</DetailField>
            <DetailField label="تاريخ الحجز"><BookingDate value={x.booked_at} /></DetailField>
            <DetailField label="الإجمالي"><strong className={styles.bookingDetailTotal}>{detailAmount(x.total_amount)}</strong></DetailField>
          </dl>
        </section>

        <section className={styles.bookingDetailCard} aria-labelledby="booking-health-title">
          <header><span className={styles.bookingDetailCardIcon} aria-hidden="true">04</span><div><h3 id="booking-health-title">بيانات صحية</h3><p>تظهر هنا فقط لحماية خصوصية الزائر</p></div></header>
          <div className={styles.bookingHealthStatus}>{visitor.has_health_condition ? "توجد حالة صحية" : "لا توجد حالة صحية مُبلّغ عنها"}</div>
          <div className={styles.bookingHealthDetails}><small>التفاصيل</small><p>{detailText(visitor.health_condition_details)}</p></div>
        </section>
      </div>

      {canManage && x.status === "pending" && (
        <section className={styles.bookingReviewPanel} aria-label="مراجعة الحجز">
          <div><h3>مراجعة الطلب</h3><p>راجع بيانات الحجز قبل اعتماد الطلب أو رفضه.</p></div>
          <div className={styles.bookingReviewActions}>
            <Button loading={b} onClick={() => void act("approve")}>اعتماد الحجز</Button>
            <Button variant="danger" disabled={b} onClick={() => setReject(true)}>رفض الحجز</Button>
          </div>
        </section>
      )}

      <Dialog open={reject} onOpenChange={setReject} title="رفض الحجز" footer={<Button loading={b} onClick={() => void act("reject")}>تأكيد الرفض</Button>}>
        <label className={styles.bookingRejectReason}>سبب الرفض<Input value={reason} required maxLength={2000} onChange={(event) => { setReason(event.target.value); setE(""); }} /></label>
        {e === "سبب رفض الحجز مطلوب." && <p className={styles.error} role="alert">{e}</p>}
      </Dialog>
    </section>
  );
}
