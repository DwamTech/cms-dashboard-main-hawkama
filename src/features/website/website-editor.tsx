"use client";

import { mediaPreviewUrl } from "@/features/publication-media/preview-url";


import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/shared/components/ui";
import styles from "./website-editor.module.css";

type Field = {
  id: string;
  source: string;
  value: string;
  label?: string;
  group: string;
  kind: string;
};
type Configuration = { fields: Field[]; version: string };
function editableConfiguration(config: Configuration): Configuration {
  return { ...config, fields: config.fields.filter(field => field.group !== "العمل التطوعي") };
}
async function api<T>(
  method = "GET",
  body?: object | FormData,
  asset = false,
): Promise<T> {
  const response = await fetch(`/api/website${asset ? "/assets" : ""}`, {
    method,
    cache: "no-store",
    headers:
      body && !(body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {},
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : null,
  });
  const payload = await response.json();
  if (!response.ok || !payload.success)
    throw new Error(
      response.status === 409
        ? "تم تعديل المحتوى في جلسة أخرى. أعد تحميل الصفحة قبل الحفظ."
        : payload.error?.message || "تعذر إتمام العملية.",
    );
  return payload.data.data;
}

export function WebsiteEditor({ initialGroup }: { initialGroup?: string }) {
  const [config, setConfig] = useState<Configuration | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [group, setGroup] = useState(initialGroup || "كل المحتوى");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    api<Configuration>()
      .then((result) => {
        if (active) {
          setConfig(editableConfiguration(result));
          setValues(
            Object.fromEntries(
              result.fields.map((field) => [field.id, field.value]),
            ),
          );
          setError("");
        }
      })
      .catch((reason) => {
        if (active) setError(reason.message);
      });
    return () => {
      active = false;
    };
  }, [reload]);
  const dirty =
    config?.fields.filter((field) => values[field.id] !== field.value) || [];
  useEffect(() => {
    if (!dirty.length) return;
    const beforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeLeave);
    return () => window.removeEventListener("beforeunload", beforeLeave);
  }, [dirty.length]);
  async function save() {
    if (!config || busy || uploading) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await api<Configuration>("PUT", {
        version: config.version,
        changes: dirty.map((field) => ({
          id: field.id,
          value: values[field.id],
        })),
      });
      setConfig(editableConfiguration(result));
      setValues(
        Object.fromEntries(
          result.fields.map((field) => [field.id, field.value]),
        ),
      );
      setMessage(
        "تم الحفظ. يظهر التعديل بالموقع عند فتح الصفحة، وتتحدث الصفحة المفتوحة تلقائيًا خلال 15 ثانية.",
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر الحفظ.");
    } finally {
      setBusy(false);
    }
  }
  async function upload(id: string, file?: File) {
    if (!file) return;
    setUploading(id);
    setError("");
    try {
      if (file.size > 70 * 1024 * 1024)
        throw new Error("الحد الأقصى للملف 70 ميجابايت.");
      const body = new FormData();
      body.set("file", file);
      const result = await api<{ url: string }>("POST", body, true);
      setValues((previous) => ({ ...previous, [id]: result.url }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر رفع الملف.");
    } finally {
      setUploading(null);
    }
  }
  const groups = [
    "كل المحتوى",
    ...new Set(config?.fields.map((field) => field.group) || []),
  ];
  const fields =
    config?.fields.filter(
      (field) =>
        (group === "كل المحتوى" || field.group === group) &&
        `${field.label || ""} ${field.source} ${values[field.id]}`.includes(
          search,
        ),
    ) || [];
  return (
    <main className={styles.page} dir="rtl">
      <header className={styles.header}>
        <div>
          <p>جمعية المعالم السياحية</p>
          <h1>محتوى الموقع</h1>
          <p>
            عدّل النصوص والصور والفيديوهات والروابط مع الحفاظ على تصميم الصفحات.
          </p>
        </div>
        <Button
          onClick={() => void save()}
          disabled={!dirty.length || busy || !!uploading}
        >
          {busy
            ? "جارٍ الحفظ…"
            : `حفظ التعديلات${dirty.length ? ` (${dirty.length})` : ""}`}
        </Button>
      </header>
      <nav className={styles.modules} aria-label="إدارة المحتوى">
        <Link href="/dashboard/articles">الأخبار</Link>
        <Link href="/dashboard/programs">البرامج والأنشطة</Link>
        <Link href="/dashboard/gallery-media">صور السلايدر</Link>
        <Link href="/dashboard/visuals">المرئيات</Link>
        <Link href="/dashboard/library">الكتب والإصدارات</Link>
        <Link href="/dashboard/governance">الحوكمة</Link>
        <Link href="/dashboard/volunteer-resources">وحدة العمل التطوعي</Link>
      </nav>
      {message && (
        <p className={styles.success} role="status">
          {message}
        </p>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
          {!config && (
            <button onClick={() => setReload((value) => value + 1)}>
              إعادة المحاولة
            </button>
          )}
        </p>
      )}
      {!config ? (
        <p role="status">جارٍ تحميل محتوى الموقع…</p>
      ) : (
        <>
          <div className={styles.workspace}>
            <aside className={styles.sidebar}>
              <p className={styles.sidebarTitle}>أقسام المحتوى</p>
              <p className={styles.sidebarHint}>
                اختَر القسم الذي ترغب في تعديله
              </p>
              <nav
                className={styles.sectionNav}
                aria-label="تصفية أقسام المحتوى"
              >
                {groups.map((name) => (
                  <button
                    key={name}
                    aria-pressed={group === name}
                    onClick={() => {
                      setGroup(name);
                      setSearch("");
                    }}
                  >
                    <span>{name}</span>
                    <small>
                      {name === "كل المحتوى"
                        ? config.fields.length
                        : config.fields.filter((field) => field.group === name)
                            .length}
                    </small>
                  </button>
                ))}
              </nav>
            </aside>
            <div className={styles.editor}>
              <div className={styles.editorHead}>
                <div>
                  <h2>{group}</h2>
                  <p>{fields.length} عنصر قابل للتعديل</p>
                </div>
                <label className={styles.search}>
                  <span>بحث داخل القسم</span>
                  <input
                    type="search"
                    placeholder="ابحث عن نص أو صورة أو رابط…"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>
              </div>
              {!fields.length && (
                <div className={styles.empty}>
                  <strong>لا توجد نتائج مطابقة</strong>
                  <p>جرّب كلمة أخرى أو اختر قسمًا مختلفًا.</p>
                </div>
              )}
              <div className={styles.fields}>
                {fields.map((field) => (
                  <section
                    className={`${styles.field} ${field.kind === "media" ? styles.mediaField : ""} ${field.kind === "text" && field.value.length > 150 ? styles.wide : ""} ${values[field.id] !== field.value ? styles.changed : ""}`}
                    key={field.id}
                  >
                    <div className={styles.fieldMeta}>
                      <span>{field.group}</span>
                      <span>
                        {(
                          {
                            text: "نص",
                            media: "ملف وسائط",
                            number: "إحصائية",
                            map: "خريطة",
                            link: "رابط",
                          } as Record<string, string>
                        )[field.kind] || field.kind}
                      </span>
                      {values[field.id] !== field.value && <b>معدّل</b>}
                    </div>
                    <label htmlFor={field.id}>
                      {field.label ||
                        (field.kind === "media"
                          ? `صورة / فيديو: ${field.source.split("/").at(-1)}`
                          : field.kind === "map"
                            ? "رابط الخريطة"
                            : field.kind === "link"
                              ? "الرابط"
                              : field.source.slice(0, 100))}
                    </label>
                    {field.kind === "text" ? (
                      <textarea
                        id={field.id}
                        rows={field.value.length > 150 ? 5 : 2}
                        value={values[field.id] || ""}
                        disabled={busy}
                        onChange={(event) =>
                          setValues((previous) => ({
                            ...previous,
                            [field.id]: event.target.value,
                          }))
                        }
                      />
                    ) : (
                      <input
                        id={field.id}
                        type={field.kind === "number" ? "number" : "text"}
                        min={field.kind === "number" ? 0 : undefined}
                        value={values[field.id] || ""}
                        disabled={busy}
                        dir={field.kind === "number" ? undefined : "ltr"}
                        onChange={(event) =>
                          setValues((previous) => ({
                            ...previous,
                            [field.id]: event.target.value,
                          }))
                        }
                      />
                    )}
                    {field.kind === "media" && (
                      <>
                        <div className={styles.mediaPreview}>
                          {/\.(png|jpe?g|webp|gif)(\?|$)/i.test(
                            values[field.id] || "",
                          ) ? (
                            <img
                              className={styles.preview}
                              src={mediaPreviewUrl(values[field.id])}
                              alt="معاينة الملف"
                              loading="lazy"
                            />
                          ) : /\.(mp4|m4v|mov)(\?|$)/i.test(
                              values[field.id] || "",
                            ) ? (
                            <video
                              className={styles.preview}
                              src={mediaPreviewUrl(values[field.id])}
                              controls
                              preload="metadata"
                            />
                          ) : (
                            <span>
                              {values[field.id]
                                ? "ملف مرفق"
                                : "لم يُضف ملف بعد"}
                            </span>
                          )}
                        </div>
                        <label className={styles.upload}>
                          استبدال الملف
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.m4v,.mov,.pdf"
                            disabled={!!uploading || busy}
                            onChange={(event) =>
                              void upload(field.id, event.target.files?.[0])
                            }
                          />
                        </label>
                        {uploading === field.id && (
                          <p role="status">جارٍ رفع الملف…</p>
                        )}
                      </>
                    )}
                  </section>
                ))}
              </div>
            </div>
          </div>
          <footer className={styles.saveBar}>
            <div>
              <strong>
                {dirty.length
                  ? `${dirty.length} تعديل بانتظار الحفظ`
                  : "المحتوى محدّث"}
              </strong>
              <p>
                {uploading
                  ? "انتظر اكتمال رفع الملف قبل الحفظ"
                  : "تُطبّق التعديلات على الموقع بعد حفظها"}
              </p>
            </div>
            <Button
              onClick={() => void save()}
              disabled={!dirty.length || busy || !!uploading}
            >
              {busy ? "جارٍ الحفظ…" : "حفظ التعديلات"}
            </Button>
          </footer>
        </>
      )}
    </main>
  );
}
