import "server-only";
import { z } from "zod";
import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export async function websiteRequest(request: Request, asset = false) {
  const token = createAuthBffRequestContext(request).token;
  if (!token) return Response.json({ success: false, error: { message: "انتهت الجلسة." } }, { status: 401 });
  if (request.method !== "GET" && !isSameOriginMutation(request)) return Response.json({ success: false, error: { message: "طلب غير مسموح." } }, { status: 403 });
  let body: unknown;
  try { if (request.method !== "GET") body = asset ? await request.formData() : await request.json(); }
  catch { return Response.json({ success: false, error: { message: "بيانات غير صالحة." } }, { status: 400 }); }
  const result = await serverApiClient.request(`/admin/website${asset ? "/assets" : ""}`, {
    method: request.method as "GET" | "PUT" | "POST", authorization: `Bearer ${token}`, body,
    cache: "no-store", timeoutMs: asset ? 120_000 : 15_000,
    responseSchema: z.object({ data: z.unknown() }),
  });
  return Response.json(result, { status: result.success ? asset ? 201 : 200 : result.error.status ?? 503, headers: { "cache-control": "private, no-store" } });
}
