"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { PageContainer } from "@/shared/components/layout/page-container";
import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  HeroSection,
  Input,
  Select,
  Skeleton,
} from "@/shared/components/ui";

import {
  approveCommission,
  approveGuideTour,
  getGuideTour,
  getTourismGuide,
  listCommissions,
  listAllGuideTours,
  listTourismGuides,
  rejectCommission,
  rejectGuideTour,
  setGuideTourPrice,
  type TourismCommission,
  type TourismGuide,
  type TourismTour,
  updateCommission,
  updateGuideTour,
} from "../application/tourism-admin.client";
import { getTourismStatusLabel } from "../domain/tourism.foundation";
import { formatTourismMoney } from "../domain/tourism-money";
import { tourNextAction, tourWorkflow } from "../domain/tourism-workflow";
import { getJoinApplication } from "@/features/join-applications/join-applications.client";
import { joinApplicationFields } from "@/features/join-applications/join-application-fields";
import type { JoinApplication } from "@/features/join-applications/join-applications.contracts";
import { TourismStat, TourismStatusBadge, TourismWorkflow } from "./tourism-operations-ui";
import { formatGuideAvailabilityTime, formatGuideDetailDate, formatGuideWeekday, isPreviewableGuideAttachment } from "./guide-detail-presentation";
import styles from "./tourism-admin.module.css";

function Status({ value }: { value: string }) {
  return <TourismStatusBadge value={value} />;
}

function profileValue(value: unknown, options?: readonly { value: string; label: string }[], type?: string): string {
  if (value === null || value === undefined || value === "") return "—";
  if (type === "date") return formatGuideDetailDate(value);
  if (typeof value === "boolean") return value ? "نعم" : "لا";
  if (typeof value === "string" || typeof value === "number") return options?.find((option) => option.value === String(value))?.label ?? String(value);
  return "—";
}

function ProtectedGuideAttachment({ attachment }: { attachment: NonNullable<JoinApplication["attachments"]>[number] }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string>();
  const [previewType, setPreviewType] = useState("");
  const controller = useRef<AbortController | undefined>(undefined);
  const objectUrl = useRef<string | undefined>(undefined);

  const release = useCallback(() => {
    controller.current?.abort();
    controller.current = undefined;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = undefined;
    setPreviewUrl(undefined);
  }, []);

  useEffect(() => release, [release]);

  const close = useCallback(() => {
    release();
    setOpen(false);
    setLoading(false);
    setError("");
  }, [release]);

  async function preview() {
    if (!attachment.url || loading) return;
    release();
    setOpen(true);
    setLoading(true);
    setError("");
    const nextController = new AbortController();
    controller.current = nextController;
    try {
      const response = await fetch(attachment.url, {
        credentials: "same-origin",
        signal: nextController.signal,
      });
      const type = response.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
      if (!response.ok || !isPreviewableGuideAttachment(type)) throw new Error("unavailable");
      const nextUrl = URL.createObjectURL(await response.blob());
      if (nextController.signal.aborted) {
        URL.revokeObjectURL(nextUrl);
        return;
      }
      objectUrl.current = nextUrl;
      setPreviewType(type ?? "");
      setPreviewUrl(nextUrl);
    } catch {
      if (!nextController.signal.aborted) setError("تعذر فتح المرفق.");
    } finally {
      if (!nextController.signal.aborted) setLoading(false);
    }
  }

  const previewable = isPreviewableGuideAttachment(attachment.mime_type);
  return <article>
    <strong>{attachment.original_name || attachment.type}</strong>
    <small>{attachment.mime_type || "ملف محمي"}</small>
    <div className={styles.docActions}>
      {previewable && <Button variant="secondary" onClick={() => void preview()}>معاينة</Button>}
      <a className="ui-button ui-button--secondary ui-focus" href={attachment.url} download>تحميل</a>
    </div>
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()} title={attachment.original_name || "معاينة المرفق"} size="wide" footer={<a className="ui-button ui-button--secondary ui-focus" href={attachment.url} download>تحميل</a>}>
      <div className={styles.attachmentPreview}>
        {loading ? <span>جاري فتح المرفق...</span> : error ? <p className={styles.attachmentPreviewError} role="alert">{error}</p> : previewUrl && previewType === "application/pdf" ? <iframe src={previewUrl} title={attachment.original_name || "معاينة PDF"} /> : previewUrl ? <img src={previewUrl} alt={`معاينة ${attachment.original_name || attachment.type}`} /> : null}
      </div>
    </Dialog>
  </article>;
}

