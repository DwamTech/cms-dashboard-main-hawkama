import { videoMaxBytes, retryDelay } from "@/features/publication-media/video-upload-limits";
import type { VisualMutationResult } from "./domain/visuals.contracts";
import { dashboardCopy } from "@/core/config/dashboard-copy";

export async function uploadVisualWithProgress(
  body: FormData,
  progress: (percentage: number) => void,
  id?: string,
  largeVideoCapability = false,
): Promise<VisualMutationResult> {
  const file = body.get("file");
  const isVideo = body.get("media_type") === "video";
  if (isVideo && file instanceof File && file.size > videoMaxBytes(largeVideoCapability)) {
    return { success: false, message: `الحد الأقصى للفيديو ${largeVideoCapability ? 3 : 1} جيجابايت.`, fieldErrors: { file: [`الحد الأقصى للفيديو ${largeVideoCapability ? 3 : 1} جيجابايت.`] } };
  }
  if (largeVideoCapability && isVideo && file instanceof File && file.size > 8 * 1024 * 1024) {
    const size = 8 * 1024 * 1024;
    const count = Math.ceil(file.size / size);
    const uploadId = crypto.randomUUID();
    let result: VisualMutationResult = {
      success: false,
      message: "تعذّر إكمال رفع الفيديو.",
    };
    for (let index = 0; index < count; index++) {
      const part = new FormData();
      for (const [key, value] of body.entries())
        if (key !== "file") part.append(key, value);
      part.set("upload_id", uploadId);
      part.set("chunk_index", String(index));
      part.set("chunk_count", String(count));
      part.set("file_name", file.name);
      if (id) part.set("visual_id", id);
      part.set(
        "chunk",
        file.slice(index * size, Math.min(file.size, (index + 1) * size)),
        "chunk.bin",
      );
      for (let attempt = 0; attempt < 3; attempt++) {
        result = await sendVisual(
          part,
          (percentage) =>
            progress(
              Math.min(
                99,
                Math.round(
                  ((index * size +
                    (Math.min(size, file.size - index * size) * percentage) /
                      100) /
                    file.size) *
                    100,
                ),
              ),
            ),
          undefined,
          true,
          attempt,
          largeVideoCapability,
        );
        if (result.success || result.fieldErrors) break;
      }
      if (!result.success) return result;
    }
    if (!result.success || !result.id) return { success: false, message: "لم يؤكد الخادم حفظ الفيديو كاملًا. حاول مرة أخرى." };
    progress(100);
    return result;
  }
  return sendVisual(body, progress, id, false, 0, largeVideoCapability);
}

function sendVisual(
  body: FormData,
  progress: (percentage: number) => void,
  id?: string,
  chunked = false,
  attempt = 0,
  largeVideoCapability = false,
): Promise<VisualMutationResult> {
  if (id) body.set("_method", "PUT");
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `/api/visual-upload${chunked ? "/chunks" : id ? `/${encodeURIComponent(id)}` : ""}`,
    );
    xhr.timeout = 3600000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable)
        progress(Math.round((event.loaded / event.total) * 100));
    };
    const fail = (
      message = "تعذّر الاتصال بخادم الرفع. تحقق من تشغيل الباك والداشبورد ثم حاول مرة أخرى.",
    ) =>
      resolve({
        success: false,
        message,
      });
    xhr.onerror = () => fail();
    xhr.ontimeout = () =>
      fail("انتهت مهلة رفع الفيديو. جرّب اتصالًا أسرع أو ملفًا أصغر.");
    xhr.onabort = () => fail("تم إلغاء رفع الفيديو.");
    xhr.onload = async () => {
      if (xhr.status === 429 || xhr.status >= 500) {
        if (attempt < 2) await retryDelay(xhr, attempt);
        fail("تعذر إكمال الجزء؛ يرجى المحاولة مجددًا بعد قليل.");
        return;
      }
      if (xhr.status === 413) {
        fail(
          body.get("media_type") === "video"
            ? `الخادم رفض حجم الفيديو. الحد المسموح ${largeVideoCapability ? 3 : 1} جيجابايت.`
            : "الخادم رفض حجم الصورة. اختر ملفًا أصغر.",
        );
        return;
      }
      if (xhr.status === 401) {
        fail("انتهت الجلسة. سجّل الدخول مرة أخرى ثم أعد الإرسال.");
        return;
      }
      if (xhr.status === 403) {
        fail(
          `تعذّر السماح بطلب الرفع. أعد تحميل الصفحة وتأكد من صلاحية ${dashboardCopy.modules.visuals.navigation}.`,
        );
        return;
      }
      try {
        const result = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && result.success) {
          resolve({
            success: true,
            message: "تم حفظ المرئية بنجاح.",
            ...(result.data?.visual?.id ? { id: result.data.visual.id } : {}),
          });
        } else
          resolve({
            success: false,
            message: result.error?.message || "تعذّر حفظ المرئية.",
            ...(result.error?.fieldErrors
              ? { fieldErrors: result.error.fieldErrors }
              : {}),
          });
      } catch {
        fail(
          `تعذّر استلام رد صالح من خادم الرفع (HTTP ${xhr.status}). أعد تحميل الصفحة ثم حاول مرة أخرى.`,
        );
      }
    };
    xhr.send(body);
  });
}
