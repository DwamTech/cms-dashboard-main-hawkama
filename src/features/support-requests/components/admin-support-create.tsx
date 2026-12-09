"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSupportManagement } from "../support-management.context";
import {
  creationFormSchema,
  creationResultSchema,
  creationStepResultSchema,
  fieldRequired,
  fieldVisible,
  creationUploadLimitError,
  type CreationForm,
  type CreationResult,
} from "../admin-create-contracts";
import styles from "./admin-support-create.module.css";

const mailMessages: Record<CreationResult["mail_state"], string> = {
  pending: "الطلب محفوظ. رسالة الكود بانتظار عامل البريد.",
  unavailable:
    "الطلب محفوظ. إرسال البريد غير مفعّل؛ سلّم الكود للمستفيد مباشرة.",
  missing_recipient:
    "لم يُرسل بريد لعدم إضافة بريد إلكتروني. يمكن تسليم الكود للمستفيد مباشرة.",
  sending: "جارٍ إرسال رسالة الكود.",
  sent: "سلّمت خدمة البريد رسالة الكود. وصولها لصندوق المستفيد يحتاج تحققاً من المستفيد.",
  failed: "الطلب محفوظ، لكن إرسال البريد لم يكتمل. يرجى مراجعة المسؤول.",
  uncertain:
    "الطلب محفوظ، ونتيجة إرسال البريد غير مؤكدة. راجع المسؤول قبل أي محاولة إرسال أخرى.",
  skipped_deleted: "لم تُرسل الرسالة لأن الطلب حُذف إدارياً.",
};

