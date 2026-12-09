import { serverEnv } from "@/core/env/server";
import { proxyOperationReceipt } from "@/features/support-requests/operation-receipts-proxy";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

type Context = { params: Promise<{ kind: string; id: string }> };
export async function GET(request: Request, context: Context) {
  const { kind, id } = await context.params;
  let token: string | undefined;
  try {
    token = createAuthBffRequestContext(request).token;
  } catch {
    /* Invalid session cookie remains unauthenticated. */
  }
  return proxyOperationReceipt(request, kind, id, token, {
    backendApiUrl: serverEnv.BACKEND_API_URL,
    fetch: globalThis.fetch,
  });
}
export async function POST(request: Request, context: Context) {
  if (!isSameOriginMutation(request))
    return Response.json(
      { success: false, error: { code: "AUTH_FORBIDDEN" } },
      { status: 403, headers: { "cache-control": "private, no-store" } },
    );
  return GET(request, context);
}
