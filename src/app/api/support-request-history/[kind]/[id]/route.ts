import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import {
  getPreviousSupportRequests,
  toSupportRequestsHttpResponse,
} from "@/features/support-requests/support-requests-bff.core";

export async function GET(
  request: Request,
  context: { params: Promise<{ kind: string; id: string }> },
) {
  const { kind, id } = await context.params;
  const page = new URL(request.url).searchParams.get("page") ?? "1";
  return toSupportRequestsHttpResponse(
    await getPreviousSupportRequests(
      kind,
      id,
      page,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}