export function AdminCreateRequestLink({
  kind,
}: {
  kind: "individual" | "institutional";
}) {
  const management = useSupportManagement();
  return management.admin_creation !== true ||
    !management.types.includes(kind) ? null : (
    <Link
      className={styles.primary}
      href={`/dashboard/support-requests/${kind}/new`}
    >
      <span aria-hidden="true">＋</span> إنشاء طلب
    </Link>
  );
}
export function AdminSupportCreate({
  kind,
}: {
  kind: "individual" | "institutional";
}) {
  const management = useSupportManagement();
  return management.admin_creation !== true ||
    !management.types.includes(kind) ? (
    <p role="alert">إنشاء الطلبات من الإدارة غير متاح لهذا الموقع.</p>
  ) : (
    <CreationFormView key={kind} kind={kind} />
  );
}
function CreationFormView({ kind }: { kind: "individual" | "institutional" }) {
  const deliveryEnabled = useSupportManagement().admin_delivery !== false;
  const [schema, setSchema] = useState<CreationForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({
    status: "pending",
  });
  const [files, setFiles] = useState<Record<string, File>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const pending = saving || checking;
  const [result, setResult] = useState<CreationResult | null>(null);
  const [copied, setCopied] = useState(false);
  const submissionKey = useRef("");
  const busy = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const pendingFocus = useRef<string | null>(null);
  const base = `/api/support-request-creation/${kind}`;
  const list = `/dashboard/support-requests/${kind}`;
  const storageKey = `support-admin-creation:${kind}`; // Key only; never persist beneficiary data in browser storage.
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        try {
          submissionKey.current ||= sessionStorage.getItem(storageKey) ?? "";
        } catch {
          /* Storage optional. */
        }
        if (!/^[0-9a-f-]{36}$/i.test(submissionKey.current))
          submissionKey.current = crypto.randomUUID();
        const response = await fetch(`${base}/schema`, {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok || !body.success)
          throw new Error(
            "تعذر تحميل نموذج الإنشاء. تحقق من صلاحية إدارة طلبات الدعم وتجهيز الخدمة.",
          );
        const form = creationFormSchema.parse(body.data);
        if (form.kind !== kind)
          throw new Error("نموذج الطلب غير متوافق مع هذا القسم.");
        setSchema(form);
        // Recover a committed result after a lost response/reload without resubmitting a request.
        const previous = await fetch(`${base}/${submissionKey.current}`, {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });
        if (previous.ok) {
          const payload = await previous.json();
          const parsed = creationResultSchema.safeParse(payload.data);
          if (parsed.success && parsed.data.kind === kind)
            setResult(parsed.data);
        }
      } catch (error) {
        if (!controller.signal.aborted)
          setErrors({
            form: error instanceof Error ? error.message : "تعذر تحميل النموذج",
          });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [base, kind, storageKey, loadAttempt]);

  const sections = schema
    ? [...Object.entries(schema.sections), ["review", "الحالة والمراجعة"]]
    : [];
  const current = sections[step]?.[0];
  function goTo(index: number) {
    setStep(index);
    requestAnimationFrame(() => title.current?.focus());
  }
  function update(name: string, value: string) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: "" }));
  }
  useEffect(() => {
    if (pending || !pendingFocus.current) return;
    const control = document.getElementById(`create-${pendingFocus.current}`);
    pendingFocus.current = null;
    (control ?? title.current)?.focus();
  }, [errors, pending, step]);

  function focusError(name: string) {
    if (!schema) return;
    const section =
      schema.fields.find((field) => field.name === name)?.section ?? "review";
    const index = sections.findIndex(([key]) => key === section);
    if (index < 0 || index > step) return;
    if (index === step && !busy.current) {
      const control = document.getElementById(`create-${name}`);
      (control ?? title.current)?.focus();
    } else {
      pendingFocus.current = name;
      setStep(index);
    }
  }

  function showFieldErrors(raw: unknown) {
    const messages: Record<string, string> = {};
    if (!schema) return;
    const fields = new Set([
      ...schema.fields.map((field) => field.name),
      "status",
      "rejection_reason",
      "admin_response_message",
    ]);
    if (raw && typeof raw === "object") {
      for (const [name, values] of Object.entries(raw)) {
        if (Array.isArray(values) && typeof values[0] === "string")
          messages[fields.has(name) ? name : "form"] = values[0];
      }
    }
    if (!Object.keys(messages).length)
      messages.form = "تعذر التحقق من البيانات. راجع الحقول وأعد المحاولة.";
    setErrors(messages);
    const first = sections
      .flatMap(([section]) =>
        section === "review"
          ? ["status", "rejection_reason", "admin_response_message"]
          : schema.fields
              .filter((field) => field.section === section)
              .map((field) => field.name),
      )
      .find((name) => messages[name]);
    if (first) focusError(first);
  }

  function appendFields(body: FormData, fields: CreationForm["fields"]) {
    for (const field of fields) {
      if (!fieldVisible(field, values)) continue;
      const value =
        field.type === "file" ? files[field.name] : values[field.name]?.trim();
      if (value !== undefined && value !== "") body.set(field.name, value);
    }
  }

  async function next() {
    if (!schema || !current || busy.current) return;
    const fields = schema.fields.filter((field) => field.section === current);
    const dependencies = new Set(
      fields.flatMap((field) =>
        field.conditional ? [field.conditional.field] : [],
      ),
    );
    const body = new FormData();
    appendFields(
      body,
      schema.fields.filter(
        (field) => field.section === current || dependencies.has(field.name),
      ),
    );
    body.set("step", current);
    const uploadError = creationUploadLimitError(files);
    if (current === "files" && uploadError) {
      setErrors({ form: uploadError });
      return;
    }
    busy.current = true;
    setChecking(true);
    setErrors({});
    try {
      const response = await fetch(`${base}/validate-step`, {
        method: "POST",
        body,
        credentials: "same-origin",
      });
      const payload = await response.json();
      if (response.status === 422) {
        showFieldErrors(payload.errors);
        return;
      }
      const parsed = creationStepResultSchema.safeParse(payload.data);
      if (
        !response.ok ||
        !payload.success ||
        !parsed.success ||
        parsed.data.kind !== kind ||
        parsed.data.step !== current
      ) {
        setErrors({
          form:
            response.status === 413
              ? "المرفقات تتجاوز الحجم المسموح به."
              : "تعذر التحقق من هذه الخطوة. تحقق من الاتصال والصلاحيات وأعد المحاولة.",
        });
        return;
      }
      pendingFocus.current = "step-heading";
      setStep(step + 1);
    } catch {
      setErrors({
        form: "تعذر التحقق من هذه الخطوة. راجع حجم المرفقات والاتصال والصلاحيات وأعد المحاولة.",
      });
    } finally {
      busy.current = false;
      setChecking(false);
    }
  }
  async function refreshResult() {
    try {
      const response = await fetch(`${base}/${submissionKey.current}`, {
        cache: "no-store",
        credentials: "same-origin",
      });
      const body = await response.json();
      if (!response.ok || !body.success) throw new Error();
      setResult(creationResultSchema.parse(body.data));
    } catch {
      setErrors({ form: "تعذر تحديث حالة البريد. الطلب المحفوظ لم يتغير." });
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!schema || busy.current) return;
    if (current !== "review") {
      await next();
      return;
    }
    const uploadError = creationUploadLimitError(files);
    if (uploadError) {
      setErrors({ form: uploadError });
      goTo(sections.findIndex(([section]) => section === "files"));
      return;
    }
    setErrors({});
    busy.current = true;
    setSaving(true);
    const body = new FormData();
    appendFields(body, schema.fields);
    body.set("status", values.status ?? "pending");
    body.set("submission_key", submissionKey.current);
    if (values.status === "rejected")
      body.set("rejection_reason", values.rejection_reason ?? "");
    if (values.admin_response_message?.trim())
      body.set("admin_response_message", values.admin_response_message.trim());
    try {
      try {
        sessionStorage.setItem(storageKey, submissionKey.current);
      } catch {
        /* Key remains in memory. */
      }
      const response = await fetch(base, {
        method: "POST",
        body,
        credentials: "same-origin",
      });
      const payload = await response.json();
      if (response.status === 422) {
        showFieldErrors(payload.errors);
        return;
      }
      if (!response.ok || !payload.success)
        throw new Error(
          response.status === 409
            ? "تم استخدام مفتاح الحفظ بالفعل. أعد فتح الصفحة لاسترجاع الطلب المحفوظ قبل إنشاء طلب آخر."
            : response.status === 413
              ? "المرفقات تتجاوز الحجم المسموح به."
              : "تعذر تأكيد الحفظ. لا تنشئ طلباً آخر؛ أعد المحاولة بنفس النموذج لاسترجاع الطلب إن كان محفوظاً.",
        );
      const saved = creationResultSchema.parse(payload.data);
      if (saved.kind !== kind)
        throw new Error("تعذر تأكيد هوية الطلب المحفوظ. راجع المسؤول.");
      setResult(saved);
      setFiles({});
      setValues({ status: "pending" });
      setErrors({});
      requestAnimationFrame(() => title.current?.focus());
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : "تعذر تأكيد الحفظ",
      });
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <main className={styles.page} dir="rtl">
      <header className={styles.header}>
        <div>
          <Link href={list} className={styles.back}>
            ← العودة إلى طلبات {kind === "individual" ? "الأفراد" : "المؤسسات"}
          </Link>
          <p className={styles.eyebrow}>خدمة المستفيدين</p>
          <h1>إنشاء طلب دعم {kind === "individual" ? "فردي" : "مؤسسي"}</h1>
          <p>سجّل الطلب نيابة عن المستفيد، ثم احتفظ بكود المتابعة.</p>
        </div>
        <span className={styles.badge}>إنشاء من الإدارة</span>
      </header>
      {loading ? (
        <div className={styles.card} role="status">
          جارٍ تحميل حقول الطلب الخاصة بالموقع…
        </div>
      ) : !schema ? (
        <div className={styles.card} role="alert">
          <p>{errors.form}</p>
          <button
            className={styles.secondary}
            onClick={() => {
              setLoading(true);
              setErrors({});
              setLoadAttempt((value) => value + 1);
            }}
          >
            إعادة المحاولة
          </button>
        </div>
      ) : result ? (
        <section className={`${styles.card} ${styles.success}`}>
          <span className={styles.successIcon} aria-hidden="true">
            ✓
          </span>
          <h2 ref={title} tabIndex={-1}>
            تم إنشاء الطلب بنجاح
          </h2>
          <p>كود متابعة الطلب</p>
          <strong className={styles.code} dir="ltr">
            {result.request_number}
          </strong>
          <button
            className={styles.secondary}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(result.request_number);
                setCopied(true);
              } catch {
                setErrors({
                  form: "تعذر النسخ التلقائي؛ يمكنك تحديد الكود ونسخه.",
                });
              }
            }}
          >
            {copied ? "تم نسخ الكود" : "نسخ الكود"}
          </button>
          <p>الحالة: {schema.statuses[result.status] ?? "محذوف إدارياً"}</p>
          <p role="status" className={styles.notice}>
            {mailMessages[result.mail_state]}
          </p>
          {errors.form && <p role="alert">{errors.form}</p>}
          <div className={styles.actions}>
            <Link className={styles.primary} href={`${list}/${result.id}`}>
              عرض تفاصيل الطلب
            </Link>
            <button className={styles.secondary} onClick={refreshResult}>
              تحديث حالة البريد
            </button>
            <button
              className={styles.secondary}
              onClick={() => {
                submissionKey.current = crypto.randomUUID();
                try {
                  sessionStorage.removeItem(storageKey);
                } catch {}
                setResult(null);
                setCopied(false);
                setErrors({});
                goTo(0);
              }}
            >
              إنشاء طلب آخر
            </button>
          </div>
        </section>
      ) : (
        <div className={styles.workspace}>
          <aside className={styles.sidebar}>
            <h2>خطوات الطلب</h2>
            <nav aria-label="خطوات إنشاء الطلب">
              <ol>
                {sections.map(([key, label], index) => (
                  <li key={key}>
                    <button
                      type="button"
                      aria-current={index === step ? "step" : undefined}
                      disabled={pending || index > step}
                      onClick={() => goTo(index)}
                    >
                      <span>{index + 1}</span>
                      {label}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            <p className={styles.tip}>
              نفس بيانات نموذج الموقع. البريد اختياري هنا؛ عند إضافته تُجهّز
              رسالة بكود الطلب.
            </p>
          </aside>
          <form
            onSubmit={submit}
            noValidate
            className={styles.card}
            aria-busy={pending}
          >
            <div className={styles.sectionHeading}>
              <span>
                الخطوة {step + 1} من {sections.length}
              </span>
              <h2 ref={title} tabIndex={-1}>
                {sections[step]?.[1]}
              </h2>
              <p>
                الحقول المعلّمة بـ <b aria-label="مطلوب">*</b> إلزامية. تحفظ
                البيانات عند تأكيد الإنشاء فقط.
              </p>
            </div>
            {Object.values(errors).some(Boolean) && (
              <div className={styles.errorSummary} role="alert">
                <strong>يرجى مراجعة البيانات</strong>
                {errors.form && <p>{errors.form}</p>}
                <ul>
                  {Object.entries(errors)
                    .filter(([key, value]) => key !== "form" && value)
                    .map(([key, message]) => (
                      <li key={key}>
                        <button
                          type="button"
                          disabled={
                            pending ||
                            sections.findIndex(
                              ([section]) =>
                                section ===
                                (schema.fields.find(
                                  (field) => field.name === key,
                                )?.section ?? "review"),
                            ) > step
                          }
                          onClick={() => focusError(key)}
                        >
                          {schema.fields.find((field) => field.name === key)
                            ?.label ??
                            (key === "rejection_reason"
                              ? "سبب الرفض"
                              : "الحالة")}
                          : {message}
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            )}
            <fieldset disabled={pending} className={styles.fieldset}>
              <legend className={styles.srOnly}>{sections[step]?.[1]}</legend>
              <div className={styles.grid}>
                {schema.fields
                  .filter(
                    (field) =>
                      field.section === current && fieldVisible(field, values),
                  )
                  .map((field) => {
                    const id = `create-${field.name}`;
                    const required = fieldRequired(field, values);
                    const common = {
                      id,
                      name: field.name,
                      "aria-required": required,
                      "aria-invalid": Boolean(errors[field.name]),
                      "aria-describedby": `${id}-hint${errors[field.name] ? ` ${id}-error` : ""}`,
                      className: styles.input,
                    };
                    return (
                      <div
                        className={
                          field.type === "textarea" ? styles.wide : styles.field
                        }
                        key={field.name}
                      >
                        <label htmlFor={id}>
                          {field.label}{" "}
                          {required ? (
                            <b aria-hidden="true">*</b>
                          ) : (
                            <small>اختياري</small>
                          )}
                        </label>
                        {field.type === "select" ? (
                          <select
                            {...common}
                            value={values[field.name] ?? ""}
                            onChange={(event) =>
                              update(field.name, event.target.value)
                            }
                          >
                            <option value="">اختر…</option>
                            {Object.entries(field.options ?? {}).map(
                              ([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ),
                            )}
                          </select>
                        ) : field.type === "textarea" ? (
                          <textarea
                            {...common}
                            rows={3}
                            maxLength={field.max ?? undefined}
                            value={values[field.name] ?? ""}
                            onChange={(event) =>
                              update(field.name, event.target.value)
                            }
                          />
                        ) : field.type === "file" ? (
                          <input
                            {...common}
                            type="file"
                            accept={field.accept ?? undefined}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              setFiles((previous) => {
                                const next = { ...previous };
                                if (file) next[field.name] = file;
                                else delete next[field.name];
                                return next;
                              });
                              setErrors((previous) => ({
                                ...previous,
                                [field.name]: "",
                              }));
                            }}
                          />
                        ) : (
                          <input
                            {...common}
                            type={field.type}
                            dir={
                              ["tel", "email", "number", "date"].includes(
                                field.type,
                              ) || field.name.startsWith("bank_account")
                                ? "ltr"
                                : undefined
                            }
                            maxLength={
                              field.type === "number"
                                ? undefined
                                : (field.max ?? undefined)
                            }
                            min={field.min ?? undefined}
                            max={
                              field.type === "number"
                                ? (field.max ?? undefined)
                                : undefined
                            }
                            step={
                              field.type === "number"
                                ? field.integer
                                  ? "1"
                                  : "0.01"
                                : undefined
                            }
                            value={values[field.name] ?? ""}
                            onChange={(event) =>
                              update(field.name, event.target.value)
                            }
                          />
                        )}
                        <small id={`${id}-hint`} className={styles.hint}>
                          {field.name === "email"
                            ? deliveryEnabled
                              ? "يُستخدم لإرسال كود الطلب إلى المستفيد. اتركه فارغاً إن لم يتوفر."
                              : "يُحفظ للتواصل؛ إرسال البريد غير مفعّل حالياً."
                            : field.type === "file"
                              ? `${files[field.name] ? `الملف المختار: ${files[field.name]?.name} · ` : ""}${field.accept ?? ""} · حد الملف ${Math.round((field.max ?? 5120) / 1024)} MB${field.pdf_max_kb ? " (PDF أكبر ضمن حد الطلب الإجمالي)" : ""}`
                              : field.type === "tel"
                                ? (schema.phone_hint ?? "")
                                : ""}
                        </small>
                        {errors[field.name] && (
                          <small id={`${id}-error`} className={styles.error}>
                            {errors[field.name]}
                          </small>
                        )}
                      </div>
                    );
                  })}
                {current === "review" && (
                  <>
                    <div className={styles.wide}>
                      <label htmlFor="create-status">
                        حالة الطلب <b>*</b>
                      </label>
                      <select
                        className={styles.input}
                        id="create-status"
                        aria-invalid={Boolean(errors.status)}
                        aria-describedby={
                          errors.status ? "create-status-error" : undefined
                        }
                        value={values.status}
                        onChange={(event) =>
                          update("status", event.target.value)
                        }
                      >
                        {Object.entries(schema.statuses).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {errors.status && (
                        <small
                          id="create-status-error"
                          className={styles.error}
                        >
                          {errors.status}
                        </small>
                      )}
                      <small className={styles.hint}>
                        الحالة يحددها المشرف. إنشاء الطلب وإرسال الكود لا
                        يغيّرانها تلقائياً.
                      </small>
                    </div>
                    {values.status === "rejected" && (
                      <div className={styles.wide}>
                        <label htmlFor="create-rejection_reason">
                          سبب الرفض <b>*</b>
                        </label>
                        <textarea
                          className={styles.input}
                          id="create-rejection_reason"
                          value={values.rejection_reason ?? ""}
                          maxLength={5000}
                          onChange={(event) =>
                            update("rejection_reason", event.target.value)
                          }
                          aria-required="true"
                          aria-invalid={Boolean(errors.rejection_reason)}
                          aria-describedby={
                            errors.rejection_reason
                              ? "create-rejection_reason-error"
                              : undefined
                          }
                        />
                        {errors.rejection_reason && (
                          <small
                            id="create-rejection_reason-error"
                            className={styles.error}
                          >
                            {errors.rejection_reason}
                          </small>
                        )}
                        <small className={styles.hint}>
                          يظهر السبب للمستفيد وفق مسار التحقق الحالي، ويُذكر في
                          رسالة التسجيل.
                        </small>
                      </div>
                    )}
                    <div className={styles.wide}>
                      <label htmlFor="create-admin_response_message">
                        رسالة للمستفيد <small>اختياري</small>
                      </label>
                      <textarea
                        className={styles.input}
                        id="create-admin_response_message"
                        aria-invalid={Boolean(errors.admin_response_message)}
                        aria-describedby={
                          errors.admin_response_message
                            ? "create-admin_response_message-error"
                            : undefined
                        }
                        value={values.admin_response_message ?? ""}
                        maxLength={5000}
                        onChange={(event) =>
                          update("admin_response_message", event.target.value)
                        }
                      />
                      {errors.admin_response_message && (
                        <small
                          id="create-admin_response_message-error"
                          className={styles.error}
                        >
                          {errors.admin_response_message}
                        </small>
                      )}
                      <small className={styles.hint}>
                        تظهر للمستفيد في رسالة التسجيل ومسار المتابعة.
                      </small>
                    </div>
                    <div className={`${styles.wide} ${styles.review}`}>
                      <h3>ملخص قبل الحفظ</h3>
                      <dl>
                        {schema.fields
                          .filter(
                            (field) =>
                              fieldVisible(field, values) &&
                              (values[field.name] || files[field.name]),
                          )
                          .map((field) => (
                            <div key={field.name}>
                              <dt>{field.label}</dt>
                              <dd>
                                {files[field.name]?.name ??
                                  field.options?.[values[field.name] ?? ""] ??
                                  values[field.name]}{" "}
                                <button
                                  type="button"
                                  onClick={() => focusError(field.name)}
                                >
                                  تعديل
                                </button>
                              </dd>
                            </div>
                          ))}
                      </dl>
                    </div>
                  </>
                )}
              </div>
            </fieldset>
            {current === "files" && (
              <p className={styles.notice}>
                حد المرفقات الإجمالي داخل لوحة الإدارة: 100 MB للطلب. تبقى
                الملفات المختارة محفوظة أثناء الانتقال بين الخطوات.
              </p>
            )}
            <footer className={styles.footer}>
              <span>
                {current === "review"
                  ? deliveryEnabled
                    ? "سيظهر الكود فور الحفظ، وإرسال البريد يتم بشكل منفصل."
                    : "سيظهر الكود فور الحفظ؛ إرسال البريد غير مفعّل حالياً."
                  : "لم يُحفظ الطلب بعد"}
              </span>
              <div className={styles.actions}>
                {step > 0 && (
                  <button
                    type="button"
                    className={styles.secondary}
                    disabled={pending}
                    onClick={() => goTo(step - 1)}
                  >
                    السابق
                  </button>
                )}
                <button
                  type="submit"
                  disabled={pending}
                  className={styles.primary}
                >
                  {saving
                    ? "جارٍ حفظ الطلب…"
                    : current === "review"
                      ? "تأكيد إنشاء الطلب"
                      : "التالي"}
                </button>
              </div>
            </footer>
          </form>
        </div>
      )}
    </main>
  );
}
