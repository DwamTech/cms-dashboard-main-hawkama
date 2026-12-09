"use client";
import { displayDigits } from "@/shared/lib/arabic-format";

/* eslint-disable @next/next/no-img-element -- local object URL preview must not invoke the image optimizer. */

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PagesIcon } from "@/features/pages/presentation/pages-icons";

import type {
  VisualDetail,
  VisualSection,
  VisualType,
} from "../../domain/visuals.contracts";
import { createVisualFormData } from "../../domain/visuals.request";
import { visualUploadCapabilities } from "../../domain/visuals.capabilities";
import { useTouristMecca } from "@/features/website/deployment-context";
import { uploadVisualWithProgress } from "../../visual-upload-client";
import {
  mediaTypeFromFileName,
  videoEmbedUrl,
  visualMediaTypeLabels,
  type VisualMediaType,
} from "../../domain/visuals.media";
import {
  parseVisualFormData,
  validateVisualInput,
} from "../../domain/visuals.validation";
import {
  clearTypeSpecificErrors,
  formatVisualFileSize,
  visualFileSelectionLabel,
} from "./visual-form.helpers";
import {
  Button,
  Card,
  FormField,
  InlineError,
  Select,
} from "@/shared/components/ui";

import styles from "./visuals.module.css";

type MediaDraft = {
  source: VisualType;
  file: File | undefined;
  thumbnail: File | undefined;
  url: string;
};

/** Local preview of a not-yet-uploaded video or image file. */
function LocalFilePreview({
  file,
  kind,
}: {
  file: File;
  kind: VisualMediaType;
}) {
  const objectUrl = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(objectUrl), [objectUrl]);
  return kind === "video" ? (
    <video
      className={styles.mediaPreview}
      src={objectUrl}
      controls
      preload="metadata"
      aria-label="معاينة الفيديو المختار"
    />
  ) : (
    <img
      className={styles.mediaPreview}
      src={objectUrl}
      alt="معاينة الصورة المختارة"
    />
  );
}

/** Preview of an already-saved or externally linked source (video player/embed or image). */
function SourcePreview({
  kind,
  src,
  label,
}: {
  kind: VisualMediaType;
  src: string;
  label: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <p className={styles.previewUnavailable}>تعذّرت معاينة المصدر الحالي.</p>
    );
  if (kind === "image")
    return (
      <img
        className={styles.mediaPreview}
        src={src}
        alt={label}
        onError={() => setFailed(true)}
      />
    );
  const embed = videoEmbedUrl(src);
  if (embed !== null)
    return (
      <iframe
        className={styles.mediaPreview}
        src={embed.src}
        title={label}
        allow="encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        sandbox="allow-scripts allow-same-origin allow-presentation"
      />
    );
  return (
    <video
      className={styles.mediaPreview}
      src={src}
      controls
      preload="metadata"
      aria-label={label}
      onError={() => setFailed(true)}
    />
  );
}

