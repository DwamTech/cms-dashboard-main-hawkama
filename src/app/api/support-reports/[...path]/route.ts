import { serverEnv } from "@/core/env/server";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { proxySupportReport } from "@/features/support-requests/support-report-proxy";

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  return proxySupportReport(
    request,
    (await context.params).path,
    createAuthBffRequestContext(request).token,
    { backendApiUrl: serverEnv.BACKEND_API_URL, fetch },
  );
}
