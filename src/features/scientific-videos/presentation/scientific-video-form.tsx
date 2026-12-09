"use client";
import { displayDigits } from "@/shared/lib/arabic-format";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Select } from "@/shared/components/ui";
import {
  createScientificVideo,
  updateScientificVideo,
} from "../application/scientific-videos.client";
import {
  emptyScientificVideoForm,
  itemToScientificVideoForm,
  scientificVideoStatus,
  validateScientificVideoForm,
  type ScientificVideoFormFiles,
  type ScientificVideoFormValues,
  type ScientificVideoItem,
  type ScientificVideoOptions,
  type ScientificVideoSourceType,
  type ScientificVideoStatus,
} from "../domain/scientific-videos";
import styles from "./scientific-videos.module.css";

function Field({
  label,
  error,
  hint,
  wide,
  children,
}: {
  label: string;
  error?: string[] | undefined;
  hint?: string | undefined;
  wide?: boolean | undefined;
  children: ReactNode;
}) {
  return (
    <label className={wide ? styles.wide : undefined}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
      {error?.[0] && <em role="alert">{error[0]}</em>}
    </label>
  );
}

function withoutVideo(
  current: ScientificVideoFormFiles,
): ScientificVideoFormFiles {
  const next = { ...current };
  delete next.video;
  return next;
}

function withoutThumbnail(
  current: ScientificVideoFormFiles,
): ScientificVideoFormFiles {
  const next = { ...current };
  delete next.thumbnail;
  return next;
}

