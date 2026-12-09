import "server-only";
import { isModuleOn } from "@/server/modules/dashboard-modules";

import { isSameOriginMutation } from "@/server/security/same-origin-request";

function errorResponse(status: number, message: string): Response {
  return Response.json(
    {
      success: false,
      error: {
        code: status === 403 ? "AUTH_FORBIDDEN" : "UNKNOWN_ERROR",
        message,
      },
    },
    { status, headers: { "cache-control": "no-store" } },
  );
}

export function unavailableLibraryIndexesResponse(): Response | null {
  return isModuleOn("libraryIndexes")
    ? null
    : errorResponse(404, "Module is disabled for this deployment.");
}

export function unsafeLibraryIndexesMutationResponse(
  request: Request,
): Response | null {
  return isSameOriginMutation(request)
    ? null
    : errorResponse(403, "Invalid request origin.");
}
