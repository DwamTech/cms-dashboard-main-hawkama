"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/shared/components/ui";
import { useSupportManagement } from "../support-management.context";
import type { OperationReceipt } from "../operation-receipts-proxy";
import styles from "./support-operation-receipt.module.css";

const mailLabels: Record<OperationReceipt["mail_state"], string> = {
  pending: "الإيصال محفوظ وبانتظار إرسال البريد.",
  unavailable: "الإيصال محفوظ. إرسال البريد غير مفعّل حالياً.",
  missing_recipient: "الإيصال محفوظ؛ لم يُرسل لعدم توفر بريد مستفيد صالح.",
  sending: "جارٍ إرسال الإيصال.",
  sent: "تم تسليم رسالة الإيصال إلى خدمة البريد.",
  failed: "الإيصال محفوظ، وتعذر تجهيز رسالة البريد. يرجى مراجعة المسؤول.",
  uncertain:
    "الإيصال محفوظ، ونتيجة إرسال البريد غير مؤكدة. يرجى مراجعة المسؤول قبل إعادة الإرسال.",
  superseded: "تم استبدال هذا الإيصال بنسخة أحدث.",
};

export function SupportOperationReceiptPanel(props: {
  kind: "individual" | "institutional";
  id: number;
  email: string | null;
  status: string;
}) {
  const management = useSupportManagement();
  return management.operation_receipts !== true ||
    !management.types.includes(props.kind) ? null : (
    <ReceiptForm key={`${props.kind}:${props.id}`} {...props} />
  );
}

function ReceiptForm({
  kind,
  id,
  email,
  status,
}: {
  kind: "individual" | "institutional";
  id: number;
  email: string | null;
  status: string;
}) {
  const deliveryEnabled = useSupportManagement().admin_delivery !== false;
  const [receipt, setReceipt] = useState<OperationReceipt | null>(null);
  const [recipient, setRecipient] = useState(email ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const url = `/api/support-operation-receipts/${kind}/${id}`;
  useEffect(() => {
    const controller = new AbortController();
    void fetch(url, {
      credentials: "same-origin",
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.success)
          throw new Error(
            "خدمة إيصال العملية غير متاحة أو لا تملك صلاحية الوصول.",
          );
        setReceipt(payload.data.receipt);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(
            reason instanceof Error ? reason.message : "تعذر تحميل الإيصال.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [url]);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok || !payload.success)
        throw new Error("تعذر تحديث حالة الإيصال.");
      setReceipt(payload.data.receipt);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر تحديث الحالة.");
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file || saving || status === "deleted") return;
    if (file.size > 5 * 1024 * 1024) {
      setError("الحد الأقصى لحجم الإيصال 5MB.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    const data = new FormData();
    data.set("receipt", file);
    data.set("recipient_email", recipient.trim());
    try {
      const response = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        body: data,
      });
      const payload = await response.json();
      if (!response.ok || !payload.success)
        throw new Error(
          response.status === 422
            ? "تحقق من البريد ونوع الإيصال وحجمه (PDF أو JPG أو PNG حتى 5MB)."
            : "تعذر حفظ الإيصال أو انتهت صلاحية الوصول.",
        );
      setReceipt(payload.data.receipt);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setNotice("تم حفظ إيصال العملية. يظهر للمستفيد بعد التحقق من طلبه.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر حفظ الإيصال.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby={`${inputId}-title`}>
      <div className={styles.header}>
        <h2 id={`${inputId}-title`}>إيصال العملية</h2>
        <Button
          type="button"
          disabled={loading || saving}
          onClick={() => void refresh()}
        >
          تحديث الحالة
        </Button>
        {receipt && (
          <a className={styles.download} href={`${url}/file`} download>
            تنزيل الإيصال الحالي
          </a>
        )}
      </div>
      <p className={styles.caption}>
        إيصال ترفعه الإدارة للمستفيد، ويظهر له بعد التحقق من طلبه. رفعه لا يغيّر
        حالة الطلب، ولا يستبدل مستندات الإغلاق التي يرفعها المستفيد.
      </p>
      {loading && <p role="status">جارٍ تحميل الإيصال...</p>}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {receipt && (
        <p className={styles.state} role="status">
          {mailLabels[receipt.mail_state]}
        </p>
      )}
      {status === "deleted" ? (
        <p className={styles.caption}>
          استعد الطلب المحذوف قبل إرفاق إيصال جديد.
        </p>
      ) : (
        <form onSubmit={(event) => void submit(event)} className={styles.form}>
          <label className={styles.field} htmlFor={`${inputId}-file`}>
            ملف الإيصال{" "}
            <input
              ref={fileInput}
              id={`${inputId}-file`}
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              disabled={saving || loading}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <label className={styles.field} htmlFor={`${inputId}-email`}>
            بريد إرسال الإيصال{" "}
            <input
              id={`${inputId}-email`}
              type="email"
              maxLength={254}
              dir="ltr"
              autoComplete="off"
              value={recipient}
              disabled={saving}
              onChange={(event) => setRecipient(event.target.value)}
              placeholder="beneficiary@example.com"
            />
          </label>
          <p className={styles.caption}>
            PDF أو صورة JPG/PNG، حتى 5MB. عند غياب البريد يُحفظ الإيصال للتحقق
            فقط. تحديد بريد هنا لا يغيّر بيانات الطلب.
          </p>
          {!deliveryEnabled && (
            <p className={styles.caption}>
              إرسال البريد غير مفعّل حالياً؛ سيُحفظ الإيصال للتحقق والتنزيل.
            </p>
          )}
          <div className={styles.footer}>
            <Button type="submit" disabled={!file || saving || loading}>
              {saving
                ? "جارٍ الحفظ..."
                : deliveryEnabled && recipient.trim()
                  ? "حفظ الإيصال وإرساله"
                  : "حفظ الإيصال"}
            </Button>
            {receipt && (
              <span className={styles.caption}>
                رفع نسخة جديدة يلغي روابط تنزيل النسخة السابقة، مع حفظها في
                السجل.
              </span>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
