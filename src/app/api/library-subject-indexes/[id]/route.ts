import { serverApiClient } from "@/core/api/server-api-client";
import {
  deleteSubjectIndex,
  getSubjectIndex,
  toSubjectIndexesHttpResponse,
  updateSubjectIndex,
} from "@/features/library-subject-indexes/application/subject-indexes-bff.core";
import {
  unavailableSubjectIndexesResponse,
  libraryIndexTypeFromRequest,
  unsafeSubjectIndexesMutationResponse,
} from "@/features/library-subject-indexes/application/subject-indexes-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  context: Context,
): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  return toSubjectIndexesHttpResponse(
    await getSubjectIndex(
      (await context.params).id,
      serverApiClient,
      createAuthBffRequestContext(request).token,
      libraryIndexTypeFromRequest(request),
    ),
  );
}

export async function PATCH(
  request: Request,
  context: Context,
): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  const unsafe = unsafeSubjectIndexesMutationResponse(request);
  if (unsafe) return unsafe;
  return toSubjectIndexesHttpResponse(
    await updateSubjectIndex(
      (await context.params).id,
      request,
      serverApiClient,
      createAuthBffRequestContext(request).token,
      libraryIndexTypeFromRequest(request),
    ),
  );
}

export async function DELETE(
  request: Request,
  context: Context,
): Promise<Response> {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  const unsafe = unsafeSubjectIndexesMutationResponse(request);
  if (unsafe) return unsafe;
  return toSubjectIndexesHttpResponse(
    await deleteSubjectIndex(
      (await context.params).id,
      serverApiClient,
      createAuthBffRequestContext(request).token,
      libraryIndexTypeFromRequest(request),
    ),
  );
}
