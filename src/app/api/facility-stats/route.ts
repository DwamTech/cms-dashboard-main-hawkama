import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
import {
  facilityStatsInputSchema,
  facilityStatsResponseSchema,
} from "@/features/facility-stats/facility-stats.contracts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "cache-control": "private, no-store" };
const fail = (
  status: number,
  message: string,
  fieldErrors?: Record<string, string[]>,
) =>
  Response.json(
    {
      success: false,
      error: { message, ...(fieldErrors ? { fieldErrors } : {}) },
    },
    { status, headers },
  );

export async function GET(request: Request): Promise<Response> {
  const { token } = createAuthBffRequestContext(request);
  if (!token) return fail(401, "انتهت الجلسة.");
  const result = await serverApiClient.request("/admin/site-statistics", {
    authorization: `Bearer ${token}`,
    responseSchema: facilityStatsResponseSchema,
    cache: "no-store",
  });
  if (!result.success)
    return fail(result.error.status ?? 503, "تعذر تحميل الإحصائيات.");
  return Response.json({ success: true, data: result.data.data }, { headers });
}

export async function PUT(request: Request): Promise<Response> {
  if (!isSameOriginMutation(request)) return fail(403, "طلب غير مسموح.");
  const { token } = createAuthBffRequestContext(request);
  if (!token) return fail(401, "انتهت الجلسة.");
  const input = facilityStatsInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!input.success) return fail(422, "راجع الأرقام المدخلة.");
  const result = await serverApiClient.request("/admin/site-statistics", {
    method: "PUT",
    authorization: `Bearer ${token}`,
    body: input.data,
    responseSchema: facilityStatsResponseSchema,
    cache: "no-store",
  });
  if (!result.success)
    return fail(
      result.error.status ?? 503,
      result.error.status === 422
        ? "راجع الأرقام المدخلة."
        : "تعذر حفظ الإحصائيات.",
      result.error.fieldErrors,
    );
  return Response.json(
    { success: true, data: result.data.data, message: "تم حفظ الإحصائيات." },
    { headers },
  );
}
