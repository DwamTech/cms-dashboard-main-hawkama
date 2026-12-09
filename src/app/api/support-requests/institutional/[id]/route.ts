import {
  getInstitutionalSupportRequest,
  toSupportRequestsHttpResponse,
  updateInstitutionalSupportRequest,
} from "@/features/support-requests/support-requests-bff.core";
import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  return toSupportRequestsHttpResponse(
    await getInstitutionalSupportRequest(
      id,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  return toSupportRequestsHttpResponse(
    await updateInstitutionalSupportRequest(
      id,
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
    ),
  );
}
