"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { PageContainer } from "@/shared/components/layout/page-container";
import { Button, Dialog, EmptyState, ErrorState, HeroSection, Input, Select, Skeleton } from "@/shared/components/ui";
import { formatTourismMoney } from "../domain/tourism-money";
import { formatTourismDate } from "./tourism-date";
import { TourismStat, TourismStatusBadge, TourismWorkflow } from "./tourism-operations-ui";
import styles from "./tourism-admin.module.css";
import { assignGuide, deletePackage, editSlot, getPackage, listPackageGuides, listPackages, packageAction, replaceGuide, savePackage, slotAction, slots, type Package, type Slot } from "../application/tourism-packages.client";

const Status = TourismStatusBadge;
function Shell({ title, children }: { title: string; children: ReactNode }) { return <PageContainer header={<HeroSection eyebrow="السياحة" title={title} description="إدارة الباقات والمواعيد." actions={<Link className="ui-button ui-button--secondary" href="/dashboard/tourism/packages">الباقات</Link>} />}><main className={styles.page}>{children}</main></PageContainer>; }

function PackageCoverPreview({ url, name }: { url: string | null | undefined; name: string }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const alt = `غلاف الباقة ${name}`;

  if (!url || failedUrl === url) {
    return <span className={`${styles.packageCoverPreview} ${styles.packageCoverFallback}`} role="img" aria-label={`${alt} غير متاح`}>صورة الغلاف غير متاحة</span>;
  }

  return <img className={styles.packageCoverPreview} src={url} alt={alt} onError={() => setFailedUrl(url)} />;
}

function packageWorkflow(item: Package, packageSlots: Slot[]) {
  const published = ["published", "completed", "archived"].includes(item.status);
  const assigned = Boolean(item.assignments?.length || item.guide_assignments_count) || published;
  const proposed = packageSlots.some((slot) => ["proposed", "approved", "closed"].includes(slot.status)) || published;
  const accepted = Boolean(item.assignments?.some((entry) => entry.status === "accepted")) || proposed;
  const approved = packageSlots.some((slot) => ["approved", "closed"].includes(slot.status)) || published;
  const done = [true, assigned, accepted, proposed, approved, published];
  return ["إنشاء الباقة", "إسناد مرشد", "قبول المرشد", "اقتراح موعد", "اعتماد الموعد", "نشر الباقة"].map((label, index) => ({ label, state: done[index] ? "done" : done.slice(0, index).every(Boolean) ? "current" : "waiting" }));
}

export function PackagesView({ canCreate }: { canCreate: boolean }) {
  const [items, setItems] = useState<Package[]>(); const [error, setError] = useState(""); const [reload, setReload] = useState(0);
  useEffect(() => { void listPackages().then(setItems).catch((value) => setError(value instanceof Error ? value.message : "تعذر التحميل")); }, [reload]);
  return <Shell title="الباقات">{canCreate && <Link className="ui-button ui-button--primary ui-focus" href="/dashboard/tourism/packages/new">إنشاء باقة</Link>}{!items && !error ? <Skeleton style={{ minBlockSize: "10rem" }} /> : error ? <ErrorState title="تعذر التحميل" description={error} onRetry={() => { setError(""); setReload((value) => value + 1); }} /> : !items?.length ? <EmptyState title="لا توجد باقات" description="أنشئ باقة أولاً، ثم اسندها إلى مرشد لمراجعة المواعيد قبل النشر." /> : <div className={styles.grid}>{items.map((item) => <article className={`${styles.card} ${styles.packageCard}`} key={item.id}><strong>{item.name}</strong><Status value={item.status} /><p>{formatTourismDate(item.starts_on)} — {formatTourismDate(item.ends_on)}</p><div className={styles.statGrid}><TourismStat label="سعر البالغ" value={formatTourismMoney(item.adult_price)} /><TourismStat label="سعر الطفل" value={formatTourismMoney(item.child_price)} /><TourismStat label="إسنادات المرشدين" value={item.guide_assignments_count} /></div><Link className="ui-button ui-button--secondary ui-focus" href={`/dashboard/tourism/packages/${item.id}`}>إدارة الباقة</Link></article>)}</div>}</Shell>;
}

