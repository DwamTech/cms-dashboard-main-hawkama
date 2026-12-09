import { displayDigits } from "@/shared/lib/arabic-format";
import type { CreateVisualInput, VisualType } from "./visuals.contracts";
import {
  directUploadCapabilities,
  type VisualUploadCapabilities,
} from "./visuals.capabilities";
import {
  isVisualMediaType,
  mediaTypeFromUrl,
  videoExtensions,
} from "./visuals.media";

export const maxPosterBytes = 1024 * 1024 * 1024;
export const maxThumbnailBytes = maxPosterBytes;
export const maxVideoBytes = directUploadCapabilities.maxVideoBytes;

const videoExtensionList = [...videoExtensions];
const videoMimeTypes = new Set([
  "video/mp4",
  "video/x-m4v",
  "video/quicktime",
  "video/webm",
  "video/x-msvideo",
  "video/x-matroska",
  "video/ogg",
  "video/3gpp",
]);

const imageExtensions = ["jpg", "jpeg", "png", "webp", "avif"];
const imageMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export type VisualValidationResult = {
  valid: boolean;
  fieldErrors: Record<string, string[]>;
};

export function isVisualType(value: string): value is VisualType {
  return value === "upload" || value === "link";
}

export function hasUploadedFile(
  value: FormDataEntryValue | null,
): value is File {
  return (
    typeof value !== "string" &&
    value !== null &&
    typeof value.name === "string" &&
    value.name.trim() !== "" &&
    value.size > 0
  );
}

function extension(file: File): string {
  return file.name.split(".").at(-1)?.toLowerCase() ?? "";
}

function hasAllowedType(file: File, mimes: Set<string>, extensions: string[]) {
  const mime = file.type.toLowerCase();
  return (
    extensions.includes(extension(file)) && (mime === "" || mimes.has(mime))
  );
}

function addError(
  errors: Record<string, string[]>,
  field: string,
  message: string,
) {
  errors[field] ??= [];
  errors[field].push(message);
}

function videoLimitLabel(bytes: number): string {
  return bytes >= 1024 * 1024 * 1024
    ? `${bytes / (1024 * 1024 * 1024)} جيجابايت`
    : `${Math.round(bytes / (1024 * 1024))}MB`;
}