function preserveCommissionContext(previous: TourismCommission, updated: TourismCommission): TourismCommission {
  const guide = updated.guide ?? previous.guide;
  const tour = updated.tour ?? previous.tour;
  return { ...previous, ...updated, ...(guide ? { guide } : {}), ...(tour ? { tour } : {}) };
}

function Frame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="السياحة"
          title={title}
          description={description}
          actions={
            <div className={styles.actions}>
              <Link className="ui-button ui-button--secondary ui-focus" href="/dashboard/tourism/guides">المرشدون</Link>
              <Link className="ui-button ui-button--secondary ui-focus" href="/dashboard/tourism/tours">الجولات</Link>
              <Link className="ui-button ui-button--secondary ui-focus" href="/dashboard/tourism/commissions">العمولات</Link>
            </div>
          }
        />
      }
    >
      <main className={styles.page}>{children}</main>
    </PageContainer>
  );
}

function Loading() {
  return <Skeleton style={{ minBlockSize: "12rem" }} />;
}

export function TourismGuidesView() {
  const [result, setResult] = useState<{ key: string; guides: TourismGuide[] }>();
  const [failure, setFailure] = useState<{ key: string; message: string }>();
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [retry, setRetry] = useState(0);
  const requestKey = `${appliedSearch}\u0000${retry}`;

  useEffect(() => {
    const controller = new AbortController();
    void listTourismGuides(controller.signal, appliedSearch)
      .then((guides) => setResult({ key: requestKey, guides }))
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setFailure({ key: requestKey, message: reason instanceof Error ? reason.message : "تعذر تحميل المرشدين." });
      });
    return () => controller.abort();
  }, [appliedSearch, requestKey, retry]);

  const guides = result?.key === requestKey ? result.guides : undefined;
  const error = failure?.key === requestKey ? failure.message : "";

  return (
    <Frame title="مرشدو السياحة" description="ملفات المرشدين وحالتهم التشغيلية في مكان واحد.">
      <form className={styles.toolbar} onSubmit={(event) => { event.preventDefault(); setAppliedSearch(search.trim()); }}>
        <label>البحث باسم المرشد<Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="اكتب اسم المرشد" /></label>
        <Button type="submit">بحث</Button>
        {search && <Button type="button" variant="secondary" onClick={() => { setSearch(""); setAppliedSearch(""); }}>مسح البحث</Button>}
      </form>
      {!guides && !error ? <Loading /> : error ? (
        <ErrorState title="تعذر تحميل المرشدين" description={error} onRetry={() => setRetry((value) => value + 1)} />
      ) : !guides?.length ? (
        <EmptyState title={appliedSearch ? "لا توجد نتائج مطابقة" : "لا يوجد مرشدون معتمدون بعد"} description={appliedSearch ? "جرّب اسمًا آخر أو امسح البحث لعرض جميع المرشدين." : "ستظهر ملفات المرشدين هنا بعد اعتماد طلبات الانضمام وربط حساباتهم."} />
      ) : (
        <section className={styles.grid}>
          {guides.map((guide) => (
            <article className={styles.card} key={guide.id}>
              <strong>{guide.name}</strong>
              <span>{guide.title || "مرشد سياحي"}</span>
              <Status value={guide.is_active === false ? "inactive" : String(guide.tourism_status ?? "pending")} />
              <div className={styles.statGrid}><TourismStat label="الجولات" value={guide.tours_count ?? guide.tours?.length ?? 0} /><TourismStat label="إسنادات الباقات" value={guide.package_assignments_count ?? 0} /><TourismStat label="المواعيد القادمة" value={guide.upcoming_slots_count ?? 0} /><TourismStat label="الحجوزات المؤكدة" value={guide.confirmed_bookings_count ?? 0} /></div>
              <Link className="ui-button ui-button--secondary ui-focus" href={`/dashboard/tourism/guides/${guide.id}`}>فتح ملف المرشد</Link>
            </article>
          ))}
        </section>
      )}
    </Frame>
  );
}

