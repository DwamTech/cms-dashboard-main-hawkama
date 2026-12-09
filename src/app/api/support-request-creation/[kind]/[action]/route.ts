import { serverEnv } from "@/core/env/server";
import { proxyAdminCreation } from "@/features/support-requests/admin-create-proxy";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
async function handle(
  request: Request,
  context: { params: Promise<{ kind: string; action: string }> },
) {
  const { kind, action } = await context.params;
  let token: string | undefined;
  try {
    token = createAuthBffRequestContext(request).token;
  } catch {
    /* Unauthenticated. */
  }
  return proxyAdminCreation(request, kind, action, token, {
    backendApiUrl: serverEnv.BACKEND_API_URL,
    fetch: globalThis.fetch,
  });
}

export const GET = handle;
export const POST = handle;
