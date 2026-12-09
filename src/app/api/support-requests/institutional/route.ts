import {
  listInstitutionalSupportRequests,
  toSupportRequestsHttpResponse,
} from "@/features/support-requests/support-requests-bff.core";
import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export async function GET(request: Request): Promise<Response> {
  return toSupportRequestsHttpResponse(
    await listInstitutionalSupportRequests(
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}
