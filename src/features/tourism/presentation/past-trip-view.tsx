"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Dialog, EmptyState, ErrorState, Input, Skeleton } from "@/shared/components/ui";
import {
  getPastTrip,
  listMedia,
  pastTripAction,
  removeMedia,
  savePastTrip,
  uploadMedia,
  type Media,
  type PastTrip,
} from "../application/tourism-operations.client";
import { TourismStatusBadge } from "./tourism-operations-ui";
import styles from "./tourism-admin.module.css";

export function PastTripForm({ id }: { id?: string }) {
  const [trip, setTrip] = useState<PastTrip>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadTrip = () => { if (id) void getPastTrip(id).then((value) => { setTrip(value); setError(""); }).catch((reason) => setError(reason instanceof Error ? reason.message : "تعذر تحميل بيانات الرحلة السابقة.")); };
  useEffect(() => { if (!id) return; let active = true; void getPastTrip(id).then((value) => { if (active) setTrip(value); }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "تعذر تحميل بيانات الرحلة السابقة."); }); return () => { active = false; }; }, [id]);

  async function submit(data: FormData) {
    if (saving) return;
    setSaving(true);
    try {
      const saved = await savePastTrip(data, id);
      location.assign(`/dashboard/tourism/past-trips/${saved.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر حفظ الرحلة السابقة.");
    } finally {
      setSaving(false);
    }
  }

  return <>
    {error && <p role="alert">{error}</p>}
    {id && !trip && !error ? <Skeleton /> : id && !trip ? <><ErrorState title="تعذر تحميل الرحلة السابقة" description={error} /><Button variant="secondary" onClick={loadTrip}>إعادة المحاولة</Button></> : <form className={styles.editor} action={submit}>
      <h1>{id ? "تعديل الرحلة السابقة" : "إنشاء رحلة سابقة"}</h1>
      <label>العنوان<Input name="title" required defaultValue={trip?.title} /></label>
      <label>الوصف<textarea name="description" defaultValue={trip?.description ?? ""} /></label>
      <label>صورة الغلاف<Input name="cover_image" type="file" accept="image/jpeg,image/png,image/webp" /></label>
      {!id && (
        <label>
          حالة النشر
          <select className="ui-input" name="status" defaultValue="published">
            <option value="published">منشور</option>
            <option value="draft">مسودة</option>
          </select>
        </label>
      )}
      {trip?.cover_image && <img src={trip.cover_image} alt="" style={{ maxInlineSize: "12rem" }} />}
      <Button type="submit" loading={saving} disabled={saving}>حفظ الرحلة</Button>
    </form>}
  </>;
}

export function PastTripDetail({ id }: { id: string }) {
  const [trip, setTrip] = useState<PastTrip>();
  const [media, setMedia] = useState<Media[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusIntent, setStatusIntent] = useState<"publish" | "archive">();
  const [mediaToDelete, setMediaToDelete] = useState<string>();
  const load = () => {
    setError("");
    void Promise.all([getPastTrip(id), listMedia(id)])
      .then(([nextTrip, nextMedia]) => {
        setTrip(nextTrip);
        setMedia(nextMedia);
      })
      .catch((reason) => setError(reason.message));
  };

  useEffect(() => { let active = true; void Promise.all([getPastTrip(id), listMedia(id)]).then(([nextTrip, nextMedia]) => { if (active) { setTrip(nextTrip); setMedia(nextMedia); setError(""); } }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "تعذر تحميل الرحلة السابقة."); }); return () => { active = false; }; }, [id]);

  async function action() {
    if (!statusIntent || busy) return;
    setBusy(true);
    try {
      await pastTripAction(id, statusIntent);
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر تحديث الحالة.");
    } finally {
      setBusy(false);
      setStatusIntent(undefined);
    }
  }

  async function upload(data: FormData) {
    if (busy) return;
    setBusy(true);
    try {
      await uploadMedia(id, data);
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر رفع الصورة.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteMedia() {
    if (!mediaToDelete || busy) return;
    setBusy(true);
    try {
      await removeMedia(id, mediaToDelete);
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر حذف الصورة.");
    } finally {
      setBusy(false);
      setMediaToDelete(undefined);
    }
  }

  if (!trip) return error ? <><ErrorState title="تعذر تحميل الرحلة السابقة" description={error} /><Button variant="secondary" onClick={load}>إعادة المحاولة</Button></> : <Skeleton />;

  return <main className={styles.page}>
    {error && <p role="alert">{error}</p>}
    <section className={`${styles.card} ${styles.profileHero}`}>{trip.cover_image && <img src={trip.cover_image} alt={`غلاف ${trip.title}`} loading="lazy" style={{ maxInlineSize: "14rem", maxBlockSize: "12rem", objectFit: "cover", borderRadius: "var(--radius-lg)" }} onError={(event) => { event.currentTarget.hidden = true; }} />}<div className={styles.profileHeroText}><h1>{trip.title}</h1><TourismStatusBadge value={trip.status} /><p>{trip.description || "لا يوجد وصف بعد."}</p><p>{trip.published_at ? `تاريخ النشر: ${new Intl.DateTimeFormat(withDisplayDigits("ar-SA"), { dateStyle: "medium" }).format(new Date(trip.published_at))}` : "لم تُنشر بعد."}</p></div><Link className="ui-button ui-button--secondary ui-focus" href={`/dashboard/tourism/past-trips/${id}/edit`}>تعديل</Link></section>
    <div className={styles.actions}><Button disabled={busy || trip.status !== "draft"} onClick={() => setStatusIntent("publish")}>نشر</Button><Button variant="danger" disabled={busy || trip.status !== "published"} onClick={() => setStatusIntent("archive")}>أرشفة</Button></div>
    <section className={styles.card}>
      <h2>الصور</h2>
      <form className={styles.editor} action={upload}>
        <label>الصورة<Input name="image" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
        <label>النص البديل<Input name="alt_text" /></label>
        <label>الترتيب<Input name="sort_order" type="number" min="0" defaultValue="0" /></label>
        <Button type="submit" loading={busy} disabled={busy}>رفع الصورة</Button>
      </form>
      {media?.length === 0 && <EmptyState title="لا توجد صور في المعرض" description="يمكنك رفع صور الرحلة من النموذج أعلاه." />}
      {media?.map((item) => <article key={item.id}>
        {item.url ? <img src={item.url} alt={item.alt_text ?? ""} loading="lazy" style={{ maxInlineSize: "12rem", maxBlockSize: "12rem", objectFit: "cover" }} onError={(event) => { event.currentTarget.hidden = true; }} /> : <p>الصورة غير متاحة حاليًا.</p>}
        <Button variant="danger" disabled={busy} onClick={() => setMediaToDelete(String(item.id))}>حذف</Button>
      </article>)}
    </section>
    <Dialog open={Boolean(statusIntent)} onOpenChange={(open) => !open && !busy && setStatusIntent(undefined)} title="تأكيد تغيير الحالة" footer={<>
      <Button variant="secondary" disabled={busy} onClick={() => setStatusIntent(undefined)}>تراجع</Button>
      <Button loading={busy} disabled={busy} onClick={() => void action()}>تأكيد</Button>
    </>}><p>سيطبّق الخادم تغيير الحالة وفق الحالة الحالية.</p></Dialog>
    <Dialog open={Boolean(mediaToDelete)} onOpenChange={(open) => !open && !busy && setMediaToDelete(undefined)} title="حذف صورة المعرض؟" footer={<>
      <Button variant="secondary" disabled={busy} onClick={() => setMediaToDelete(undefined)}>تراجع</Button>
      <Button variant="danger" loading={busy} disabled={busy} onClick={() => void deleteMedia()}>حذف الصورة</Button>
    </>}><p>لا يمكن التراجع عن حذف الصورة.</p></Dialog>
  </main>;
}
