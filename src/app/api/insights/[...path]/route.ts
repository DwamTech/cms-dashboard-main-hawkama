import { serverEnv } from "@/core/env/server";
import { proxyInsights } from "@/features/insights/insights-proxy";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ path: string[] }> };

async function handle(request: Request, context: Context): Promise<Response> {
  if (request.method !== "GET" && !isSameOriginMutation(request))
    return Response.json({ message: "طلب غير مسموح." }, { status: 403 });
  return proxyInsights(
    request,
    (await context.params).path,
    createAuthBffRequestContext(request).token,
    { backendApiUrl: serverEnv.BACKEND_API_URL, fetch },
  );
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
