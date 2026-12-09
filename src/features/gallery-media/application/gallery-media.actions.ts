"use server";

import { requireTouristMecca } from "@/features/website/deployment";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { sessionCookieName } from "@/server/cookies/session-cookie";
import type { GalleryMediaMutationResult } from "../domain/gallery-media.contracts";
import { validateGalleryMediaFiles } from "../domain/gallery-media.validation";
import { GalleryMediaRepository } from "../infrastructure/gallery-media.repository";
const repository = new GalleryMediaRepository();
export async function updateGalleryImageLink(
  id: number,
  link: string,
): Promise<GalleryMediaMutationResult> {
  requireTouristMecca();
  const sessionToken = await token();
  if (!sessionToken) return failure("انتهت الجلسة.");
  const result = await repository.updateLink(
    id,
    link.trim() || null,
    sessionToken,
  );
  if (!result.success)
    return failure("تعذّر حفظ الرابط. تأكد أنه يبدأ بـ https:// أو http://.");
  revalidatePath("/dashboard/gallery-media");
  return { success: true, message: "تم حفظ رابط الصورة." };
}
async function token() {
  await requireDashboardPermission("gallery.manage");
  return (await cookies()).get(sessionCookieName)?.value;
}
function failure(
  message: string,
  fieldErrors?: Record<string, string[]>,
): GalleryMediaMutationResult {
  return fieldErrors === undefined
    ? { success: false, message }
    : { success: false, message, fieldErrors };
}
export async function uploadGalleryMediaAction(
  formData: FormData,
): Promise<GalleryMediaMutationResult> {
  const candidate = formData.get("files[]");
  const file = candidate instanceof File ? candidate : undefined;
  if (file === undefined)
    return failure("يرجى اختيار ملف واحد على الأقل.", {
      files: ["يرجى اختيار ملف واحد على الأقل."],
    });
  const fieldErrors = validateGalleryMediaFiles([file]);
  if (Object.keys(fieldErrors).length > 0)
    return failure("يرجى التحقق من الملفات المختارة.", fieldErrors);
  const sessionToken = await token();
  if (sessionToken === undefined)
    return failure("انتهت الجلسة. سجّل الدخول مرة أخرى.");
  const published = formData.get("is_published") !== "0";
  const result = await repository.upload(file, sessionToken, published);
  if (!result.success)
    return failure(
      result.error.status === 409
        ? "يحتاج المعرض إلى تحديث إعدادات النشر قبل حفظ المسودات."
        : "تعذّر رفع الملف. حاول مرة أخرى.",
      result.error.fieldErrors,
    );
  revalidatePath("/dashboard/gallery-media");
  return { success: true, message: "تم رفع الملف بنجاح." };
}
export async function updateGalleryPublicationAction(
  id: number,
  published: boolean,
): Promise<GalleryMediaMutationResult> {
  const sessionToken = await token();
  if (!sessionToken) return failure("انتهت الجلسة. سجّل الدخول مرة أخرى.");
  const result = await repository.updatePublication(id, sessionToken, published);
  if (!result.success)
    return failure(
      result.error.status === 409
        ? "يتطلب هذا الملف القديم مراجعة مساره العام قبل إلغاء نشره."
        : "تعذّر تغيير حالة النشر.",
    );
  revalidatePath("/dashboard/gallery-media");
  return { success: true, message: published ? "تم النشر." : "تم الحفظ كمسودة." };
}
export async function deleteGalleryMediaAction(
  id: number,
): Promise<GalleryMediaMutationResult> {
  const sessionToken = await token();
  if (sessionToken === undefined)
    return failure("انتهت الجلسة. سجّل الدخول مرة أخرى.");
  const result = await repository.remove(id, sessionToken);
  if (!result.success)
    return failure(
      result.error.status === 404
        ? "هذا الملف لم يعد موجودًا."
        : "تعذّر حذف الملف. حاول مرة أخرى.",
    );
  revalidatePath("/dashboard/gallery-media");
  return { success: true, message: "تم حذف الملف بنجاح." };
}

export async function updateGalleryPhoto(id: number, data: FormData) {
  const sessionToken = await token();
  if (!sessionToken) return { success: false, message: "انتهت الجلسة." };
  const result = await repository.updatePhoto(id, sessionToken, {
    photo_collection: String(data.get("photo_collection") || "") || null,
    description: String(data.get("description") || "").trim() || null,
    sort_order: Number(data.get("sort_order")),
    is_published: data.get("is_published") === "on",
  });
  if (!result.success) return {
    success: false,
    message: result.error.status === 409
      ? "تتطلب هذه الصورة القديمة مراجعة ملفها العام قبل إلغاء نشره."
      : "تعذّر حفظ بيانات الصورة.",
  };
  revalidatePath("/dashboard/gallery-media");
  return { success: true, message: "تم حفظ بيانات الصورة." };
}
