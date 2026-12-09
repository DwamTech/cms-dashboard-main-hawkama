import { serverEnv } from "@/core/env/server";
import { proxyAdminCreation } from "@/features/support-requests/admin-create-proxy";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
export async function POST(
  request: Request,
  context: { params: Promise<{ kind: string }> },
) {
  const { kind } = await context.params;
  let token: string | undefined;
  try {
    token = createAuthBffRequestContext(request).token;
  } catch {
    /* Unauthenticated. */
  }
  return proxyAdminCreation(request, kind, "", token, {
    backendApiUrl: serverEnv.BACKEND_API_URL,
    fetch: globalThis.fetch,
  });
}
