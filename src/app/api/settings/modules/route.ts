import { z } from "zod";

import { serverApiClient } from "@/core/api/server-api-client";
import { dashboardModuleKeys } from "@/core/config/dashboard-module-keys";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import {
  dashboardModuleMetadata,
  refreshDashboardModules,
  reportedDashboardModules,
  setDashboardModules,
} from "@/server/modules/dashboard-modules";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "cache-control": "private, no-store" };
const fail = (status: number, message: string) =>
  Response.json({ success: false, error: { message } }, { status, headers });

const updateSchema = z.strictObject({
  // partialRecord: any subset of modules (z.record with an enum key requires all).
  modules: z.partialRecord(z.enum(dashboardModuleKeys), z.boolean()),
});
const backendSchema = z.object({
  modules: z.record(z.string(), z.boolean()),
  unavailable: z.record(z.string(), z.string()).optional(),
  runtime_managed: z.boolean().optional(),
});

export async function GET(request: Request): Promise<Response> {
  if (!createAuthBffRequestContext(request).token)
    return fail(401, "انتهت الجلسة.");
  await refreshDashboardModules(true);
  const modules = reportedDashboardModules();
  if (Object.keys(modules).length === 0) return fail(503, "تعذر تحميل الوحدات.");
  return Response.json(
    {
      success: true,
      data: { modules, ...dashboardModuleMetadata() },
    },
    { headers },
  );
}

/** Developer accounts only; the backend enforces it. */
export async function PUT(request: Request): Promise<Response> {
  if (!isSameOriginMutation(request)) return fail(403, "طلب غير مسموح.");
  const { token } = createAuthBffRequestContext(request);
  if (!token) return fail(401, "انتهت الجلسة.");
  const input = updateSchema.safeParse(await request.json().catch(() => null));
  if (!input.success || Object.keys(input.data.modules).length === 0)
    return fail(422, "بيانات الوحدات غير صالحة.");
  const result = await serverApiClient.request("/dashboard/modules", {
    method: "PUT",
    authorization: `Bearer ${token}`,
    body: input.data,
    responseSchema: backendSchema,
    cache: "no-store",
  });
  if (!result.success)
    return fail(
      result.error.status ?? 503,
      result.error.status === 422
        ? "بعض الوحدات غير جاهزة للتفعيل."
        : "تعذر حفظ حالة الوحدات.",
    );
  setDashboardModules(
    result.data.modules,
    result.data.unavailable,
    result.data.runtime_managed,
  );
  return Response.json({ success: true, data: result.data }, { headers });
}