export function TourismGuideDetailView({ guideId }: { guideId: string }) {
  const [guide, setGuide] = useState<TourismGuide>();
  const [application, setApplication] = useState<JoinApplication>();
  const [applicationError, setApplicationError] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void getTourismGuide(guideId, controller.signal)
      .then(setGuide)
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "تعذر تحميل المرشد."),
      );
    return () => controller.abort();
  }, [guideId, retry]);

  useEffect(() => {
    const id = guide?.guide_application_id;
    if (!id) return;
    void getJoinApplication("guides", String(id)).then(setApplication).catch(() => setApplicationError("تعذر تحميل طلب الانضمام. راجعه من صفحة الطلبات المحمية."));
  }, [guide?.guide_application_id]);

  return (
    <Frame title="ملف المرشد التشغيلي" description="البيانات المهنية وطلب الانضمام والنشاط الحالي للمرشد.">
      {!guide && !error ? <Loading /> : error ? (
        <ErrorState title="تعذر تحميل المرشد" description={error} onRetry={() => { setError(""); setRetry((value) => value + 1); }} />
      ) : guide && (
        <>
          <section className={`${styles.card} ${styles.profileHero}`}>
            {application?.attachments.find((attachment) => attachment.type === "personal_photo" && attachment.url)?.url ? <Image className={styles.profileAvatarImage} src={application.attachments.find((attachment) => attachment.type === "personal_photo" && attachment.url)!.url!} width={72} height={72} unoptimized alt={`الصورة الشخصية للمرشد ${guide.name}`} /> : <span className={styles.profileAvatar} aria-hidden="true">{guide.name.slice(0, 1)}</span>}
            <div className={styles.profileHeroText}><h2>{guide.name}</h2><p>{guide.title || "مرشد سياحي"}</p><div className={styles.actions}><Status value={String(guide.tourism_status ?? "pending")} /><Status value={guide.is_active === false ? "inactive" : "active"} /></div><small>رقم الطلب: {String((guide.application as { request_number?: string } | undefined)?.request_number ?? "—")}</small></div>
          </section>
          <div className={styles.statGrid}><TourismStat label="الجولات" value={guide.tours?.length ?? 0} /><TourismStat label="الجولات النشطة" value={guide.tours?.filter((tour) => tour.status === "active").length ?? 0} /><TourismStat label="المواعيد القادمة" value={guide.upcoming_slots_count ?? 0} /><TourismStat label="الحجوزات المؤكدة" value={guide.confirmed_bookings_count ?? 0} /><TourismStat label="إسنادات الباقات" value={guide.package_assignments?.length ?? 0} /><TourismStat label="فترات التوافر" value={guide.weekly_availability?.length ?? 0} /></div>
          <div className={styles.detailColumns}>
          <section className={styles.card}>
            <h2>الهوية والتواصل</h2>
            <div className={styles.metadata}>
              <div><small>البريد</small>{String(guide.email ?? "—")}</div>
              <div><small>الهاتف</small>{String(guide.phone ?? "—")}</div>
              <div><small>الترخيص</small>{String(guide.license_number ?? "—")}</div>
              <div><small>سنوات الخبرة</small>{String(guide.experience_years ?? "—")}</div>
              <div><small>الحساب المرتبط</small>{String(guide.user_id ?? "—")}</div>
            </div>
          </section>
          <section className={styles.card}><h2>الملف المهني</h2><p>{String(guide.bio ?? "لا توجد نبذة مهنية مسجلة.")}</p><div className={styles.metadata}><div><small>اللغات</small>{Array.isArray(guide.languages) ? guide.languages.join("، ") || "—" : "—"}</div><div><small>مسارات الجولات</small>{Array.isArray(guide.tour_routes) ? guide.tour_routes.join("، ") || "—" : "—"}</div></div></section>
          {application && <section className={`${styles.card} ${styles.full}`}><h2>بيانات طلب الانضمام</h2><p>المرجع: {application.request_number} · <Status value={application.status} /></p><div className={styles.metadata}>{joinApplicationFields.guides.filter((field) => field.type !== "file" && !field.sensitive && application[field.name] !== undefined).map((field) => <div key={field.name}><small>{field.label}</small>{profileValue(application[field.name], field.options, field.type)}</div>)}</div><div className={styles.metadata}><div><small>تاريخ التقديم</small>{formatGuideDetailDate(application.created_at, true)}</div><div><small>تاريخ المراجعة</small>{formatGuideDetailDate(application.reviewed_at, true)}</div><div><small>راجع الطلب</small>{profileValue(application.reviewer?.name)}</div></div>{application.attachments.length > 0 && <><h3>المستندات المحمية</h3><div className={styles.docList}>{application.attachments.filter((attachment) => attachment.url).map((attachment) => <ProtectedGuideAttachment key={attachment.id} attachment={attachment} />)}</div></>}</section>}
          {applicationError && <p className={styles.notice}>{applicationError}</p>}
          <section className={styles.card}>
            <h2>الجولات</h2>
            {guide.tours?.length ? guide.tours.map((tour) => (
              <p key={tour.id}><Link href={`/dashboard/tourism/tours/${tour.id}`}>{tour.title}</Link> — <Status value={tour.status} /></p>
            )) : <p>لا توجد جولات بعد. يمكن للمرشد إنشاء الجولة من بوابته.</p>}
          </section>
          <section className={styles.card}>
            <h2>التوفر الأسبوعي</h2>
            {guide.weekly_availability?.length ? (
              <ul>{guide.weekly_availability.map((item, index) => <li key={String(item.id ?? index)}>{formatGuideWeekday(item.weekday)}: {formatGuideAvailabilityTime(item.start_time)} إلى {formatGuideAvailabilityTime(item.end_time)}</li>)}</ul>
            ) : <p>لم يسجل المرشد أوقات توافر أسبوعية بعد.</p>}
          </section>
          <section className={styles.card}>
            <h2>إسنادات الباقات</h2>
            {guide.package_assignments?.length ? (
              <ul>{guide.package_assignments.map((item, index) => <li key={String(item.id ?? index)}>باقة #{String(item.package_id ?? "—")} — <Status value={String(item.status ?? "")} /></li>)}</ul>
            ) : <p>لم تُسند باقات لهذا المرشد. ابدأ من صفحة الباقات عند الحاجة.</p>}
          </section>
          </div>
        </>
      )}
    </Frame>
  );
}

export function TourismToursView() {
  const [guides, setGuides] = useState<TourismGuide[]>();
  const [guideId, setGuideId] = useState("");
  const [tours, setTours] = useState<TourismTour[]>();
  const [tourStatus, setTourStatus] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    void listTourismGuides()
      .then((data) => {
        setGuides(data);
      })
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "تعذر تحميل المرشدين."),
      );
  }, [retry]);

  useEffect(() => {
    const controller = new AbortController();
    void listAllGuideTours({
      ...(guideId ? { guide_id: guideId } : {}),
      ...(tourStatus ? { status: tourStatus } : {}),
      ...(search ? { search } : {}),
    }, controller.signal)
      .then(setTours)
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "تعذر تحميل الجولات."),
      );
    return () => controller.abort();
  }, [guideId, search, tourStatus, retry]);

  return (
    <Frame title="جولات المرشدين" description="راجع كل الجولات ثم صفّها حسب المرشد والحالة والعنوان.">
      <section className={styles.toolbar}>
        <label>المرشد
          <Select value={guideId} options={[{ value: "", label: "كل المرشدين" }, ...(guides ?? []).map((guide) => ({ value: String(guide.id), label: guide.name }))]} onValueChange={setGuideId} />
        </label>
        <label>الحالة
          <Select value={tourStatus} options={[{ value: "", label: "كل الحالات" }, ...["draft", "pending_approval", "active", "inactive"].map((value) => ({ value, label: getTourismStatusLabel(value) }))]} onValueChange={setTourStatus} />
        </label>
        <label>البحث<Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="عنوان الجولة" /></label>
      </section>
      {error ? <ErrorState title="تعذر تحميل الجولات" description={error} onRetry={() => { setError(""); setRetry((value) => value + 1); }} /> : !tours ? <Loading /> : !tours.length ? (
        <EmptyState title="لا توجد جولات مطابقة" description="غيّر المرشد أو الفلاتر ثم حاول مرة أخرى." />
      ) : (
        <section className={styles.grid}>
          {tours.map((tour) => (
            <article className={styles.card} key={tour.id}>
              <strong>{tour.title}</strong>
              <span>{tour.guide?.name ?? guides?.find((item) => item.id === Number(guideId))?.name ?? "—"} · {tour.location ?? "—"}</span>
              <div className={styles.statGrid}><TourismStat label="السعة" value={tour.capacity} /><TourismStat label="سعر الجمعية" value={formatTourismMoney(tour.association_price)} /><TourismStat label="العمولة" value={tour.proposed_percentage == null ? "—" : `${tour.proposed_percentage}%`} /></div>
              <div className={styles.actions}><Status value={tour.status} /><Status value={tour.commission_status ?? "draft"} /></div>
              <p className={styles.nextAction}><strong>الخطوة التالية: </strong>{tourNextAction(tour, "admin")}</p>
              <Link className="ui-button ui-button--secondary ui-focus" href={`/dashboard/tourism/tours/${tour.id}`}>عرض التفاصيل</Link>
            </article>
          ))}
        </section>
      )}
    </Frame>
  );
}

