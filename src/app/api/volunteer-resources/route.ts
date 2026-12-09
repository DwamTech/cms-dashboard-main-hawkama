import { touristMeccaRoute } from "@/features/website/deployment";
import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

async function handle(request: Request) {
  const token = createAuthBffRequestContext(request).token;
  if (!token) return Response.json({ success: false }, { status: 401 });
  if (request.method !== "GET" && !isSameOriginMutation(request))
    return new Response(null, { status: 403 });
  let body: unknown;
  try {
    if (request.method === "PUT") body = await request.json();
  } catch {
    return Response.json({ success: false }, { status: 400 });
  }
  const result = await serverApiClient.request("/admin/volunteer-resources", {
    method: request.method as "GET" | "PUT",
    body,
    authorization: `Bearer ${token}`,
    cache: "no-store",
  });
  return Response.json(result, {
    status: result.success ? 200 : (result.error.status ?? 503),
  });
}
export const GET = touristMeccaRoute(handle);
export const PUT = touristMeccaRoute(handle);