export function ScientificVideoForm({
  options,
  initial,
  optionsWarning,
}: {
  options: ScientificVideoOptions;
  initial?: ScientificVideoItem;
  optionsWarning?: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState<ScientificVideoFormValues>(() =>
    initial
      ? itemToScientificVideoForm(initial)
      : {
          ...emptyScientificVideoForm,
          category:
            options.categories[0]?.value ?? emptyScientificVideoForm.category,
          ...(options.series ? { series_id: "", series_order: "0" } : {}),
        },
  );
  const [files, setFiles] = useState<ScientificVideoFormFiles>({});
  const [mode, setMode] = useState<ScientificVideoStatus>(() =>
    initial ? scientificVideoStatus(initial) : "published",
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState<string | undefined>(undefined);
  const previewRef = useRef<string | undefined>(undefined);

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );
  function setField<K extends keyof ScientificVideoFormValues>(
    field: K,
    value: ScientificVideoFormValues[K],
  ) {
    setValues((current) => ({
      ...current, [field]: value,
      ...(field === "series_id" && current.series_order === undefined ? { series_order: "0" } : {}),
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }
  function setThumbnail(file?: File) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = file ? URL.createObjectURL(file) : undefined;
    previewRef.current = url;
    setPreview(url);
    setFiles((current) => {
      const rest = withoutThumbnail(current);
      return file
        ? { ...rest, thumbnail: file, removeThumbnail: false }
        : { ...rest, removeThumbnail: false };
    });
  }
  function changeSource(source: ScientificVideoSourceType) {
    setField("source_type", source);
    if (source !== "file") setFiles((current) => withoutVideo(current));
    if (source === "embed") setField("download_allowed", false);
  }
  function changeMode(next: ScientificVideoStatus) {
    setMode(next);
    if (next === "draft")
      setValues((current) => ({
        ...current,
        is_published: false,
        published_at: "",
      }));
    else if (next === "published")
      setValues((current) => ({
        ...current,
        is_published: true,
        published_at: "",
      }));
    else setValues((current) => ({ ...current, is_published: true }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validateScientificVideoForm(values, files, initial);
    if (mode === "scheduled" && !values.published_at)
      nextErrors.published_at = ["حدد موعد النشر المجدول."];
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      setGlobalError("راجع الحقول والملفات الموضحة قبل الحفظ.");
      return;
    }
    setSubmitting(true);
    setErrors({});
    setGlobalError(null);
    try {
      const result = initial
        ? await updateScientificVideo(initial.id, values, files)
        : await createScientificVideo(values, files);
      router.replace(
        `/dashboard/scientific-videos/${result.data.id}?notice=${initial ? "updated" : "created"}`,
      );
      router.refresh();
    } catch (reason) {
      if (reason && typeof reason === "object" && "fieldErrors" in reason)
        setErrors(
          (reason as { fieldErrors?: Record<string, string[]> }).fieldErrors ??
            {},
        );
      setGlobalError(
        reason instanceof Error ? reason.message : "تعذر حفظ المادة المرئية.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const categoryOptions = options.categories.some(
    (option) => option.value === values.category,
  )
    ? options.categories
    : [
        { value: values.category, label: values.category },
        ...options.categories,
      ];
  return (
    <form className={styles.formStack} onSubmit={submit} noValidate dir="rtl">
      {optionsWarning && <Alert variant="info">{optionsWarning}</Alert>}
      {globalError && <Alert variant="error">{globalError}</Alert>}
      <Card className={styles.formCard ?? ""}>
        <div className={styles.sectionTitle}>
          <span>{displayDigits("٠١")}</span>
          <div>
            <h2>بيانات العرض</h2>
            <p>الحقول التي تظهر في بطاقات الرئيسية والفهرس وصفحة التفاصيل.</p>
          </div>
        </div>
        <div className={styles.formGrid}>
          <Field label="العنوان *" error={errors.title}>
            <input
              className="ui-input"
              maxLength={255}
              value={values.title}
              onChange={(event) => setField("title", event.target.value)}
            />
          </Field>
          <Field label="التصنيف *" error={errors.category}>
            <input className="ui-input"
              list="existing-scientific-classifications"
              value={values.category}
              aria-label="التصنيف"
              maxLength={120}
              onChange={(event) => setField("category", event.target.value)}
            />
            <datalist id="existing-scientific-classifications">
              {categoryOptions.filter((option) => option.value).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </datalist>
            <small>اختر من التصنيفات الحالية أو اكتب اسم تصنيف جديد.</small>
          </Field>
          {options.series && <>
            <Field label="السلسلة المرئية" error={errors.series_id} hint="اتركها فارغة للمادة المستقلة.">
              <select className="ui-input" value={values.series_id ?? ""} onChange={event => setField("series_id", event.target.value)}>
                <option value="">بدون سلسلة</option>
                {options.series.map(series => <option key={series.id} value={series.id}>{series.title}</option>)}
              </select>
              <Link href="/dashboard/scientific-videos/series">إدارة السلاسل</Link>
            </Field>
            {values.series_id && <Field label="ترتيب الفيديو في السلسلة" error={errors.series_order}>
              <input className="ui-input" type="number" min={0} max={1000000} value={values.series_order ?? "0"} onChange={event => setField("series_order", event.target.value)} />
            </Field>}
          </>}
          <Field label="الكلمات المفتاحية" hint="افصل الكلمات بفاصلة.">
            <input
              className="ui-input"
              value={values.keywords}
              onChange={(event) => setField("keywords", event.target.value)}
            />
          </Field>
          <Field label="الوصف (اختياري)" error={errors.description} wide>
            <textarea
              className="ui-textarea"
              rows={6}
              value={values.description}
              onChange={(event) => setField("description", event.target.value)}
            />
          </Field>
        </div>
      </Card>

      <Card className={styles.formCard ?? ""}>
        <div className={styles.sectionTitle}>
          <span>{displayDigits("٠٢")}</span>
          <div>
            <h2>الفيديو والصورة المصغرة</h2>
            <p>اختر ملفًا خاصًا أو رابط منصة خارجية مع معاينة واضحة.</p>
          </div>
        </div>
        <div className={styles.sourceChoices}>
          {options.source_types.map((option) => (
            <label
              className={
                values.source_type === option.value
                  ? styles.activeChoice
                  : undefined
              }
              key={option.value}
            >
              <input
                type="radio"
                name="source"
                value={option.value}
                checked={values.source_type === option.value}
                onChange={() =>
                  changeSource(option.value as ScientificVideoSourceType)
                }
              />
              <strong>{option.label}</strong>
              <small>
                {option.value === "file"
                  ? "يُحفظ بصورة خاصة حتى النشر."
                  : option.value === "embed"
                    ? "رابط تضمين HTTPS من YouTube أو Vimeo."
                    : "رابط مباشر أو رابط منصة مشاهدة."}
              </small>
            </label>
          ))}
        </div>
        <div className={styles.formGrid}>
          {values.source_type === "file" ? (
            <Field
              label={`ملف الفيديو ${initial?.source_type === "file" ? "(اتركه للاحتفاظ بالحالي)" : "*"}`}
              error={errors.video_file}
              wide
            >
              <input
                className="ui-input"
                type="file"
                accept="video/mp4,video/webm,video/ogg,video/quicktime"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  setFiles((current) => {
                    const rest = withoutVideo(current);
                    return file ? { ...rest, video: file } : rest;
                  });
                }}
              />
              <small>{displayDigits("الصيغ المدعومة MP4 وWebM وMOV وOGV، بحد أقصى ١GB.")}</small>
              {files.video && <small>{files.video.name}</small>}
            </Field>
          ) : (
            <Field
              label="رابط الفيديو *"
              error={errors.source_link}
              hint="HTTPS فقط. يدعم YouTube وVimeo وGoogle Drive والروابط المباشرة."
              wide
            >
              <input
                className="ui-input"
                dir="ltr"
                type="url"
                value={values.source_link}
                onChange={(event) =>
                  setField("source_link", event.target.value)
                }
              />
            </Field>
          )}
          <Field label="الصورة المصغرة" error={errors.thumbnail} wide>
            <input
              className="ui-input"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(event) => setThumbnail(event.target.files?.[0])}
            />
            {(preview ||
              (!files.removeThumbnail && initial?.thumbnail_url)) && (
              // eslint-disable-next-line @next/next/no-img-element -- local blob and deployment-defined preview URLs are rendered directly.
              <img
                className={styles.previewImage}
                src={preview || initial?.thumbnail_url || ""}
                alt="معاينة الصورة المصغرة"
              />
            )}
            {initial?.thumbnail_url && !files.removeThumbnail && !preview && (
              <button
                type="button"
                className={styles.textButton}
                onClick={() =>
                  setFiles((current) => ({ ...current, removeThumbnail: true }))
                }
              >
                إزالة الصورة الحالية
              </button>
            )}
            {files.removeThumbnail && (
              <button
                type="button"
                className={styles.textButton}
                onClick={() =>
                  setFiles((current) => ({
                    ...current,
                    removeThumbnail: false,
                  }))
                }
              >
                تراجع عن الإزالة
              </button>
            )}
          </Field>
        </div>
      </Card>

      <Card className={styles.formCard ?? ""}>
        <div className={styles.sectionTitle}>
          <span>{displayDigits("٠٣")}</span>
          <div>
            <h2>النشر والإتاحة</h2>
            <p>تحكم في توقيت الظهور والتمييز وإمكانية التحميل.</p>
          </div>
        </div>
        <div className={styles.formGrid}>
          <Field label="حالة النشر">
            <Select
              value={mode}
              options={[
                { value: "draft", label: "مسودة", description: "محفوظة داخل الداشبورد ولا تظهر للزوار." },
                { value: "published", label: "نشر الآن", description: "تظهر المادة مباشرة في المكتبة المرئية." },
                { value: "scheduled", label: "نشر مجدول", description: "تظهر تلقائيًا في الموعد الذي تحدديه." },
              ]}
              onValueChange={(value) =>
                changeMode(value as ScientificVideoStatus)
              }
              aria-label="حالة النشر"
              className={styles.selectControl ?? ""}
            />
          </Field>
          {mode === "scheduled" && (
            <Field label="موعد النشر *" error={errors.published_at}>
              <input
                className="ui-input"
                type="datetime-local"
                value={values.published_at}
                onChange={(event) =>
                  setField("published_at", event.target.value)
                }
              />
            </Field>
          )}
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={values.is_featured}
              onChange={(event) =>
                setField("is_featured", event.target.checked)
              }
            />
            <span>
              <strong>مادة مميزة</strong>
              <small>ستحل محل المادة المميزة الحالية في الرئيسية.</small>
            </span>
          </label>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              disabled={values.source_type === "embed"}
              checked={values.download_allowed}
              onChange={(event) =>
                setField("download_allowed", event.target.checked)
              }
            />
            <span>
              <strong>السماح بالتحميل</strong>
              <small>غير متاح لمصدر التضمين.</small>
            </span>
          </label>
        </div>
      </Card>
      <div className={styles.formActions}>
        <Button type="submit" loading={submitting} disabled={submitting}>
          {initial ? "حفظ التعديلات" : "إضافة المادة المرئية"}
        </Button>
        <Link
          className="ui-button ui-button--secondary ui-focus"
          href={
            initial
              ? `/dashboard/scientific-videos/${initial.id}`
              : "/dashboard/scientific-videos"
          }
        >
          إلغاء
        </Link>
      </div>
    </form>
  );
}