export function validateVisualInput(
  input: CreateVisualInput,
  mode: "create" | "update",
  capabilities: VisualUploadCapabilities = directUploadCapabilities,
): VisualValidationResult {
  const errors: Record<string, string[]> = {};
  if (capabilities.titleRequired && input.title.trim() === "")
    addError(errors, "title", "العنوان مطلوب.");
  if (input.title.trim().length > 255)
    addError(errors, "title", displayDigits("العنوان يجب ألا يتجاوز ٢٥٥ حرفًا."));

  // No media kind => the original image-only contract (legacy callers). The form always sends one.
  const media = input.media_type;
  const isVideo = media === "video";
  const noun = isVideo ? "الفيديو" : "صورة المعلقة";

  if (input.type === "upload") {
    if (mode === "create" && input.file === undefined)
      addError(errors, "file", isVideo ? "ملف الفيديو مطلوب." : "صورة المعلقة مطلوبة.");
    if (input.url !== undefined && input.url.trim() !== "")
      addError(errors, "url", isVideo ? "لا يمكن إرسال رابط مع فيديو مرفوع." : "لا يمكن إرسال رابط مع صورة مرفوعة.");
  } else {
    if (input.file !== undefined)
      addError(errors, "file", "لا يمكن إرسال ملف مع رابط خارجي.");
    if (input.url === undefined || input.url.trim() === "")
      addError(errors, "url", isVideo ? "رابط الفيديو مطلوب." : "رابط صورة المعلقة مطلوب.");
    else if (!/^https?:\/\//i.test(input.url.trim()))
      addError(errors, "url", "استخدم رابطًا يبدأ بـ http أو https.");
    else if (media !== undefined) {
      const proven = mediaTypeFromUrl(input.url.trim());
      if (proven !== null && proven !== media)
        addError(
          errors,
          "url",
          isVideo ? "هذا الرابط يشير إلى صورة وليس فيديو." : "هذا الرابط يشير إلى فيديو وليس صورة.",
        );
    }
  }

  if (input.file !== undefined) {
    if (isVideo) {
      if (!hasAllowedType(input.file, videoMimeTypes, videoExtensionList))
        addError(errors, "file", "نوع ملف الفيديو غير مدعوم.");
      if (input.file.size > capabilities.maxVideoBytes)
        addError(
          errors,
          "file",
          displayDigits(
            capabilities.chunkedVideo
              ? `حجم الفيديو يتجاوز ${videoLimitLabel(capabilities.maxVideoBytes)}.`
              : `حجم الفيديو يتجاوز ${videoLimitLabel(capabilities.maxVideoBytes)}. للفيديوهات الأكبر استخدم رابط فيديو خارجي.`,
          ),
        );
    } else {
      if (!hasAllowedType(input.file, imageMimeTypes, imageExtensions))
        addError(errors, "file", `نوع ${noun} غير مدعوم.`);
      if (input.file.size > maxPosterBytes)
        addError(errors, "file", displayDigits(`حجم ${noun} يتجاوز ١GB.`));
    }
  }
  if (input.thumbnail !== undefined) {
    if (!hasAllowedType(input.thumbnail, imageMimeTypes, imageExtensions))
      addError(errors, "thumbnail", "نوع الصورة المصغرة غير مدعوم.");
    if (input.thumbnail.size > maxThumbnailBytes)
      addError(errors, "thumbnail", displayDigits("حجم الصورة المصغرة يتجاوز ١GB."));
  }
  if (input.rating !== undefined && (input.rating < 0 || input.rating > 5))
    addError(errors, "rating", displayDigits("التقييم يجب أن يكون بين ٠ و٥."));

  return { valid: Object.keys(errors).length === 0, fieldErrors: errors };
}

export function parseVisualFormData(
  formData: FormData,
  mode: "create" | "update" = "create",
  capabilities: VisualUploadCapabilities = directUploadCapabilities,
): {
  input?: CreateVisualInput;
  fieldErrors?: Record<string, string[]>;
} {
  const getText = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value.trim() : "";
  };
  const type = getText("type");
  if (!isVisualType(type))
    return { fieldErrors: { type: ["مصدر المرئية غير صالح."] } };
  const mediaValue = getText("media_type");
  if (mediaValue !== "" && !isVisualMediaType(mediaValue))
    return { fieldErrors: { media_type: ["نوع المرئية غير صالح."] } };
  const sectionValue = getText("section_id");
  const ratingValue = getText("rating");
  const sectionId = sectionValue === "" ? undefined : Number(sectionValue);
  const rating = ratingValue === "" ? undefined : Number(ratingValue);
  if (
    sectionValue !== "" &&
    (sectionId === undefined || !Number.isInteger(sectionId) || sectionId <= 0)
  )
    return { fieldErrors: { section_id: ["القسم المحدد غير صالح."] } };
  if (ratingValue !== "" && (rating === undefined || !Number.isFinite(rating)))
    return { fieldErrors: { rating: [displayDigits("التقييم يجب أن يكون رقمًا بين ٠ و٥.")] } };
  const validSectionId =
    sectionId !== undefined && Number.isInteger(sectionId) && sectionId > 0
      ? sectionId
      : undefined;
  const fileValue = formData.get("file");
  const thumbnailValue = formData.get("thumbnail");
  const input: CreateVisualInput = {
    title: getText("title"),
    type,
    ...(isVisualMediaType(mediaValue) ? { media_type: mediaValue } : {}),
    ...(getText("description") === ""
      ? {}
      : { description: getText("description") }),
    ...(getText("url") === "" ? {} : { url: getText("url") }),
    ...(hasUploadedFile(fileValue) ? { file: fileValue } : {}),
    ...(hasUploadedFile(thumbnailValue) ? { thumbnail: thumbnailValue } : {}),
    ...(validSectionId !== undefined ? { section_id: validSectionId } : {}),
    ...(getText("keywords") === "" ? {} : { keywords: getText("keywords") }),
    ...(Number.isFinite(rating) ? { rating } : {}),
  };
  const validation = validateVisualInput(input, mode, capabilities);
  return validation.valid ? { input } : { fieldErrors: validation.fieldErrors };
}
