import { videoMaxBytes, retryDelay } from "@/features/publication-media/video-upload-limits";
import type { PageSection } from "./client";

export const pageVideoChunkBytes = 64 * 1024 * 1024;
type UploadResult = {
  url?: string;
  pending?: boolean;
  received?: number;
  total?: number;
};
class UploadError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
    readonly retryResponse?: XMLHttpRequest,
  ) {
    super(message);
  }
}

export async function uploadPageAsset(
  file: File,
  kind: string,
  section: PageSection,
  progress: (percentage: number) => void,
  touristMecca = false,
): Promise<{ url: string }> {
  if (kind === "video" && file.size > videoMaxBytes(touristMecca)) {
    throw new Error(`الحد الأقصى للفيديو ${touristMecca ? 3 : 1} جيجابايت.`);
  }
  const endpoint =
    section === "governance"
      ? "/api/governance-pages/assets"
      : "/api/content-pages/" + section + "/assets";
  progress(0);
  if (kind !== "video" || file.size <= pageVideoChunkBytes) {
    const body = new FormData();
    body.set("file", file);
    body.set("kind", kind);
    const result = await send(endpoint, body, progress);
    if (!result.url) throw new Error("لم يكتمل رفع الملف. حاول مرة أخرى.");
    return { url: result.url };
  }
  const uploadId = crypto.randomUUID();
  const count = Math.ceil(file.size / pageVideoChunkBytes);
  let result: UploadResult = {};
  let completed = 0;
  for (let index = 0; index < count; index++) {
    const start = index * pageVideoChunkBytes;
    const end = Math.min(file.size, start + pageVideoChunkBytes);
    const body = new FormData();
    body.set("kind", "video");
    body.set("upload_id", uploadId);
    body.set("chunk_index", String(index));
    body.set("chunk_count", String(count));
    body.set("file_size", String(file.size));
    body.set("file_name", file.name);
    body.set("chunk", file.slice(start, end), "chunk.bin");
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        result = await send(endpoint, body, (percentage) => {
          const current = Math.min(
            99,
            Math.floor(
              ((start + ((end - start) * percentage) / 100) / file.size) * 100,
            ),
          );
          completed = Math.max(completed, current);
          progress(completed);
        });
        break;
      } catch (error) {
        if (
          attempt === 2 ||
          !(error instanceof UploadError) ||
          !error.retryable
        )
          throw error;
        if (error.retryResponse) await retryDelay(error.retryResponse, attempt);
      }
    }
    if (
      index < count - 1 &&
      (!result.pending ||
        result.received !== index + 1 ||
        result.total !== count)
    ) {
      throw new Error("لم يؤكد الخادم استلام جزء الفيديو. حاول مرة أخرى.");
    }
  }
  if (!result.url) throw new Error("لم يكتمل حفظ الفيديو. حاول مرة أخرى.");
  progress(100);
  return { url: result.url };
}

function send(
  endpoint: string,
  body: FormData,
  progress: (percentage: number) => void,
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.timeout = 3_600_000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable)
        progress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onerror = () =>
      reject(new UploadError("تعذر الاتصال بخادم الرفع. حاول مرة أخرى.", true));
    xhr.ontimeout = () =>
      reject(new UploadError("انتهت مهلة رفع الملف. حاول مرة أخرى.", true));
    xhr.onabort = () => reject(new UploadError("تم إلغاء رفع الملف."));
    xhr.onload = () => {
      try {
        const payload = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && payload.success) {
          resolve(payload.data.data);
        } else {
          const errors = payload.error?.fieldErrors as
            Record<string, string[]> | undefined;
          const message = errors
            ? Object.values(errors).flat().join(" ")
            : payload.error?.message;
          reject(
            new UploadError(
              message || "تعذر رفع الملف. حاول مرة أخرى.",
              xhr.status >= 500 || xhr.status === 429,
              xhr,
            ),
          );
        }
      } catch {
        reject(
          new UploadError(
            "تعذر استلام رد من خادم الرفع. حاول مرة أخرى.",
            xhr.status >= 500,
          ),
        );
      }
    };
    xhr.send(body);
  });
}
