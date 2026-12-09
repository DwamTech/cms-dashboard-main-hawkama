"use client";
import { displayDigits } from "@/shared/lib/arabic-format";

import { mediaPreviewUrl } from "@/features/publication-media/preview-url";


/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "./manager.module.css";

type Item = {
  id: number;
  title: string;
  image: string;
  url: string;
  is_published: boolean;
};
type Configuration = { items: Item[]; version: string };
const empty = { title: "", image: "", url: "", is_published: true };
function ImagePreview({ file, src }: { file: File | null; src: string }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={image} src={mediaPreviewUrl(src) || undefined} alt="معاينة الصورة" />;
}
async function api<T>(
  path: string,
  method = "GET",
  body?: object | FormData,
): Promise<T> {
  const response = await fetch(path, {
    method,
    cache: "no-store",
    headers:
      body && !(body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {},
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : null,
  });
  const result = await response.json();
  if (!response.ok || !result.success)
    throw new Error(
      response.status === 409
        ? "تم تعديل الصفحة من جلسة أخرى. أعيدي تحميل الصفحة قبل الحفظ."
        : result.error?.message || "تعذّر إتمام العملية. حاولي مرة أخرى.",
    );
  return result.data.data;
}

export function VolunteerResourcesManager() {
  const [config, setConfig] = useState<Configuration | null>(null);
  const [draft, setDraft] = useState<Item | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    api<Configuration>("/api/volunteer-resources")
      .then((value) => {
        if (active) {
          setConfig(value);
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
  async function persist(items: Item[]) {
    const updated = await api<Configuration>(
      "/api/volunteer-resources",
      "PUT",
      { version: config!.version, items },
    );
    setConfig(updated);
    setMessage("تم حفظ التغييرات ونشرها في الموقع.");
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft || !config || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      let image = draft.image;
      if (file) {
        const body = new FormData();
        body.set("file", file);
        image = (
          await api<{ url: string }>("/api/website/assets", "POST", body)
        ).url;
      }
      const item = { ...draft, image };
      const exists = config.items.some((value) => value.id === item.id);
      await persist(
        exists
          ? config.items.map((value) => (value.id === item.id ? item : value))
          : [...config.items, item],
      );
      setDraft(null);
      setFile(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذّر الحفظ.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(item: Item) {
    if (
      !config ||
      busy ||
      !window.confirm(`حذف البطاقة «${item.title || "بدون عنوان"}» من الصفحة؟`)
    )
      return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await persist(config.items.filter((value) => value.id !== item.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذّر الحذف.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <span>إدارة صفحات الموقع</span>
          <h1>وحدة العمل التطوعي</h1>
          <p>
            أضيفي صور ومستندات الوحدة، وعدّلي عناوين البطاقات وروابطها وظهورها
            في الموقع.
          </p>
        </div>
        <button
          className="ui-button ui-button--primary"
          disabled={!config || busy}
          onClick={() => {
            setDraft({
              ...empty,
              id: Math.max(0, ...config!.items.map((item) => item.id)) + 1,
            });
            setFile(null);
            setError("");
            setMessage("");
          }}
        >
          + إضافة بطاقة
        </button>
      </header>
      {error && (
        <div role="alert" className={styles.error}>
          {error}{" "}
          <button
            className="ui-button ui-button--secondary"
            disabled={busy}
            onClick={() => setReload((value) => value + 1)}
          >
            إعادة تحميل البيانات
          </button>
        </div>
      )}
      {message && (
        <p role="status" className={styles.notice}>
          {message}
        </p>
      )}
      {draft && (
        <form className={styles.editor} onSubmit={save}>
          <h2>
            {config?.items.some((item) => item.id === draft.id)
              ? "تعديل البطاقة"
              : "بطاقة جديدة"}
          </h2>
          <fieldset disabled={busy} className={styles.fields}>
            <label className={styles.upload}>
              <span>صورة البطاقة</span>
              {(file || draft.image) && (
                <ImagePreview
                  key={`${draft.id}:${file?.name || ""}`}
                  file={file}
                  src={draft.image}
                />
              )}
              <input
                key={draft.id}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => {
                  const selected = event.target.files?.[0] ?? null;
                  if (
                    selected &&
                    (selected.size > 20 * 1024 * 1024 ||
                      !/^image\/(jpeg|png|webp|gif)$/.test(selected.type))
                  ) {
                    setError(
                      displayDigits("اختاري صورة JPG أو PNG أو WebP أو GIF بحجم لا يتجاوز ٢٠ ميجابايت."),
                    );
                    event.target.value = "";
                    return;
                  }
                  setFile(selected);
                }}
              />
              <small>
                اختاري صورة لعرضها في الصفحة. العنوان والرابط اختياريان.
              </small>
            </label>
            <div className={styles.details}>
              <label>
                العنوان أسفل الصورة
                <input
                  className="ui-input"
                  maxLength={255}
                  value={draft.title}
                  onChange={(event) =>
                    setDraft({ ...draft, title: event.target.value })
                  }
                />
              </label>
              <label>
                رابط الصورة أو الملف
                <input
                  className="ui-input"
                  dir="ltr"
                  value={draft.image}
                  maxLength={2048}
                  onChange={(event) =>
                    setDraft({ ...draft, image: event.target.value })
                  }
                  placeholder="https://…"
                />
              </label>
              <label>
                رابط عند الضغط على البطاقة (اختياري)
                <input
                  className="ui-input"
                  dir="ltr"
                  maxLength={2048}
                  value={draft.url}
                  onChange={(event) =>
                    setDraft({ ...draft, url: event.target.value })
                  }
                  placeholder="https://…"
                />
              </label>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={draft.is_published}
                  onChange={(event) =>
                    setDraft({ ...draft, is_published: event.target.checked })
                  }
                />
                إظهار البطاقة في الموقع
              </label>
            </div>
          </fieldset>
          <div className={styles.actions}>
            <button className="ui-button ui-button--primary" disabled={busy}>
              {busy ? "جارٍ الحفظ…" : "حفظ البطاقة"}
            </button>
            <button
              type="button"
              className="ui-button ui-button--secondary"
              disabled={busy}
              onClick={() => {
                setDraft(null);
                setFile(null);
              }}
            >
              إلغاء
            </button>
          </div>
        </form>
      )}
      <section
        className={styles.content}
        aria-label="بطاقات وحدة العمل التطوعي"
      >
        <div className={styles.tableHeading}>
          <h2>محتوى الصفحة</h2>
          <span>{config?.items.length ?? 0} بطاقات</span>
        </div>
        {!config ? (
          <p role="status">جارٍ تحميل البيانات…</p>
        ) : !config.items.length ? (
          <p>لا توجد بطاقات. أضيفي أول بطاقة لعرضها في الموقع.</p>
        ) : (
          <div className={`${styles.tableWrap} ui-responsive-table-wrap`}>
            <table className="ui-responsive-table">
              <thead>
                <tr>
                  <th>الصورة</th>
                  <th>العنوان</th>
                  <th>الرابط</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {config.items.map((item) => (
                  <tr key={item.id}>
                    <td data-label="الصورة">
                      {item.image ? (
                        <img
                          className={styles.thumbnail}
                          src={item.image}
                          alt={item.title}
                        />
                      ) : (
                        <span className={styles.noImage}>بدون صورة</span>
                      )}
                    </td>
                    <td data-label="العنوان">{item.title || "بدون عنوان"}</td>
                    <td data-label="الرابط">
                      {item.url ? (
                        <a
                          href={mediaPreviewUrl(item.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          فتح الرابط ↗
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td data-label="الحالة">
                      <span className={styles.status}>
                        {item.is_published && item.image
                          ? "منشورة"
                          : "غير ظاهرة"}
                      </span>
                    </td>
                    <td data-label="إجراءات">
                      <div className={styles.actions}>
                        <button
                          className="ui-button ui-button--secondary"
                          disabled={busy}
                          onClick={() => {
                            setDraft({ ...item });
                            setFile(null);
                            setError("");
                            setMessage("");
                          }}
                        >
                          تعديل
                        </button>
                        <button
                          className="ui-button ui-button--danger"
                          disabled={busy}
                          onClick={() => void remove(item)}
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
