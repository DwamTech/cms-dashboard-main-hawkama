import "server-only";

import { isDashboardModuleEnabled } from "@/server/dal/dashboard-module-guards";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
import type { LibraryIndexType } from "../domain/subject-indexes.contracts";

export function libraryIndexTypeFromRequest(request: Request): LibraryIndexType {
  return new URL(request.url).searchParams.get("type") === "alpha_index"
    ? "alpha_index"
    : "subject_index";
}

function errorResponse(status: number, message: string): Response {
  return Response.json(
    {
      success: false,
      error: {
        code: "AUTH_FORBIDDEN",
        message,
      },
    },
    { status, headers: { "cache-control": "no-store" } },
  );
}

export function unavailableSubjectIndexesResponse(request?: Request): Response | null {
  const type = request ? libraryIndexTypeFromRequest(request) : "subject_index";
  const requiredModule = type === "alpha_index" ? "libraryAlphaIndexes" : "librarySubjectIndexes";
  return isDashboardModuleEnabled(requiredModule)
    ? null
    : errorResponse(404, "Module is disabled for this deployment.");
}

export function unsafeSubjectIndexesMutationResponse(
  request: Request,
): Response | null {
  return isSameOriginMutation(request)
    ? null
    : errorResponse(403, "Invalid request origin.");
}