export function TourismTourDetailView({ tourId }: { tourId: string }) {
  const [tour, setTour] = useState<TourismTour>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [intent, setIntent] = useState<"approve" | "reject">();
  const [reason, setReason] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void getGuideTour(tourId, controller.signal)
      .then(setTour)
      .catch((value: unknown) => setError(value instanceof Error ? value.message : "تعذر تحميل الجولة."));
    return () => controller.abort();
  }, [tourId, retry]);

  async function save(formData: FormData) {
    if (!tour || busy) return;
    setBusy(true);
    try {
      setTour(await updateGuideTour(tour.id, {
        title: String(formData.get("title") ?? ""),
        description: String(formData.get("description") ?? "") || null,
        location: String(formData.get("location") ?? ""),
        capacity: Number(formData.get("capacity")),
      }));
      setNotice("تم حفظ بيانات الجولة.");
    } catch (value) {
      setError(value instanceof Error ? value.message : "تعذر حفظ الجولة.");
    } finally {
      setBusy(false);
    }
  }

  async function savePrice(formData: FormData) {
    if (!tour || busy) return;
    setBusy(true);
    try {
      setTour(await setGuideTourPrice(tour.id, Number(formData.get("association_price"))));
      setNotice("تم حفظ سعر الجمعية.");
    } catch (value) {
      setError(value instanceof Error ? value.message : "تعذر حفظ السعر.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmAction() {
    if (!tour || !intent || busy) return;
    if (intent === "reject" && !reason.trim()) {
      setError("سبب رفض الجولة مطلوب.");
      return;
    }
    setBusy(true);
    try {
      setTour(intent === "approve" ? await approveGuideTour(tour.id) : await rejectGuideTour(tour.id, reason.trim()));
      setNotice(intent === "approve" ? "تم اعتماد الجولة." : "تم رفض الجولة.");
      setIntent(undefined);
    } catch (value) {
      setError(value instanceof Error ? value.message : "تعذر تنفيذ الإجراء.");
      setRetry((current) => current + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame title="تفاصيل الجولة" description="حالة الاعتماد والتسعير والإجراءات المتاحة في شاشة واحدة.">
      {!tour && !error ? <Loading /> : error && !tour ? (
        <ErrorState title="تعذر تحميل الجولة" description={error} onRetry={() => { setError(""); setRetry((value) => value + 1); }} />
      ) : tour && (
        <>
          {error && <p className={styles.error}>{error}</p>}
          {notice && <p className={styles.notice}>{notice}</p>}
          <section className={`${styles.card} ${styles.profileHero}`}><div className={styles.profileHeroText}><h2>{tour.title}</h2><p>المرشد: {tour.guide?.name ?? "—"} · {tour.location ?? "—"}</p><div className={styles.actions}><Status value={tour.status} />{tour.commission_status && <Status value={tour.commission_status} />}</div>{tour.rejection_reason && <p><strong>سبب الرفض: </strong>{tour.rejection_reason}</p>}</div></section>
          <div className={styles.statGrid}><TourismStat label="سعر الجمعية" value={formatTourismMoney(tour.association_price)} /><TourismStat label="العمولة" value={tour.proposed_percentage == null ? "—" : `${tour.proposed_percentage}%`} /><TourismStat label="السعة" value={tour.capacity} /><TourismStat label="جاهزة للحجز" value={tour.is_ready_for_booking ? "نعم" : "لا"} /><TourismStat label="المواعيد" value={tour.slots?.length ?? "—"} /></div>
          <TourismWorkflow steps={tourWorkflow(tour)} title="مراحل اعتماد الجولة" />
          <p className={styles.nextAction}><strong>الخطوة التالية: </strong>{tourNextAction(tour, "admin")}</p>
          <div className={styles.detailColumns}>
          <form className={styles.editor} action={save}>
            <h2>بيانات الجولة</h2>
            <label>العنوان<Input name="title" defaultValue={tour.title} required maxLength={255} /></label>
            <label>الوصف<textarea name="description" defaultValue={tour.description ?? ""} /></label>
            <label>الموقع<Input name="location" defaultValue={tour.location ?? ""} required maxLength={255} /></label>
            <label>السعة<Input name="capacity" type="number" min="1" max="65535" defaultValue={tour.capacity} required /></label>
            <Button type="submit" loading={busy}>حفظ التعديل</Button>
          </form>
          <form className={styles.editor} action={savePrice}>
            <h2>سعر الجمعية</h2>
            <label>السعر (ر.س)<Input name="association_price" type="number" min="0" max="9999999999.99" step="0.01" defaultValue={tour.association_price ?? ""} required /></label>
            <Button type="submit" loading={busy}>حفظ السعر</Button>
          </form>
          </div>
          <section className={styles.actions}>
            {tour.status === "pending_approval" ? (
              <>
                <Button loading={busy} onClick={() => setIntent("approve")}>اعتماد الجولة</Button>
               <Button variant="danger" disabled={busy} onClick={() => setIntent("reject")}>رفض الجولة</Button>
                <Button variant="danger" disabled={busy} onClick={() => { setReason(""); setIntent("reject"); }}>رفض الجولة</Button>
              </>
            ) : <p>الإجراءات متاحة فقط للجولة بانتظار الاعتماد.</p>}
          </section>
          <Dialog open={Boolean(intent)} onOpenChange={(open) => !open && !busy && setIntent(undefined)} title={intent === "approve" ? "اعتماد الجولة" : "رفض الجولة"} dismissible={!busy} footer={<div className={styles.actions}><Button variant="secondary" disabled={busy} onClick={() => setIntent(undefined)}>تراجع</Button><Button variant={intent === "reject" ? "danger" : "primary"} loading={busy} onClick={() => void confirmAction()}>تأكيد</Button></div>}>
           {intent === "reject" && <label className={styles.editor}>سبب الرفض (اختياري، 2000 حرف كحد أقصى)<textarea value={reason} maxLength={2000} onChange={(event) => setReason(event.target.value)} /></label>}
            {intent === "reject" && <label className={styles.editor}>سبب الرفض (مطلوب، 2000 حرف كحد أقصى)<textarea value={reason} maxLength={2000} required onChange={(event) => setReason(event.target.value)} /></label>}
            <p>سيُنفذ الإجراء على الحالة الحالية في الخادم.</p>
          </Dialog>
        </>
      )}
    </Frame>
  );
}

export function TourismCommissionsView() {
  const [items, setItems] = useState<TourismCommission[]>();
  const [filter, setFilter] = useState("pending");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ message: string; tourId: number; status: string }>();
  const [busy, setBusy] = useState<number>();
  const [intent, setIntent] = useState<{ item: TourismCommission; action: "approve" | "reject" }>();
  const [values, setValues] = useState<Record<number, string>>({});
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void listCommissions(controller.signal).then(setItems).catch((value: unknown) => setError(value instanceof Error ? value.message : "تعذر تحميل العمولات."));
    return () => controller.abort();
  }, [retry]);

  async function save(item: TourismCommission) {
    if (busy) return;
    setBusy(item.id);
    try {
      const updated = await updateCommission(item.id, Number(values[item.id] ?? item.proposed_percentage));
      setItems((current) => current?.map((entry) => entry.id === item.id ? preserveCommissionContext(entry, updated) : entry));
    } catch (value) {
      setError(value instanceof Error ? value.message : "تعذر تعديل العمولة.");
    } finally {
      setBusy(undefined);
    }
  }

  async function confirmAction() {
    if (!intent || busy) return;
    const action = intent.action;
    setError("");
    setSuccess(undefined);
    setBusy(intent.item.id);
    try {
      const updated = action === "approve" ? await approveCommission(intent.item.id) : await rejectCommission(intent.item.id);
      setItems((current) => current?.map((entry) => entry.id === updated.id ? preserveCommissionContext(entry, updated) : entry));
      setSuccess({ message: action === "approve" ? "تم اعتماد العمولة وتحديث حالتها." : "تم رفض العمولة وتحديث حالتها.", tourId: updated.guide_tour_id, status: updated.status });
      setIntent(undefined);
    } catch (value) {
      setError(value instanceof Error ? value.message : "تعذر تنفيذ الإجراء.");
      setRetry((current) => current + 1);
    } finally {
      setBusy(undefined);
    }
  }

  const visibleItems = items?.filter((item) => filter === "all" || item.status === filter);

  return (
    <Frame title="عمولات المرشدين" description="طابور مراجعة العمولات المقترحة. اعتماد العمولة خطوة مستقلة عن اعتماد الجولة.">
      {error && <p className={styles.error}>{error}</p>}
      {success && <p className={styles.notice} role="status">{success.message} <Status value={success.status} /> <Link href={`/dashboard/tourism/tours/${success.tourId}`}>عرض تفاصيل الجولة المرتبطة</Link></p>}
      <div className={styles.toolbar}><label>الحالة<Select value={filter} options={[{ value: "pending", label: "قيد المراجعة" }, { value: "approved", label: "معتمدة" }, { value: "rejected", label: "مرفوضة" }, { value: "all", label: "الكل" }]} onValueChange={setFilter} /></label><span>{visibleItems?.length ?? 0} طلب</span></div>
      {!items && !error ? <Loading /> : !items?.length ? (
        <EmptyState title="لا توجد طلبات عمولة" description="لا توجد عمولات متاحة للمراجعة حاليًا." />
      ) : !visibleItems?.length ? <EmptyState title="لا توجد عمولات بهذه الحالة" description="غيّر فلتر الحالة لعرض الطلبات المعتمدة أو المرفوضة." /> : (
        <section className={styles.grid}>
          {visibleItems.map((item) => (
            <article className={styles.card} key={item.id}>
              <strong><Link href={`/dashboard/tourism/tours/${item.guide_tour_id}`}>{item.tour?.title ?? `الجولة #${item.guide_tour_id}`}</Link></strong>
              <Status value={item.status} />
              <div className={styles.metadata}><div><small>المرشد</small>{item.guide?.name ?? "مرشد غير متاح"}</div><div><small>سعر الجمعية</small>{formatTourismMoney(item.tour?.association_price)}</div><div><small>النسبة المقترحة</small>{item.proposed_percentage}%</div><div><small>قيمة العمولة</small>{item.tour?.association_price == null ? "—" : formatTourismMoney(Number(item.tour.association_price) * Number(item.proposed_percentage) / 100)}</div><div><small>تاريخ الطلب</small>{formatGuideDetailDate(item.created_at)}</div>{item.approved_at && <div><small>تاريخ الاعتماد</small>{formatGuideDetailDate(item.approved_at)}</div>}</div>
              {item.status === "pending" ? (
                <>
                  <label>النسبة المقترحة<Input type="number" min="0" max="100" step="0.01" value={values[item.id] ?? String(item.proposed_percentage)} onChange={(event) => setValues((current) => ({ ...current, [item.id]: event.target.value }))} /></label>
                  <div className={styles.actions}>
                    <Button variant="secondary" loading={busy === item.id} onClick={() => void save(item)}>حفظ النسبة</Button>
                    <Button disabled={busy === item.id} onClick={() => setIntent({ item, action: "approve" })}>اعتماد</Button>
                    <Button variant="danger" disabled={busy === item.id} onClick={() => setIntent({ item, action: "reject" })}>رفض</Button>
                  </div>
                </>
              ) : <span>{item.proposed_percentage}%</span>}
            </article>
          ))}
        </section>
      )}
      <Dialog open={Boolean(intent)} onOpenChange={(open) => !open && !busy && setIntent(undefined)} title={intent?.action === "approve" ? "اعتماد العمولة" : "رفض العمولة"} dismissible={!busy} footer={<div className={styles.actions}><Button variant="secondary" disabled={Boolean(busy)} onClick={() => setIntent(undefined)}>تراجع</Button><Button variant={intent?.action === "reject" ? "danger" : "primary"} loading={Boolean(busy)} onClick={() => void confirmAction()}>تأكيد</Button></div>}>
        <p>سيُنفذ الإجراء على طلب العمولة الحالي فقط، وهو مستقل عن حالة الجولة.</p>
      </Dialog>
    </Frame>
  );
}
