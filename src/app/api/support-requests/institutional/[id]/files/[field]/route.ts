import { serverEnv } from "@/core/env/server";
import { proxySupportRequestFile } from "@/features/support-requests/support-request-file-proxy";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string; field: string }> },
): Promise<Response> {
  const { id, field } = await context.params;
  return proxySupportRequestFile(id, field, request,
    createAuthBffRequestContext(request).token,
    { backendApiUrl: serverEnv.BACKEND_API_URL, fetch: globalThis.fetch },
    "institutional",
  );
}
