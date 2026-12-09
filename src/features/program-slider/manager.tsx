"use client";
import { displayDigits, withDisplayDigits } from "@/shared/lib/arabic-format";

import { mediaPreviewUrl } from "@/features/publication-media/preview-url";


/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { Button, ConfirmDialog } from "@/shared/components/ui";
import styles from "./manager.module.css";

type Image = {
  id: number;
  title: string;
  image: string;
  is_published: boolean;
  link?: string | null;
};

function ImageIcon({ upload = false }: { upload?: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {upload ? (
        <>
          <path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
        </>
      ) : (
        <>
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <circle cx="8" cy="8" r="1.5" />
          <path d="m3 17 6-6 4 4 3-3 5 5" />
        </>
      )}
    </svg>
  );
}

function FilePreview({
  file,
  disabled,
  onRemove,
}: {
  file: File;
  disabled: boolean;
  onRemove: () => void;
}) {
  const preview = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (preview.current) preview.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <li className={styles.queuedFile}>
      <img ref={preview} alt={file.name} />
      <div>
        <strong title={file.name}>{file.name}</strong>
        <span>
          {(file.size / 1024 / 1024).toLocaleString(withDisplayDigits("ar-EG"), {
            maximumFractionDigits: 2,
          })}{" "}
          ميجابايت
        </span>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onRemove}
        aria-label={`إزالة ${file.name}`}
      >
        ×
      </button>
    </li>
  );
}
async function api<T>(id = "", options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/program-slider${id ? `/${id}` : ""}`, {
    ...options,
    cache: "no-store",
  });
  const payload = await response.json();
  if (!response.ok || !payload.success)
    throw new Error(
      payload.error?.message || "تعذّر إتمام العملية. حاول مرة أخرى.",
    );
  return payload.data.data;
}

export function ProgramSliderManager() {
  const [images, setImages] = useState<Image[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [published, setPublished] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [target, setTarget] = useState<Image | null>(null);
  const [linkTarget, setLinkTarget] = useState<Image | null>(null);
  const [linkValue, setLinkValue] = useState("");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  function addFiles(selected: File[]) {
    const invalid = selected.find(
      (file) =>
        !/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type) ||
        file.size > 20 * 1024 * 1024,
    );
    if (invalid) {
      setError(displayDigits(`الصورة «${invalid.name}» غير مدعومة أو تتجاوز ٢٠ ميجابايت.`));
      return;
    }
    setFiles((current) => {
      const known = new Set(
        current.map((file) => `${file.name}:${file.size}:${file.lastModified}`),
      );
      return [
        ...current,
        ...selected.filter((file) => {
          const key = `${file.name}:${file.size}:${file.lastModified}`;
          if (known.has(key)) return false;
          known.add(key);
          return true;
        }),
      ];
    });
    setError("");
    setNotice("");
  }
  async function refresh() {
    setImages(await api<Image[]>());
  }
  useEffect(() => {
    let active = true;
    api<Image[]>()
      .then((data) => {
        if (active) setImages(data);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    return () => {
      active = false;
    };
  }, []);
  async function upload() {
    setBusy(true);
    setError("");
    setNotice("");
    setProgress(0);
    let uploaded = 0;
    try {
      for (const file of files) {
        if (
          !/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type) ||
          file.size > 20 * 1024 * 1024
        )
          throw new Error(
            displayDigits(`الصورة «${file.name}» غير مدعومة أو تتجاوز ٢٠ ميجابايت.`),
          );
        const body = new FormData();
        body.append("images[]", file);
        body.append("is_published", published ? "1" : "0");
        await api("", { method: "POST", body });
        uploaded++;
        setProgress(uploaded);
      }
      setNotice(published ? "تم نشر الصور في سلايدر البرامج." : "تم حفظ الصور كمسودة.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر رفع الصور.");
    } finally {
      setFiles((current) => current.slice(uploaded));
      if (input.current) input.current.value = "";
      await refresh().catch(() =>
        setError("تعذّر تحديث قائمة الصور. أعد تحميل الصفحة."),
      );
      setBusy(false);
    }
  }
  async function mutate(image: Image, remove: boolean) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(
        String(image.id),
        remove
          ? { method: "DELETE" }
          : {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ is_published: !image.is_published }),
            },
      );
      setTarget(null);
      await refresh();
      setNotice(
        remove ? "تم حذف الصورة من السلايدر." : "تم تحديث حالة نشر الصورة.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر الحفظ.");
    } finally {
      setBusy(false);
    }
  }
  async function saveLink() {
    if (!linkTarget) return;
    const value = linkValue.trim();
    if (value) {
      try {
        if (!["https:", "http:"].includes(new URL(value).protocol))
          throw new Error();
      } catch {
        setError("أدخل رابطًا صحيحًا يبدأ بـ https:// أو http://.");
        return;
      }
    }
    setBusy(true);
    setError("");
    try {
      await api(String(linkTarget.id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link: value || null }),
      });
      await refresh();
      setLinkTarget(null);
      setNotice("تم حفظ رابط الصورة.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "تعذّر حفظ الرابط.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.stack}>
      <section
        className={styles.upload}
        aria-labelledby="program-images-upload"
      >
        <div className={styles.uploadHeading}>
          <span className={styles.headingIcon}>
            <ImageIcon />
          </span>
          <div>
            <span className={styles.eyebrow}>معرض البرامج والأنشطة</span>
            <h2 id="program-images-upload">أضيفي صورًا تحكي التجربة</h2>
            <p>ارفعي صور الجولات لتظهر مباشرة في سلايدر الصفحة الرئيسية.</p>
          </div>
          <span className={styles.uploadBadge}>صور فقط</span>
        </div>
        <div
          className={`${styles.dropzone} ${dragging ? styles.dragging : ""} ${busy ? styles.disabled : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            if (!busy) setDragging(true);
          }}
          onDragLeave={(event) => {
            if (
              !event.currentTarget.contains(event.relatedTarget as Node | null)
            )
              setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!busy) addFiles(Array.from(event.dataTransfer.files));
          }}
        >
          <input
            ref={input}
            id="program-slider-files"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            disabled={busy}
            className={styles.fileInput}
            aria-label="اختيار صور سلايدر البرامج"
            onChange={(event) => {
              addFiles(Array.from(event.currentTarget.files ?? []));
              event.currentTarget.value = "";
            }}
          />
          <span className={styles.dropIcon}>
            <ImageIcon upload />
          </span>
          <strong>اسحبي الصور هنا، أو اضغطي لاختيارها</strong>
          <span className={styles.dropHint}>
            يمكنك اختيار أكثر من صورة في المرة الواحدة
          </span>
          <span className={styles.chooseButton}>
            اختيار الصور <span aria-hidden="true">＋</span>
          </span>
          <span className={styles.formats}>
            JPG · PNG · WebP · GIF · AVIF <span>{displayDigits("حتى ٢٠ ميجابايت للصورة")}</span>
          </span>
        </div>
        {files.length > 0 && (
          <div className={styles.queue}>
            <div className={styles.queueHeading}>
              <strong>
                جاهزة للرفع <span>{files.length.toLocaleString(withDisplayDigits("ar-EG"))}</span>
              </strong>
              <button
                type="button"
                disabled={busy}
                onClick={() => setFiles([])}
              >
                إزالة الكل
              </button>
            </div>
            <ul className={styles.queueList}>
              {files.map((file, index) => (
                <FilePreview
                  key={`${file.name}-${file.size}-${file.lastModified}`}
                  file={file}
                  disabled={busy}
                  onRemove={() =>
                    setFiles((current) =>
                      current.filter((_, position) => position !== index),
                    )
                  }
                />
              ))}
            </ul>
          </div>
        )}
        <div className={styles.uploadFooter}>
          <label>
            <input
              type="checkbox"
              checked={published}
              disabled={busy}
              onChange={(event) => setPublished(event.target.checked)}
            />{" "}
            النشر عند الحفظ
          </label>
          <Button
            disabled={busy || !files.length}
            loading={busy}
            onClick={() => void upload()}
          >
            {published ? "رفع ونشر الصور" : "حفظ الصور كمسودة"}{files.length ? ` (${files.length})` : ""}
          </Button>
        </div>
        {busy && files.length > 0 && (
          <div className={styles.progress} role="status">
            <span>
              جارٍ رفع الصور… {progress} / {files.length}
            </span>
            <progress
              value={progress}
              max={files.length}
              aria-label="تقدم رفع الصور"
            />
          </div>
        )}
      </section>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setError("");
              void refresh().catch((e) => setError(e.message));
            }}
          >
            إعادة المحاولة
          </button>
        </p>
      )}
      {notice && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}
      {loading ? (
        <p role="status">جارٍ تحميل الصور…</p>
      ) : (
        <>
          <div className={styles.galleryHeading}>
            <div>
              <span className={styles.eyebrow}>المحتوى الحالي</span>
              <h2>
                صور سلايدر البرامج{" "}
                <span>{images.length.toLocaleString(withDisplayDigits("ar-EG"))}</span>
              </h2>
            </div>
            <span className={styles.publishedCount}>
              <i />
              {images
                .filter((image) => image.is_published)
                .length.toLocaleString(withDisplayDigits("ar-EG"))}{" "}
              صور منشورة
            </span>
          </div>
          {!images.length && (
            <div className={styles.empty}>
              <ImageIcon />
              <strong>السلايدر جاهز لصورك</strong>
              <p>ابدئي برفع صور الجولات من المنطقة أعلاه.</p>
            </div>
          )}
          <div className={styles.grid}>
            {images.map((image) => (
              <article key={image.id} className={styles.card}>
                <span
                  className={`${styles.status} ${!image.is_published ? styles.hiddenStatus : ""}`}
                >
                  {image.is_published ? "منشورة" : "مسودة"}
                </span>
                <a
                  href={mediaPreviewUrl(image.image)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`معاينة ${image.title}`}
                >
                  <img src={mediaPreviewUrl(image.image)} alt={image.title} loading="lazy" />
                  <span className={styles.previewLabel}>معاينة الصورة ↗</span>
                </a>
                <div className={styles.details}>
                  <strong>{image.title}</strong>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => {
                      setLinkTarget(image);
                      setLinkValue(image.link ?? "");
                    }}
                  >
                    {image.link ? "تعديل رابط الصورة" : "إضافة رابط للصورة"}
                  </Button>
                  <div className={styles.actions}>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void mutate(image, false)}
                    >
                      {image.is_published ? "إخفاء" : "نشر"}
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => setTarget(image)}
                    >
                      حذف الصورة
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      <ConfirmDialog
        open={Boolean(linkTarget)}
        title="رابط الصورة (اختياري)"
        confirmLabel="حفظ الرابط"
        confirmLoading={busy}
        onOpenChange={(open) => {
          if (!open && !busy) setLinkTarget(null);
        }}
        onConfirm={() => {
          if (!busy) void saveLink();
        }}
      >
        <label>
          الرابط الذي يُفتح عند الضغط على الصورة
          <input
            className="ui-input"
            type="url"
            dir="ltr"
            maxLength={2048}
            value={linkValue}
            placeholder="https://example.com"
            onChange={(event) => setLinkValue(event.target.value)}
          />
        </label>
        <p>اتركيه فارغًا لتكبير الصورة بدل فتح رابط.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={Boolean(target)}
        title="حذف صورة السلايدر"
        confirmLabel="حذف الصورة"
        destructive
        confirmLoading={busy}
        onOpenChange={(open) => {
          if (!open && !busy) setTarget(null);
        }}
        onConfirm={() => {
          if (target && !busy) void mutate(target, true);
        }}
      >
        سيتم إزالة الصورة من السلايدر. هل تريدين المتابعة؟
      </ConfirmDialog>
    </div>
  );
}
