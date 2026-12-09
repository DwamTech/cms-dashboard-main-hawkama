"use client";
import { categorySchema, type CategoryInput } from "./categories.contracts";
export class CategoryClientError extends Error {
  constructor(
    readonly status: number,
    readonly fieldErrors: Record<string, string[]> = {},
    readonly deleting = false,
  ) {
    super(
      status === 401
        ? "انتهت الجلسة. يرجى تسجيل الدخول."
        : status === 403
          ? "لا تملك صلاحية هذا الإجراء."
          : status === 404
            ? "التصنيف غير موجود أو تم حذفه. ارجع إلى القائمة لتحديث البيانات."
            : status === 422 && deleting
              ? "لا يمكن حذف تصنيف مرتبط بمشاريع. لم يتم تغيير التصنيف أو المشاريع."
              : status === 422
                ? "راجع الحقول الموضحة ثم أعد المحاولة."
                : "تعذر الاتصال بالخدمة. تحقق من الاتصال قبل إعادة المحاولة.",
    );
  }
}
export async function categoryMutation(
  method: "POST" | "PATCH" | "DELETE",
  id?: number,
  body?: CategoryInput,
) {
  let response: Response;
  try {
    response = await fetch(
      `/api/donations/categories${id === undefined ? "" : `/${id}`}`,
      {
        method,
        credentials: "same-origin",
        cache: "no-store",
        ...(body === undefined
          ? {}
          : {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }),
      },
    );
  } catch {
    throw new CategoryClientError(503);
  }
  if (method === "DELETE" && response.status === 204) return undefined;
  const payload = await response.json().catch(() => undefined);
  if (!response.ok || payload?.success !== true)
    throw new CategoryClientError(
      response.status,
      payload?.error?.fieldErrors,
      method === "DELETE",
    );
  const parsed = categorySchema.safeParse(payload.data);
  if (!parsed.success) throw new CategoryClientError(502);
  return parsed.data;
}
