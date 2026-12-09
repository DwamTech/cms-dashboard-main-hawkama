import { serverEnv } from "@/core/env/server";
import { proxyOperationReceipt } from "@/features/support-requests/operation-receipts-proxy";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export async function GET(
  request: Request,
  context: { params: Promise<{ kind: string; id: string }> },
) {
  const { kind, id } = await context.params;
  let token: string | undefined;
  try {
    token = createAuthBffRequestContext(request).token;
  } catch {
    /* No session. */
  }
  return proxyOperationReceipt(
    request,
    kind,
    id,
    token,
    { backendApiUrl: serverEnv.BACKEND_API_URL, fetch: globalThis.fetch },
    true,
  );
}
