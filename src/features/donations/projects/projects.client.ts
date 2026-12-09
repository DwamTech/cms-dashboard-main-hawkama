"use client";
import {
  projectResourceSchema,
  projectCreatedResourceSchema,
  type ProjectDetail,
  type ProjectCreated,
  type ProjectAction,
  type ProjectCreate,
  type ProjectPatch,
} from "./projects.contracts";
export class ProjectClientError extends Error {
  constructor(
    readonly status: number,
    readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(
      status === 401
        ? "انتهت الجلسة. سجل الدخول مجدداً."
        : status === 403
          ? "لا تملك صلاحية هذا الإجراء."
          : status === 404
            ? "المشروع غير موجود أو تم حذفه."
            : status === 422 || status === 409
              ? "رفض الخادم الإجراء. راجع الأخطاء وحالة المشروع الحالية."
              : "تعذر تأكيد العملية. تحقق من حالة المشروع قبل إعادة المحاولة.",
    );
  }
}
export function projectRequest(
  method: "POST",
  id: undefined,
  body: ProjectCreate,
): Promise<ProjectCreated>;
export function projectRequest(
  method: "GET" | "POST" | "PATCH",
  id: number,
  body?: ProjectPatch,
  action?: ProjectAction,
): Promise<ProjectDetail>;
export async function projectRequest(
  method: "GET" | "POST" | "PATCH",
  id?: number,
  body?: ProjectCreate | ProjectPatch,
  action?: ProjectAction,
) {
  let response: Response;
  try {
    response = await fetch(
      `/api/donations/projects${id === undefined ? "" : `/${id}`}${action ? `/${action}` : ""}`,
      {
        method,
        credentials: "same-origin",
        cache: "no-store",
        ...(method === "GET"
          ? {}
          : {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body ?? {}),
            }),
      },
    );
  } catch {
    throw new ProjectClientError(503);
  }
  const payload = await response.json().catch(() => undefined);
  if (!response.ok || payload?.success !== true)
    throw new ProjectClientError(response.status, payload?.error?.fieldErrors);
  const parsed = (
    method === "POST" && id === undefined
      ? projectCreatedResourceSchema
      : projectResourceSchema
  ).safeParse(payload.data);
  if (
    !parsed.success ||
    (method === "POST" && id === undefined && response.status !== 201)
  )
    throw new ProjectClientError(502);
  return parsed.data.data;
}