export function VisualForm({
  sections,
  initial,
}: {
  sections: VisualSection[];
  initial?: VisualDetail;
}) {
  const router = useRouter();
  const creating = initial === undefined;
  // Upload strategy and the video size limit are capabilities of the deployment; every deployment
  // gets both media types.
  const capabilities = visualUploadCapabilities(useTouristMecca());
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  // New visuals default to video; an existing record keeps its actual (or provable) kind, and an
  // ambiguous legacy record starts unselected so nothing is guessed on the owner's behalf.
  const initialMediaType: VisualMediaType | undefined =
    initial === undefined ? "video" : (initial.media_type ?? undefined);
  const [mediaType, setMediaType] = useState<VisualMediaType | undefined>(
    initialMediaType,
  );
  const [type, setType] = useState<VisualType>(initial?.type ?? "upload");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [generalError, setGeneralError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const [file, setFile] = useState<File>();
  const [thumbnail, setThumbnail] = useState<File>();
  const [thumbnailPreview, setThumbnailPreview] = useState<string>();
  const [url, setUrl] = useState(initial?.url ?? "");
  const [previewUrl, setPreviewUrl] = useState(initial?.url ?? "");
  const drafts = useRef<Partial<Record<VisualMediaType, MediaDraft>>>({});
  const [sectionId, setSectionId] = useState(
    initial?.section?.id === undefined ? "" : String(initial.section.id),
  );
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const thumbnailRef = useRef<HTMLInputElement>(null);
  const thumbnailPreviewRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (thumbnailPreviewRef.current !== undefined)
        URL.revokeObjectURL(thumbnailPreviewRef.current);
    };
  }, []);

  const setThumbnailFile = (nextThumbnail: File | undefined) => {
    if (thumbnailPreviewRef.current !== undefined)
      URL.revokeObjectURL(thumbnailPreviewRef.current);
    thumbnailPreviewRef.current =
      nextThumbnail === undefined
        ? undefined
        : URL.createObjectURL(nextThumbnail);
    setThumbnail(nextThumbnail);
    setThumbnailPreview(thumbnailPreviewRef.current);
  };

  const clearField = (name: string) => {
    setErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  const focusFirstInvalidField = (fieldErrors: Record<string, string[]>) => {
    const name = Object.keys(fieldErrors)[0];
    if (name === undefined) return;
    requestAnimationFrame(() => {
      const control = formRef.current?.elements.namedItem(name);
      if (control instanceof HTMLElement) control.focus();
      if (control instanceof RadioNodeList) {
        const first = control.item(0);
        if (first instanceof HTMLElement) first.focus();
      }
    });
  };

  const switchType = (nextType: VisualType) => {
    setType(nextType);
    setErrors((current) => clearTypeSpecificErrors(current, nextType));
    if (creating) return;
    if (nextType === "link") {
      setFile(undefined);
      if (fileRef.current) fileRef.current.value = "";
    }
    if (nextType === "upload") {
      setUrl("");
      setPreviewUrl("");
    }
  };

  const switchMediaType = (next: VisualMediaType) => {
    if (next === mediaType) return;
    setMediaType(next);
    if (creating && mediaType) {
      drafts.current[mediaType] = { source: type, file, thumbnail, url };
    }
    const draft = creating ? drafts.current[next] : undefined;
    if (creating) setType(draft?.source ?? "upload");
    const nextUrl =
      draft?.url ??
      (next === initialMediaType && type === initial?.type
        ? (initial?.url ?? "")
        : "");
    setUrl(nextUrl);
    setPreviewUrl(nextUrl);
    setFile(draft?.file);
    if (fileRef.current) fileRef.current.value = "";
    setThumbnailFile(draft?.thumbnail);
    if (thumbnailRef.current) thumbnailRef.current.value = "";
    setErrors({});
    setGeneralError(undefined);
  };

  const mediaTypeChanged =
    initial !== undefined &&
    initialMediaType !== undefined &&
    mediaType !== initialMediaType;
  const sourceChanged = initial !== undefined && type !== initial.type;
  const needsReplacement = mediaTypeChanged || sourceChanged;

  /** Edit-only guards that stop a save from orphaning or silently reinterpreting existing media. */
  const replacementErrors = (formData: FormData) => {
    const found: Record<string, string[]> = {};
    if (initial === undefined) return found;
    const submittedUrl = String(formData.get("url") ?? "").trim();
    const selected = formData.get("file");
    const hasNewFile =
      selected instanceof File && selected.size > 0 && selected.name !== "";
    const newSource =
      type === "upload"
        ? hasNewFile
        : submittedUrl !== "" && submittedUrl !== (initial.url ?? "");
    if (needsReplacement && !newSource) {
      found[type === "upload" ? "file" : "url"] = [
        mediaTypeChanged
          ? "غيّرت نوع المرئية، لذا يلزم إدخال مصدر جديد يطابق النوع المختار."
          : "غيّرت مصدر المرئية، لذا يلزم إدخال المصدر الجديد.",
      ];
    }
    if (mediaType === undefined && newSource)
      found.media_type = [
        "حدّد نوع المرئية أولًا (فيديو أو صورة) قبل استبدال المصدر.",
      ];
    // A metadata-only save must not rewrite a historical record's classification: when the kind was only
    // inferred from the source and neither it nor the source changed, do not send it back.
    if (
      initial.media_type_source === "inferred" &&
      !mediaTypeChanged &&
      !newSource &&
      !sourceChanged
    )
      formData.delete("media_type");
    return found;
  };

  const submit = (formData: FormData) => {
    if (isPending) return;
    if (type === "upload" && file) formData.set("file", file);
    if (mediaType === "video" && thumbnail)
      formData.set("thumbnail", thumbnail);
    const guard = replacementErrors(formData);
    if (Object.keys(guard).length > 0) {
      setErrors(guard);
      setGeneralError("يرجى التحقق من الحقول المطلوبة.");
      focusFirstInvalidField(guard);
      return;
    }
    const parsed = parseVisualFormData(
      formData,
      initial === undefined ? "create" : "update",
      capabilities,
    );
    if (parsed.input === undefined) {
      const fieldErrors = parsed.fieldErrors ?? {};
      setErrors(fieldErrors);
      setGeneralError(
        Object.keys(fieldErrors).length === 0
          ? undefined
          : "يرجى التحقق من الحقول المطلوبة.",
      );
      focusFirstInvalidField(fieldErrors);
      return;
    }
    const validation = validateVisualInput(
      parsed.input,
      initial === undefined ? "create" : "update",
      capabilities,
    );
    if (!validation.valid) {
      setErrors(validation.fieldErrors);
      setGeneralError("يرجى التحقق من الحقول المطلوبة.");
      focusFirstInvalidField(validation.fieldErrors);
      return;
    }
    setErrors({});
    setGeneralError(undefined);
    const body = createVisualFormData(parsed.input);
    const hasFiles = parsed.input.file !== undefined || parsed.input.thumbnail !== undefined;
    startTransition(async () => {
      setUploadProgress(hasFiles ? 0 : null);
      let result;
      try {
        result = await uploadVisualWithProgress(
          body,
          hasFiles ? setUploadProgress : () => {},
          initial ? String(initial.id) : undefined,
          capabilities.chunkedVideo,
        );
      } catch {
        setGeneralError("تعذّر إرسال المرئية. حاول مرة أخرى.");
        return;
      } finally {
        setUploadProgress(null);
      }
      if (!result.success) {
        setGeneralError(result.message);
        setErrors(result.fieldErrors ?? {});
        focusFirstInvalidField(result.fieldErrors ?? {});
        return;
      }
      setSuccess(result.message);
      const visualId = result.id ?? initial?.id;
      router.replace(
        visualId === undefined
          ? "/dashboard/visuals"
          : `/dashboard/visuals/${visualId}`,
      );
      router.refresh();
    });
  };

  const fieldError = (field: string) => errors[field]?.[0];
  const savedFile =
    !needsReplacement && initial?.type === "upload"
      ? (initial.file ?? initial.file_path)
      : undefined;
  const selectedFile = type === "upload" ? file : undefined;
  const currentPreview = type === "upload" ? savedFile : previewUrl.trim();
  const preview =
    mediaType &&
    (selectedFile ? (
      <LocalFilePreview file={selectedFile} kind={mediaType} />
    ) : currentPreview &&
      (type === "upload" || /^https?:\/\//i.test(currentPreview)) ? (
      <SourcePreview
        key={`${mediaType}-${currentPreview}`}
        kind={mediaType}
        src={currentPreview}
        label={type === "upload" ? "المصدر الحالي" : "معاينة الرابط"}
      />
    ) : null);
  return (
    <Card className={creating ? (styles.composerCard ?? "") : ""}>
      <form
        ref={formRef}
        onSubmit={(event) => {
          event.preventDefault();
          submit(new FormData(event.currentTarget));
        }}
        className={creating ? `${styles.form} ${styles.composer}` : styles.form}
        noValidate
      >
        {generalError && <InlineError>{generalError}</InlineError>}
        {success && (
          <p className="ui-success-message" role="status">
            {success}
          </p>
        )}
        <section className={styles.composerSection}>
          {creating && (
            <h2 className={styles.composerHeading}>المصدر والمعاينة</h2>
          )}
          <div className={styles.composerMedia}>
            <div className={styles.composerControls}>
              <fieldset
                disabled={isPending}
                className={`${styles.typeFieldset} ${styles.mediaChoice}`}
              >
                <legend>نوع المرئية</legend>
                {(["video", "image"] as const).map((kind) => (
                  <label key={kind}>
                    <input
                      type="radio"
                      name="media_type"
                      value={kind}
                      checked={mediaType === kind}
                      onChange={() => switchMediaType(kind)}
                    />
                    {creating && (
                      <span className={styles.choiceIcon}>
                        <PagesIcon name={kind} />
                      </span>
                    )}
                    <span>{visualMediaTypeLabels[kind]}</span>
                  </label>
                ))}
              </fieldset>
              {fieldError("media_type") && (
                <p className={styles.error} role="alert">
                  {fieldError("media_type")}
                </p>
              )}
              {mediaType === undefined && initial !== undefined && (
                <p className={styles.mediaNotice} role="note">
                  تعذّر تحديد نوع هذه المرئية القديمة تلقائيًا. يمكنك حفظ
                  بياناتها كما هي، أو اختيار النوع الصحيح ثم إدخال المصدر
                  المناسب.
                </p>
              )}
              {mediaTypeChanged && (
                <p className={styles.mediaNotice} role="alert">
                  تغيير نوع المرئية يتطلب إدخال مصدر جديد. لن يُحذف المصدر
                  الحالي إلا بعد نجاح الحفظ.
                </p>
              )}
              {mediaType !== undefined && (
                <>
                  <fieldset
                    disabled={isPending}
                    className={`${styles.typeFieldset} ${styles.sourceChoice}`}
                  >
                    <legend>
                      {mediaType === "video"
                        ? "مصدر الفيديو"
                        : "مصدر صورة المعلّقة"}
                    </legend>
                    <label>
                      <input
                        type="radio"
                        name="type"
                        value="upload"
                        checked={type === "upload"}
                        onChange={() => switchType("upload")}
                      />{" "}
                      {mediaType === "video" ? "رفع فيديو" : "رفع صورة"}
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="type"
                        value="link"
                        checked={type === "link"}
                        onChange={() => switchType("link")}
                      />{" "}
                      {mediaType === "video"
                        ? "رابط فيديو خارجي"
                        : "رابط صورة خارجي"}
                    </label>
                  </fieldset>
                  {type === "upload" ? (
                    <div className={styles.fileField}>
                      <label htmlFor="visual-file">
                        {mediaType === "video" ? "أدخل الفيديو" : "أدخل معلّقة"}{" "}
                        {initial === undefined
                          ? "(مطلوب)"
                          : needsReplacement
                            ? "(مطلوب)"
                            : "(اختياري عند التحديث)"}
                      </label>
                      <input
                        key={mediaType}
                        ref={fileRef}
                        id="visual-file"
                        name="file"
                        type="file"
                        className="sr-only"
                        accept={
                          mediaType === "video"
                            ? ".mp4,.m4v,.mov,.webm,.avi,.mkv,.ogv,.3gp,video/*"
                            : ".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
                        }
                        aria-invalid={
                          fieldError("file") !== undefined || undefined
                        }
                        aria-describedby={
                          fieldError("file") === undefined
                            ? undefined
                            : "visual-file-error"
                        }
                        onChange={(event) => {
                          const candidate = event.currentTarget.files?.[0];
                          if (candidate) setFile(candidate);
                          clearField("file");
                        }}
                      />
                      <div className={styles.filePicker}>
                        {creating && (
                          <span className={styles.uploadIcon}>
                            <PagesIcon name="up" />
                          </span>
                        )}
                        <Button
                          variant="secondary"
                          type="button"
                          disabled={isPending}
                          onClick={() => fileRef.current?.click()}
                        >
                          {mediaType === "video"
                            ? "اختيار الفيديو"
                            : "اختيار صورة المعلّقة"}
                        </Button>
                        <span aria-live="polite">
                          {visualFileSelectionLabel(file)}
                        </span>
                      </div>
                      {mediaType === "video" && (
                        <small>
                          {displayDigits(
                            capabilities.chunkedVideo
                              ? "حتى ٣ جيجابايت. يُفضّل MP4 أو WebM لتشغيل الفيديو مباشرة في المتصفح."
                              : "حتى ٢٠٠MB. يُفضّل MP4 أو WebM لتشغيل الفيديو مباشرة في المتصفح. للفيديوهات الأكبر استخدم رابط فيديو خارجي.",
                          )}
                        </small>
                      )}
                      {file !== undefined &&
                        mediaTypeFromFileName(file.name) !== null &&
                        mediaTypeFromFileName(file.name) !== mediaType && (
                          <p className={styles.error} role="alert">
                            الملف المختار من نوع{" "}
                            {
                              visualMediaTypeLabels[
                                mediaTypeFromFileName(file.name)!
                              ]
                            }
                            ، بينما نوع المرئية المحدد{" "}
                            {visualMediaTypeLabels[mediaType]}.
                          </p>
                        )}
                      {file && (
                        <div className={styles.fileSummary}>
                          <span>
                            {file.name} · {formatVisualFileSize(file.size)} ·{" "}
                            {file.type || "نوع غير محدد"}
                            {mediaType === "video" &&
                            file.size > capabilities.maxVideoBytes
                              ? " · يتجاوز الحد المسموح"
                              : ""}
                          </span>
                          <Button
                            variant="secondary"
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              setFile(undefined);
                              if (fileRef.current) fileRef.current.value = "";
                            }}
                          >
                            إزالة الملف
                          </Button>
                        </div>
                      )}
                      {fieldError("file") && (
                        <p
                          id="visual-file-error"
                          className={styles.error}
                          role="alert"
                        >
                          {fieldError("file")}
                        </p>
                      )}
                    </div>
                  ) : (
                    <FormField
                      label={
                        mediaType === "video"
                          ? "أدخل الفيديو (رابط خارجي)"
                          : "أدخل معلّقة (رابط صورة)"
                      }
                      error={fieldError("url") !== undefined}
                      message={fieldError("url")}
                    >
                      <input
                        name="url"
                        type="url"
                        className="ui-input ui-focus"
                        dir="ltr"
                        value={url}
                        placeholder={
                          mediaType === "video"
                            ? "https://www.youtube.com/watch?v=..."
                            : "https://example.com/poster.jpg"
                        }
                        required
                        readOnly={isPending}
                        onBlur={(event) =>
                          setPreviewUrl(event.currentTarget.value)
                        }
                        onChange={(event) => {
                          setPreviewUrl("");
                          setUrl(event.currentTarget.value);
                          clearField("url");
                        }}
                      />
                    </FormField>
                  )}
                </>
              )}
            </div>
            {creating ? (
              <div className={styles.previewPane}>
                <h3>المعاينة</h3>
                {preview ?? (
                  <div className={styles.previewEmpty}>
                    <span className={styles.choiceIcon}>
                      <PagesIcon
                        name={mediaType ?? "video"}
                        width={26}
                        height={26}
                      />
                    </span>
                    <p>
                      {type === "link"
                        ? "ستظهر المعاينة بعد إدخال الرابط."
                        : "ستظهر المعاينة بعد اختيار الملف."}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              preview
            )}
          </div>
        </section>
        <div className={styles.composerDetails}>
          <section className={styles.composerSection}>
            {creating && (
              <h2 className={styles.composerHeading}>بيانات المرئية</h2>
            )}
            <FormField
              label={
                capabilities.titleRequired ? "العنوان" : "العنوان (اختياري)"
              }
              error={fieldError("title") !== undefined}
              message={fieldError("title")}
            >
              <input
                name="title"
                className="ui-input ui-focus"
                defaultValue={initial?.title ?? ""}
                maxLength={255}
                required={capabilities.titleRequired}
                onChange={() => clearField("title")}
              />
            </FormField>
            <label className={styles.textField}>
              <span>الوصف</span>
              <textarea
                name="description"
                className={`${styles.textarea} ui-focus`}
                defaultValue={initial?.description ?? ""}
              />
            </label>
          </section>
          <section className={styles.composerSection}>
            {creating && <h2 className={styles.composerHeading}>التصنيف</h2>}
            <div className={styles.twoColumns}>
              <FormField
                label="القسم"
                error={fieldError("section_id") !== undefined}
                message={fieldError("section_id")}
              >
                <Select
                  name="section_id"
                  value={sectionId}
                  aria-label="قسم المرئية"
                  options={[
                    { value: "", label: "بدون قسم" },
                    ...sections.map((section) => ({
                      value: String(section.id),
                      label: section.name,
                    })),
                  ]}
                  onValueChange={(value) => {
                    setSectionId(value);
                    clearField("section_id");
                  }}
                />
              </FormField>
              <FormField
                label={displayDigits("التقييم (٠–٥)")}
                error={fieldError("rating") !== undefined}
                message={fieldError("rating")}
              >
                <input
                  name="rating"
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  className="ui-input ui-focus"
                  defaultValue={initial?.rating ?? ""}
                  onChange={() => clearField("rating")}
                />
              </FormField>
            </div>
            <label className={styles.textField}>
              <span>الكلمات المفتاحية</span>
              <input
                name="keywords"
                className="ui-input ui-focus"
                defaultValue={initial?.keywords ?? ""}
              />
            </label>
          </section>
        </div>
        {mediaType === "video" && (
          <section className={`${styles.fileField} ${styles.composerSection}`}>
            <label htmlFor="visual-thumbnail">
              الصورة المصغرة للفيديو (اختيارية)
            </label>
            <input
              ref={thumbnailRef}
              id="visual-thumbnail"
              name="thumbnail"
              type="file"
              className="sr-only"
              accept=".jpg,.jpeg,.png,.webp,.avif,image/*"
              aria-invalid={fieldError("thumbnail") !== undefined || undefined}
              aria-describedby={
                fieldError("thumbnail") === undefined
                  ? undefined
                  : "visual-thumbnail-error"
              }
              onChange={(event) => {
                const candidate = event.currentTarget.files?.[0];
                if (candidate) setThumbnailFile(candidate);
                clearField("thumbnail");
              }}
            />
            <div className={styles.filePicker}>
              <Button
                variant="secondary"
                type="button"
                disabled={isPending}
                onClick={() => thumbnailRef.current?.click()}
              >
                اختيار صورة مصغرة
              </Button>
              <span aria-live="polite">
                {visualFileSelectionLabel(thumbnail)}
              </span>
            </div>
            {thumbnailPreview && (
              <img
                className={styles.thumbnailPreview}
                src={thumbnailPreview}
                alt="معاينة الصورة المصغرة المختارة"
              />
            )}
            {thumbnail && (
              <div className={styles.fileSummary}>
                <span>
                  {thumbnail.name} · {formatVisualFileSize(thumbnail.size)}
                </span>
                <Button
                  variant="secondary"
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    setThumbnailFile(undefined);
                    if (thumbnailRef.current) thumbnailRef.current.value = "";
                  }}
                >
                  إزالة الصورة
                </Button>
              </div>
            )}
            {fieldError("thumbnail") && (
              <p
                id="visual-thumbnail-error"
                className={styles.error}
                role="alert"
              >
                {fieldError("thumbnail")}
              </p>
            )}
          </section>
        )}
        <div className={styles.formActions}>
          <Button type="submit" loading={isPending} disabled={isPending}>
            {initial === undefined ? "إضافة مرئية" : "حفظ التعديلات"}
          </Button>
          <Button
            variant="secondary"
            type="button"
            disabled={isPending}
            onClick={() => router.back()}
          >
            إلغاء
          </Button>
        </div>
        {isPending && uploadProgress !== null && (
          <div role="status" className={styles.uploadProgress}>
            <strong>
              {uploadProgress < 100
                ? `جارٍ رفع الملف… ${uploadProgress}٪`
                : "اكتمل نقل الملف، جارٍ حفظ المرئية…"}
            </strong>
            <progress
              value={uploadProgress}
              max={100}
              aria-label="تقدم رفع الملف"
            />
          </div>
        )}
      </form>
    </Card>
  );
}
