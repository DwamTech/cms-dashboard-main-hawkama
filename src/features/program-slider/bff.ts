import "server-only";
import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export async function programSliderRequest(request: Request, id?: string) {
  const token = createAuthBffRequestContext(request).token;
  if (!token) return Response.json({ success: false }, { status: 401 });
  if (id && !/^[1-9]\d*$/.test(id)) return new Response(null, { status: 404 });
  if (request.method !== "GET" && !isSameOriginMutation(request))
    return new Response(null, { status: 403 });
  let body: unknown;
  try {
    if (request.method === "POST") body = await request.formData();
    if (request.method === "PATCH") body = await request.json();
  } catch {
    return Response.json({ success: false }, { status: 400 });
  }
  const result = await serverApiClient.request(
    `/admin/program-slider${id ? `/${id}` : ""}`,
    {
      method: request.method as "GET" | "POST" | "PATCH" | "DELETE",
      body,
      authorization: `Bearer ${token}`,
      cache: "no-store",
      timeoutMs: 120000,
    },
  );
  return Response.json(result, {
    status: result.success
      ? request.method === "POST"
        ? 201
        : 200
      : (result.error.status ?? 503),
  });
}