export function PackageForm({ id }: { id?: string }) {
  const [tourPackage, setTourPackage] = useState<Package>(); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  useEffect(() => { if (id) void getPackage(id).then(setTourPackage).catch((value) => setError(value instanceof Error ? value.message : "تعذر التحميل")); }, [id]);
  async function submit(data: FormData) { if (saving) return; setSaving(true); try { const saved = await savePackage(data, id); location.assign(`/dashboard/tourism/packages/${saved.id}`); } catch (value) { setError(value instanceof Error ? value.message : "تعذر الحفظ"); } finally { setSaving(false); } }
  return <Shell title={id ? "تعديل الباقة" : "إنشاء باقة"}>{error && <p role="alert">{error}</p>}{id && !tourPackage ? <Skeleton /> : <form className={`${styles.editor} ${styles.packageForm}`} action={submit}><label>الاسم<Input name="name" required defaultValue={tourPackage?.name} /></label><label>الغلاف<Input name="cover_image" type="file" accept="image/jpeg,image/png,image/webp" /></label>{tourPackage && <PackageCoverPreview url={tourPackage.cover_image} name={tourPackage.name} />}<label>الوصف<textarea name="description" defaultValue={tourPackage?.description ?? ""} /></label><label>المسار<textarea name="itinerary" defaultValue={tourPackage?.itinerary ?? ""} /></label><label>البداية<Input name="starts_on" type="date" required defaultValue={tourPackage?.starts_on} /></label><label>النهاية<Input name="ends_on" type="date" required defaultValue={tourPackage?.ends_on} /></label><label>سعر البالغ (ر.س)<Input name="adult_price" type="number" min="0" step=".01" required defaultValue={tourPackage?.adult_price} /></label><label>سعر الطفل (ر.س)<Input name="child_price" type="number" min="0" step=".01" required defaultValue={tourPackage?.child_price} /></label><Button type="submit" loading={saving} disabled={saving}>حفظ</Button></form>}</Shell>;
}

export function PackageDetail({ id, canUpdate, canDelete }: { id: string; canUpdate: boolean; canDelete: boolean }) {
  const [tourPackage, setTourPackage] = useState<Package>(); const [packageSlots, setPackageSlots] = useState<Slot[]>(); const [guides, setGuides] = useState<{ id: number; name: string }[]>([]); const [guide, setGuide] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [pendingAction, setPendingAction] = useState<(() => Promise<unknown>)>(); const [checkTime, setCheckTime] = useState(0);
  const load = () => void Promise.all([getPackage(id), slots(id), canUpdate ? listPackageGuides() : Promise.resolve([])]).then(([tourPackageResult, slotResult, guideResult]) => { setTourPackage(tourPackageResult); setPackageSlots(slotResult); setCheckTime(Date.now()); setGuides(guideResult.filter((item) => item.is_active && item.tourism_status === "approved").map((item) => ({ id: item.id, name: item.name }))); }).catch((value) => setError(value instanceof Error ? value.message : "تعذر التحميل"));
  useEffect(load, [id, canUpdate]);
  async function act(action: () => Promise<unknown>) { if (busy) return; setBusy(true); try { await action(); load(); } catch (value) { setError(value instanceof Error ? value.message : "تعذر الإجراء"); load(); } finally { setBusy(false); setPendingAction(undefined); } }
  if (!tourPackage) return <Shell title="إدارة الباقة">{error ? <ErrorState title="تعذر التحميل" description={error} onRetry={load} /> : <Skeleton />}</Shell>;
  const canPublish = tourPackage.status === "scheduling" && Boolean(packageSlots?.some((slot) => slot.status === "approved" && new Date(slot.starts_at).getTime() > checkTime && tourPackage.assignments?.some((assignment) => assignment.id === slot.guide_assignment_id && assignment.status === "accepted")));
  return <Shell title={tourPackage.name}>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <section className={`${styles.card} ${styles.profileHero}`}><PackageCoverPreview url={tourPackage.cover_image} name={tourPackage.name} /><div className={styles.profileHeroText}><h2>{tourPackage.name}</h2><Status value={tourPackage.status} /><p>{formatTourismDate(tourPackage.starts_on)} — {formatTourismDate(tourPackage.ends_on)}</p></div>{canUpdate && <Link className="ui-button ui-button--secondary ui-focus" href={`/dashboard/tourism/packages/${id}/edit`}>تعديل الباقة</Link>}</section>
    <div className={styles.statGrid}><TourismStat label="سعر البالغ" value={formatTourismMoney(tourPackage.adult_price)} /><TourismStat label="سعر الطفل" value={formatTourismMoney(tourPackage.child_price)} /><TourismStat label="إسنادات المرشدين" value={tourPackage.assignments?.length ?? tourPackage.guide_assignments_count} /><TourismStat label="المواعيد" value={packageSlots?.length ?? "—"} /></div>
    <TourismWorkflow title="مراحل نشر الباقة" steps={packageWorkflow(tourPackage, packageSlots ?? [])} />
    <div className={styles.detailColumns}>
      {canUpdate && <section className={styles.card}><h2>إسنادات المرشدين</h2><p>اختر مرشدًا لمراجعة دعوة الباقة وإرسال المواعيد المقترحة.</p><Select value={guide} options={[{ value: "", label: "اختر مرشدًا" }, ...guides.map((item) => ({ value: String(item.id), label: item.name }))]} onValueChange={setGuide} /><Button disabled={!guide || busy} onClick={() => setPendingAction(() => () => assignGuide(id, Number(guide)))}>إسناد المرشد</Button>{tourPackage.assignments?.length ? tourPackage.assignments.map((item) => <p key={item.id}>{item.guide?.name ?? item.guide_id} — <Status value={item.status} /></p>) : <p>لا توجد إسنادات بعد. أرسل الدعوة إلى المرشد للمتابعة.</p>}</section>}
      <section className={styles.card}><h2>المواعيد وحالة الاعتماد</h2>{packageSlots === undefined ? <Skeleton /> : packageSlots.length ? packageSlots.map((slot) => <SlotItem key={slot.id} slot={slot} guides={guides} canUpdate={canUpdate} go={(action) => act(action)} />) : <p>لا توجد مواعيد مقترحة بعد. ينتظر النظام اقتراح المرشد بعد قبول الإسناد.</p>}</section>
    </div>
    {canUpdate && tourPackage.status === "scheduling" && !canPublish && <p className={styles.nextAction}>يلزم موعد معتمد قادم لمرشد قبل نشر الباقة.</p>}
    <div className={styles.actions}>{canUpdate && canPublish && <Button disabled={busy} onClick={() => setPendingAction(() => () => packageAction(id, "publish"))}>نشر الباقة</Button>}{canUpdate && !["archived", "completed"].includes(tourPackage.status) && <Button variant="danger" disabled={busy} onClick={() => setPendingAction(() => () => packageAction(id, "archive"))}>أرشفة</Button>}{canDelete && <Button variant="danger" disabled={busy} onClick={() => setPendingAction(() => () => deletePackage(id).then(() => location.assign("/dashboard/tourism/packages")))}>حذف</Button>}</div>
    <Dialog open={Boolean(pendingAction)} onOpenChange={(open) => !open && !busy && setPendingAction(undefined)} title="تأكيد" footer={<><Button variant="secondary" disabled={busy} onClick={() => setPendingAction(undefined)}>تراجع</Button><Button loading={busy} disabled={busy} onClick={() => pendingAction && void act(pendingAction)}>تأكيد</Button></>}><p>ينفذ الخادم الإجراء حسب الحالة الحالية. عند استبدال مرشد، تظل الحجوزات السابقة مرتبطة بالمرشد السابق، وتذهب الحجوزات الجديدة إلى البديل.</p></Dialog>
  </Shell>;
}

