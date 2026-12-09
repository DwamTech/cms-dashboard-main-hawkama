import { serverApiClient } from "@/core/api/server-api-client";
import {
  listSupportRequests,
  toSupportRequestsHttpResponse,
} from "@/features/support-requests/support-requests-bff.core";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export async function GET(request: Request): Promise<Response> {
  return toSupportRequestsHttpResponse(
    await listSupportRequests(
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}
