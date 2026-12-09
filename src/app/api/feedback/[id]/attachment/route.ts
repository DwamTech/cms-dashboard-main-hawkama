import { touristMeccaRoute } from "@/features/website/deployment";
import { serverEnv } from "@/core/env/server";
import { normalizeBackendApiUrl } from "@/core/api/laravel-url";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

 async function handleGET(request: Request, context: { params: Promise<{ id: string }> }) {
  const token = createAuthBffRequestContext(request).token;
  if (!token) return new Response(null, { status: 401 });
  const { id } = await context.params;
  if (!/^[1-9]\d*$/.test(id)) return new Response(null, { status: 404 });
  if (!serverEnv.BACKEND_API_URL) return new Response(null, { status: 503 });
  try {
    const response = await fetch(`${normalizeBackendApiUrl(serverEnv.BACKEND_API_URL)}/admin/feedback-submissions/${id}/attachment`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/octet-stream" },
      cache: "no-store", signal: AbortSignal.timeout(30000), redirect: "error",
    });
    if (!response.ok) return new Response(null, { status: response.status });
    return new Response(response.body, { headers: {
      "Content-Type": response.headers.get("content-type") || "application/octet-stream",
      "Content-Disposition": response.headers.get("content-disposition") || "attachment",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return new Response(null, { status: 503 });
  }
}

export const GET = touristMeccaRoute(handleGET);