function SlotItem({ slot, guides, canUpdate, go }: { slot: Slot; guides: { id: number; name: string }[]; canUpdate: boolean; go: (action: () => Promise<unknown>) => void }) {
  const [capacity, setCapacity] = useState(String(slot.capacity));
  const [guide, setGuide] = useState("");
  const [confirmReplacement, setConfirmReplacement] = useState(false);
  const currentGuide = guides.find((item) => item.id === slot.guide_id)?.name ?? "مرشد غير متاح";
  const historicalGuides = (slot.historical_booking_guide_ids ?? []).map((id) => guides.find((item) => item.id === id)?.name ?? "مرشد غير متاح");

  return <article className={styles.card}>
    <strong>{formatTourismDate(slot.starts_at, true)}</strong> <Status value={slot.status} />
    <p>المرشد الحالي: {currentGuide}</p>
    <p>{slot.booked_seats}/{slot.capacity}{slot.replacement_required ? " — مطلوب بديل" : ""}</p>
    {historicalGuides.length > 0 && <p>الحجوزات التاريخية مرتبطة بـ: {historicalGuides.join("، ")}.</p>}
    {canUpdate && slot.status === "proposed" && <><Input type="number" min={slot.booked_seats} value={capacity} onChange={(event) => setCapacity(event.target.value)} /><Button onClick={() => go(() => editSlot(slot.id, { capacity: Number(capacity) }))}>حفظ</Button><Button onClick={() => go(() => slotAction(slot.id, "approve"))}>اعتماد</Button><Button variant="danger" onClick={() => go(() => slotAction(slot.id, "reject"))}>رفض</Button></>}
    {canUpdate && slot.replacement_required && <><Select value={guide} options={[{ value: "", label: "البديل" }, ...guides.map((item) => ({ value: String(item.id), label: item.name }))]} onValueChange={setGuide} /><Button disabled={!guide} onClick={() => setConfirmReplacement(true)}>طلب بديل</Button>{slot.replacement_assignment_id && <><p className={styles.nextAction}>المرشد الحالي لهذا الموعد: {currentGuide}. استبدال المرشد سيطبق على الحجوزات الجديدة فقط. الحجوزات الحالية ستظل مرتبطة بالمرشد السابق.</p><Button onClick={() => setConfirmReplacement(true)}>تأكيد البديل</Button></>}<Dialog open={confirmReplacement} onOpenChange={setConfirmReplacement} title="تأكيد استبدال المرشد" footer={<div className={styles.actions}><Button variant="secondary" onClick={() => setConfirmReplacement(false)}>تراجع</Button><Button onClick={() => { go(() => slot.replacement_assignment_id ? slotAction(slot.id, "confirm-replacement") : replaceGuide(slot.id, Number(guide))); setConfirmReplacement(false); }}>تأكيد</Button></div>}><p>الحجوزات السابقة تظل مع المرشد السابق. الحجوزات الجديدة بعد الاستبدال فقط ستُسند إلى المرشد البديل.</p></Dialog></>}
  </article>;
}
